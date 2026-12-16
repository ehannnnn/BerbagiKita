<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\DonationResource;
use App\Models\ActivityLog;
use App\Models\Campaign;
use App\Models\Donation;
use App\Models\Payment;
use App\Support\StatusRefresher;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class DonationController extends Controller
{
    private const METHODS = ['transfer_bank', 'ewallet', 'qris'];

    private const RELATIONS = [
        'campaign:id,title,slug,image_path,category_id',
        'campaign.category:id,name',
        'payment',
        'donor:id,name',
    ];

    private const STATUSES = [
        Donation::STATUS_PENDING,
        Donation::STATUS_SUCCESS,
        Donation::STATUS_FAILED,
        Donation::STATUS_EXPIRED,
    ];

    public function index(Request $request): AnonymousResourceCollection
    {
        StatusRefresher::run();

        $request->validate([
            'status' => ['nullable', Rule::in(self::STATUSES)],
            'campaign_id' => ['nullable', 'integer'],
            'reference' => ['nullable', 'string', 'max:50'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $user = $request->user();

        $query = Donation::query()->with(self::RELATIONS);

        if ($user->isPengelola()) {
            $query->whereHas('campaign', fn ($q) => $q->where('manager_id', $user->id));
        } else {
            $query->where('donor_id', $user->id);
        }

        $query
            ->when($request->filled('status'), fn ($q) => $q->where('status', $request->query('status')))
            ->when($request->filled('campaign_id'), fn ($q) => $q->where('campaign_id', $request->query('campaign_id')))
            ->when($request->filled('reference'), fn ($q) => $q->whereHas(
                'payment',
                fn ($p) => $p->where('reference_code', $request->query('reference'))
            ))
            ->when($request->filled('from'), fn ($q) => $q->whereDate('created_at', '>=', $request->query('from')))
            ->when($request->filled('to'), fn ($q) => $q->whereDate('created_at', '<=', $request->query('to')))
            ->latest();

        return DonationResource::collection(
            $query->paginate($request->integer('per_page', 10))->withQueryString()
        );
    }

    public function show(Request $request, Donation $donation): DonationResource
    {
        StatusRefresher::run();
        Gate::authorize('view', $donation);

        return new DonationResource($donation->fresh()->load(self::RELATIONS));
    }

    public function store(Request $request): JsonResponse
    {
        StatusRefresher::run();

        $data = $request->validate([
            'campaign_id' => ['required', 'integer', 'exists:campaigns,id'],
            'amount' => ['required', 'numeric', 'min:10000', 'max:1000000000'],
            'message' => ['nullable', 'string', 'max:255'],
            'is_anonymous' => ['nullable', 'boolean'],
            'method' => ['required', Rule::in(self::METHODS)],
        ]);

        $campaign = Campaign::findOrFail($data['campaign_id']);

        if ($campaign->status !== Campaign::STATUS_AKTIF || $campaign->deadline->isBefore(today())) {
            throw ValidationException::withMessages([
                'campaign_id' => ['Kampanye ini tidak sedang menerima donasi.'],
            ]);
        }

        $donation = DB::transaction(function () use ($request, $data) {
            $donation = new Donation(Arr::only($data, ['campaign_id', 'amount', 'message']));
            $donation->is_anonymous = (bool) ($data['is_anonymous'] ?? false);
            $donation->donor_id = $request->user()->id;              
            $donation->status = Donation::STATUS_PENDING;             
            $donation->save();

            Payment::create([
                'donation_id' => $donation->id,
                'method' => $data['method'],
                'reference_code' => $this->uniqueReferenceCode(),
            ]);

            return $donation;
        });

        ActivityLog::record($request->user()->id, 'donation.create', 'donation', $donation->id);

        return response()->json([
            'message' => 'Donasi dibuat dan menunggu pembayaran.',
            'data' => new DonationResource($donation->load(self::RELATIONS)),
        ], 201);
    }

    public function pay(Request $request, Donation $donation): JsonResponse
    {
        StatusRefresher::run();
        Gate::authorize('pay', $donation);

        $request->validate([
            'result' => ['required', Rule::in([Donation::STATUS_SUCCESS, Donation::STATUS_FAILED])],
            'method' => ['nullable', Rule::in(self::METHODS)],
        ]);

        $outcome = DB::transaction(function () use ($donation, $request) {
            $locked = Donation::whereKey($donation->id)->lockForUpdate()->firstOrFail();

            if ($locked->status !== Donation::STATUS_PENDING) {
                return ['error' => 'Donasi ini sudah berstatus '.$locked->status.' dan tidak dapat dibayar lagi.'];
            }

            if ($locked->created_at->lte(now()->subHours(StatusRefresher::PENDING_TTL_HOURS))) {
                $locked->status = Donation::STATUS_EXPIRED;
                $locked->save();

                return ['error' => 'Batas waktu pembayaran sudah habis (expired).'];
            }

            $campaign = Campaign::whereKey($locked->campaign_id)->lockForUpdate()->first();

            if ($campaign->status !== Campaign::STATUS_AKTIF) {
                return ['error' => 'Kampanye sudah tidak menerima donasi.'];
            }

            // Donatur boleh mengganti metode sebelum membayar (masih pending).
            if ($request->filled('method')) {
                $locked->payment()->update(['method' => $request->input('method')]);
            }

            $locked->status = $request->input('result');
            $locked->save();

            if ($locked->status === Donation::STATUS_SUCCESS) {
                $locked->payment()->update(['paid_at' => now()]);

                $collected = (float) Donation::where('campaign_id', $campaign->id)
                    ->where('status', Donation::STATUS_SUCCESS)
                    ->sum('amount');

                if ($collected >= (float) $campaign->target_amount) {
                    $campaign->status = Campaign::STATUS_SELESAI;
                    $campaign->save();
                }
            }

            return ['donation' => $locked];
        });

        if (isset($outcome['error'])) {
            return response()->json(['message' => $outcome['error']], 422);
        }

        ActivityLog::record($request->user()->id, 'donation.'.$outcome['donation']->status, 'donation', $donation->id);

        $message = $outcome['donation']->status === Donation::STATUS_SUCCESS
            ? 'Pembayaran simulasi berhasil. Terima kasih atas donasi Anda.'
            : 'Pembayaran simulasi gagal.';

        return response()->json([
            'message' => $message,
            'data' => new DonationResource($outcome['donation']->fresh()->load(self::RELATIONS)),
        ]);
    }

    public function destroy(Request $request, Donation $donation): JsonResponse
    {
        StatusRefresher::run();
        Gate::authorize('cancel', $donation);

        $donation = $donation->fresh();

        if ($donation->status !== Donation::STATUS_PENDING) {
            return response()->json([
                'message' => 'Hanya donasi berstatus pending yang dapat dibatalkan.',
            ], 409);
        }

        $donation->delete();

        ActivityLog::record($request->user()->id, 'donation.cancel', 'donation', $donation->id);

        return response()->json(['message' => 'Donasi dibatalkan.']);
    }

    private function uniqueReferenceCode(): string
    {
        do {
            $code = 'BK-'.now()->format('ymd').'-'.Str::upper(Str::random(8));
        } while (Payment::where('reference_code', $code)->exists());

        return $code;
    }
}