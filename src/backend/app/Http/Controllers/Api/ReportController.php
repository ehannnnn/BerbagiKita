<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Campaign;
use App\Models\Donation;
use App\Support\StatusRefresher;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function donations(Request $request): JsonResponse
    {
        StatusRefresher::run();

        [$campaigns, $from, $to] = $this->scope($request);
        $ids = $campaigns->pluck('id')->all();
        $base = $this->donationsQuery($ids, $from, $to);

        $statusRows = (clone $base)
            ->selectRaw('status, COUNT(*) AS total, COALESCE(SUM(amount), 0) AS amount')
            ->groupBy('status')
            ->get()
            ->keyBy('status');

        $breakdown = [];
        foreach ([Donation::STATUS_PENDING, Donation::STATUS_SUCCESS, Donation::STATUS_FAILED, Donation::STATUS_EXPIRED] as $status) {
            $row = $statusRows->get($status);
            $breakdown[$status] = [
                'count' => (int) ($row->total ?? 0),
                'amount' => (float) ($row->amount ?? 0),
            ];
        }

        $successCount = $breakdown[Donation::STATUS_SUCCESS]['count'];
        $collected = $breakdown[Donation::STATUS_SUCCESS]['amount'];

        $donorsCount = (clone $base)
            ->where('status', Donation::STATUS_SUCCESS)
            ->distinct()
            ->count('donor_id');

        $periodRows = (clone $base)
            ->selectRaw("campaign_id,
                COALESCE(SUM(CASE WHEN status = 'success' THEN amount ELSE 0 END), 0) AS collected,
                SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) AS success_count,
                COUNT(DISTINCT CASE WHEN status = 'success' THEN donor_id END) AS donors,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_count,
                SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed_count,
                SUM(CASE WHEN status = 'expired' THEN 1 ELSE 0 END) AS expired_count")
            ->groupBy('campaign_id')
            ->get()
            ->keyBy('campaign_id');

        $allTime = Donation::query()
            ->whereIn('campaign_id', $ids)
            ->where('status', Donation::STATUS_SUCCESS)
            ->selectRaw('campaign_id, SUM(amount) AS total')
            ->groupBy('campaign_id')
            ->pluck('total', 'campaign_id');

        $campaignRows = $campaigns->map(function (Campaign $campaign) use ($periodRows, $allTime) {
            $row = $periodRows->get($campaign->id);
            $target = (float) $campaign->target_amount;
            $total = (float) $allTime->get($campaign->id, 0);

            return [
                'id' => $campaign->id,
                'title' => $campaign->title,
                'status' => $campaign->status,
                'target_amount' => $target,
                'total_collected' => $total,
                'progress_percent' => $target > 0 ? min(100, round($total / $target * 100, 1)) : 0,
                'period_collected' => (float) ($row->collected ?? 0),
                'success_count' => (int) ($row->success_count ?? 0),
                'donors_count' => (int) ($row->donors ?? 0),
                'pending_count' => (int) ($row->pending_count ?? 0),
                'failed_count' => (int) ($row->failed_count ?? 0),
                'expired_count' => (int) ($row->expired_count ?? 0),
            ];
        })->values();

        return response()->json([
            'filters' => [
                'campaign_id' => $request->filled('campaign_id') ? (int) $request->query('campaign_id') : null,
                'from' => $from,
                'to' => $to,
            ],
            'summary' => [
                'total_collected' => $collected,
                'success_count' => $successCount,
                'donors_count' => $donorsCount,
                'average_donation' => $successCount > 0 ? round($collected / $successCount, 2) : 0,
                'status_breakdown' => $breakdown,
            ],
            'campaigns' => $campaignRows,
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        StatusRefresher::run();

        [$campaigns, $from, $to] = $this->scope($request);
        $ids = $campaigns->pluck('id')->all();
        $filename = 'laporan-donasi-'.now()->format('Ymd-His').'.csv';

        return response()->streamDownload(function () use ($ids, $from, $to) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF"); 

            fputcsv($out, ['Kode Referensi', 'Tanggal', 'Kampanye', 'Donatur', 'Nominal', 'Metode', 'Status', 'Waktu Bayar']);

            $this->donationsQuery($ids, $from, $to)
                ->with(['campaign:id,title', 'donor:id,name', 'payment'])
                ->chunkById(500, function ($donations) use ($out) {
                    foreach ($donations as $donation) {
                        fputcsv($out, [
                            $this->csvSafe($donation->payment?->reference_code),
                            $donation->created_at?->format('Y-m-d H:i:s'),
                            $this->csvSafe($donation->campaign?->title),
                            $this->csvSafe($donation->is_anonymous ? 'Anonim' : $donation->donor?->name),
                            (float) $donation->amount,
                            $this->csvSafe($donation->payment?->method),
                            $donation->status,
                            $donation->payment?->paid_at?->format('Y-m-d H:i:s'),
                        ]);
                    }
                });

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    private function scope(Request $request): array
    {
        $request->validate([
            'campaign_id' => ['nullable', 'integer', 'exists:campaigns,id'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ]);

        $campaigns = Campaign::query()
            ->where('manager_id', $request->user()->id)
            ->when($request->filled('campaign_id'), fn ($q) => $q->where('id', $request->query('campaign_id')))
            ->orderBy('id')
            ->get(['id', 'title', 'status', 'target_amount']);

        if ($request->filled('campaign_id') && $campaigns->isEmpty()) {
            abort(403, 'Kampanye ini bukan milik Anda.');
        }

        return [
            $campaigns,
            $request->filled('from') ? $request->query('from') : null,
            $request->filled('to') ? $request->query('to') : null,
        ];
    }

    private function donationsQuery(array $campaignIds, ?string $from, ?string $to): Builder
    {
        return Donation::query()
            ->whereIn('campaign_id', $campaignIds)
            ->when($from, fn ($q) => $q->whereDate('created_at', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('created_at', '<=', $to));
    }

    private function csvSafe(?string $value): ?string
    {
        if ($value !== null && preg_match('/^[=+\-@\t\r]/', $value)) {
            return "'".$value;
        }

        return $value;
    }
}