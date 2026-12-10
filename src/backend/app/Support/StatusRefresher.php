<?php

namespace App\Support;

use App\Models\Campaign;
use App\Models\Donation;

class StatusRefresher
{
    public const PENDING_TTL_HOURS = 24;

    public static function run(): array
    {
        $expiredDonations = Donation::where('status', Donation::STATUS_PENDING)
            ->where('created_at', '<=', now()->subHours(self::PENDING_TTL_HOURS))
            ->update(['status' => Donation::STATUS_EXPIRED]);

        $finishedCampaigns = Campaign::where('status', Campaign::STATUS_AKTIF)
            ->whereDate('deadline', '<', today())
            ->update(['status' => Campaign::STATUS_SELESAI]);

        return [
            'expired_donations' => $expiredDonations,
            'finished_campaigns' => $finishedCampaigns,
        ];
    }
}