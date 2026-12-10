<?php

namespace App\Policies;

use App\Models\Donation;
use App\Models\User;

class DonationPolicy
{
    public function view(User $user, Donation $donation): bool
    {
        if ($user->isDonatur()) {
            return $donation->donor_id === $user->id;
        }

        return $user->isPengelola()
            && $donation->campaign()->where('manager_id', $user->id)->exists();
    }

    public function pay(User $user, Donation $donation): bool
    {
        return $user->isDonatur() && $donation->donor_id === $user->id;
    }

    public function cancel(User $user, Donation $donation): bool
    {
        return $user->isDonatur() && $donation->donor_id === $user->id;
    }
}