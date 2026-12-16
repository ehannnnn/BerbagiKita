<?php

namespace App\Http\Resources;

use App\Models\Donation;
use App\Support\StatusRefresher;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class DonationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $viewerId = $request->user()?->id;

        return [
            'id' => $this->id,
            'amount' => (float) $this->amount,
            'message' => $this->message,
            'is_anonymous' => (bool) $this->is_anonymous,
            'status' => $this->status,
            'expires_at' => $this->status === Donation::STATUS_PENDING
                ? $this->created_at?->copy()->addHours(StatusRefresher::PENDING_TTL_HOURS)->toISOString()
                : null,
            'campaign' => $this->whenLoaded('campaign', fn () => [
                'id' => $this->campaign->id,
                'title' => $this->campaign->title,
                'slug' => $this->campaign->slug,
                'image_url' => $this->campaign->image_path
                    ? Storage::disk('public')->url($this->campaign->image_path)
                    : null,
                'category' => $this->campaign->relationLoaded('category') && $this->campaign->category
                    ? ['id' => $this->campaign->category->id, 'name' => $this->campaign->category->name]
                    : null,
            ]),
            'donor' => $this->whenLoaded('donor', fn () => [
                'name' => ($this->is_anonymous && $viewerId !== $this->donor_id)
                    ? 'Anonim'
                    : $this->donor->name,
            ]),
            'payment' => $this->whenLoaded('payment', fn () => $this->payment ? [
                'method' => $this->payment->method,
                'reference_code' => $this->payment->reference_code,
                'paid_at' => $this->payment->paid_at?->toISOString(),
            ] : null),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}