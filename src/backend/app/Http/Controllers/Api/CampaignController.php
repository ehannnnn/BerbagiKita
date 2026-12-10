<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CampaignResource;
use App\Models\ActivityLog;
use App\Models\Campaign;
use App\Models\Donation;
use App\Support\StatusRefresher;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CampaignController extends Controller
{
    private const PUBLIC_STATUSES = [Campaign::STATUS_AKTIF, Campaign::STATUS_SELESAI];

    public function index(Request $request): AnonymousResourceCollection
    {
        StatusRefresher::run();

        $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'status' => ['nullable', Rule::in(self::PUBLIC_STATUSES)],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $statuses = $request->filled('status') ? [$request->query('status')] : self::PUBLIC_STATUSES;

        $query = $this->applyFilters($this->baseQuery()->whereIn('status', $statuses), $request)->latest();

        return CampaignResource::collection(
            $query->paginate($request->integer('per_page', 9))->withQueryString()
        );
    }

    public function show(Request $request, int $campaign): CampaignResource
    {
        StatusRefresher::run();

        $model = $this->baseQuery()->findOrFail($campaign);

        $viewer = $request->user('sanctum');
        $isOwner = $viewer && Gate::forUser($viewer)->allows('manage', $model);

        if (! in_array($model->status, self::PUBLIC_STATUSES, true) && ! $isOwner) {
            abort(404);
        }

        $model->load(['updates' => fn ($q) => $q->latest()]);

        return new CampaignResource($model);
    }

    public function mine(Request $request): AnonymousResourceCollection
    {
        StatusRefresher::run();

        $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'status' => ['nullable', Rule::in([
                Campaign::STATUS_DRAFT,
                Campaign::STATUS_AKTIF,
                Campaign::STATUS_SELESAI,
                Campaign::STATUS_DITUTUP,
            ])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $query = $this->applyFilters(
            $this->baseQuery()->where('manager_id', $request->user()->id),
            $request
        )->when($request->filled('status'), fn ($q) => $q->where('status', $request->query('status')))
            ->latest();

        return CampaignResource::collection(
            $query->paginate($request->integer('per_page', 10))->withQueryString()
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'title' => ['required', 'string', 'max:150'],
            'description' => ['required', 'string', 'max:5000'],
            'target_amount' => ['required', 'numeric', 'min:10000', 'max:1000000000000'],
            'deadline' => ['required', 'date', 'after:today'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        $campaign = new Campaign(Arr::except($data, ['image']));
        $campaign->manager_id = $request->user()->id;        
        $campaign->status = Campaign::STATUS_DRAFT;           
        $campaign->slug = $this->uniqueSlug($data['title']);

        if ($request->hasFile('image')) {
            $campaign->image_path = $request->file('image')->store('campaigns', 'public');
        }

        $campaign->save();

        ActivityLog::record($request->user()->id, 'campaign.create', 'campaign', $campaign->id);

        return response()->json([
            'message' => 'Kampanye berhasil dibuat dengan status draft.',
            'data' => new CampaignResource($this->fresh($campaign)),
        ], 201);
    }

    public function update(Request $request, Campaign $campaign): JsonResponse
    {
        Gate::authorize('manage', $campaign);

        if (! in_array($campaign->status, [Campaign::STATUS_DRAFT, Campaign::STATUS_AKTIF], true)) {
            return response()->json([
                'message' => 'Kampanye yang sudah selesai atau ditutup tidak dapat diubah.',
            ], 422);
        }

        $data = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'title' => ['required', 'string', 'max:150'],
            'description' => ['required', 'string', 'max:5000'],
            'target_amount' => ['required', 'numeric', 'min:10000', 'max:1000000000000'],
            'deadline' => ['required', 'date', 'after:today'],
        ]);

        $collected = (float) $campaign->donations()->where('status', Donation::STATUS_SUCCESS)->sum('amount');
        if ((float) $data['target_amount'] < $collected) {
            return response()->json([
                'message' => 'Target tidak boleh lebih kecil dari total donasi berhasil ('.number_format($collected, 0, ',', '.').').',
            ], 422);
        }

        $campaign->update($data);

        ActivityLog::record($request->user()->id, 'campaign.update', 'campaign', $campaign->id);

        return response()->json([
            'message' => 'Kampanye berhasil diperbarui.',
            'data' => new CampaignResource($this->fresh($campaign)),
        ]);
    }

    public function uploadImage(Request $request, Campaign $campaign): JsonResponse
    {
        Gate::authorize('manage', $campaign);

        $request->validate([
            'image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ]);

        if ($campaign->image_path) {
            Storage::disk('public')->delete($campaign->image_path);
        }

        $campaign->image_path = $request->file('image')->store('campaigns', 'public');
        $campaign->save();

        ActivityLog::record($request->user()->id, 'campaign.image', 'campaign', $campaign->id);

        return response()->json([
            'message' => 'Gambar kampanye berhasil diperbarui.',
            'data' => new CampaignResource($this->fresh($campaign)),
        ]);
    }

    public function activate(Request $request, Campaign $campaign): JsonResponse
    {
        Gate::authorize('manage', $campaign);

        if ($campaign->status !== Campaign::STATUS_DRAFT) {
            return response()->json([
                'message' => 'Hanya kampanye berstatus draft yang dapat diaktifkan.',
            ], 422);
        }

        $campaign->status = Campaign::STATUS_AKTIF;
        $campaign->save();

        ActivityLog::record($request->user()->id, 'campaign.activate', 'campaign', $campaign->id);

        return response()->json([
            'message' => 'Kampanye diaktifkan.',
            'data' => new CampaignResource($this->fresh($campaign)),
        ]);
    }

    public function close(Request $request, Campaign $campaign): JsonResponse
    {
        Gate::authorize('manage', $campaign);

        if (! in_array($campaign->status, [Campaign::STATUS_DRAFT, Campaign::STATUS_AKTIF], true)) {
            return response()->json([
                'message' => 'Kampanye ini sudah selesai atau ditutup.',
            ], 422);
        }

        $campaign->status = Campaign::STATUS_DITUTUP;
        $campaign->save();

        ActivityLog::record($request->user()->id, 'campaign.close', 'campaign', $campaign->id);

        return response()->json([
            'message' => 'Kampanye ditutup.',
            'data' => new CampaignResource($this->fresh($campaign)),
        ]);
    }

    public function destroy(Request $request, Campaign $campaign): JsonResponse
    {
        Gate::authorize('manage', $campaign);

        if ($campaign->donations()->withTrashed()->exists()) {
            return response()->json([
                'message' => 'Kampanye sudah memiliki donasi dan tidak dapat dihapus. Gunakan fitur tutup kampanye.',
            ], 409);
        }

        $id = $campaign->id;

        if ($campaign->image_path) {
            Storage::disk('public')->delete($campaign->image_path);
        }

        $campaign->updates()->delete();
        $campaign->delete();

        ActivityLog::record($request->user()->id, 'campaign.delete', 'campaign', $id);

        return response()->json(['message' => 'Kampanye berhasil dihapus.']);
    }

    private function baseQuery(): Builder
    {
        return Campaign::query()
            ->with(['category:id,name', 'manager:id,name'])
            ->withSum(['donations as total_collected' => fn ($q) => $q->where('status', Donation::STATUS_SUCCESS)], 'amount')
            ->withCount(['donations as donors_count' => fn ($q) => $q->where('status', Donation::STATUS_SUCCESS)]);
    }

    private function applyFilters(Builder $query, Request $request): Builder
    {
        return $query
            ->when($request->filled('search'), fn ($q) => $q->where('title', 'like', '%'.$request->query('search').'%'))
            ->when($request->filled('category_id'), fn ($q) => $q->where('category_id', $request->query('category_id')));
    }

    private function fresh(Campaign $campaign): Campaign
    {
        return $this->baseQuery()->findOrFail($campaign->id);
    }

    private function uniqueSlug(string $title): string
    {
        $base = Str::slug($title) ?: 'kampanye';
        $slug = $base;
        $i = 2;

        while (Campaign::where('slug', $slug)->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }
}