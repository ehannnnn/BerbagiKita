<?php

namespace App\Policies;

use App\Models\Campaign;
use App\Models\User;

class CampaignPolicy
{
    public function manage(User $user, Campaign $campaign): bool
    {
        return $user->isPengelola() && $campaign->manager_id === $user->id;
    }
}