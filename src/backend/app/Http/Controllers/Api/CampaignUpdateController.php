<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Campaign;
use App\Models\CampaignUpdate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class CampaignUpdateController extends Controller
{
    public function store(Request $request, Campaign $campaign): JsonResponse
    {
        Gate::authorize('manage', $campaign);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'content' => ['required', 'string', 'max:5000'],
        ]);

        $update = $campaign->updates()->create($data);

        ActivityLog::record($request->user()->id, 'campaign_update.create', 'campaign_update', $update->id);

        return response()->json([
            'message' => 'Kabar kampanye berhasil ditambahkan.',
            'data' => $update,
        ], 201);
    }

    public function update(Request $request, CampaignUpdate $campaignUpdate): JsonResponse
    {
        Gate::authorize('manage', $campaignUpdate->campaign);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'content' => ['required', 'string', 'max:5000'],
        ]);

        $campaignUpdate->update($data);

        ActivityLog::record($request->user()->id, 'campaign_update.update', 'campaign_update', $campaignUpdate->id);

        return response()->json([
            'message' => 'Kabar kampanye berhasil diperbarui.',
            'data' => $campaignUpdate,
        ]);
    }

    public function destroy(Request $request, CampaignUpdate $campaignUpdate): JsonResponse
    {
        Gate::authorize('manage', $campaignUpdate->campaign);

        $id = $campaignUpdate->id;
        $campaignUpdate->delete();

        ActivityLog::record($request->user()->id, 'campaign_update.delete', 'campaign_update', $id);

        return response()->json(['message' => 'Kabar kampanye berhasil dihapus.']);
    }
}