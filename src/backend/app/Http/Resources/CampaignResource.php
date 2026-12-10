<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class CampaignResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $target = (float) $this->target_amount;
        $collected = (float) ($this->total_collected ?? 0);

        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'description' => $this->description,
            'image_url' => $this->image_path ? Storage::disk('public')->url($this->image_path) : null,
            'target_amount' => $target,
            'deadline' => $this->deadline?->toDateString(),
            'status' => $this->status,
            'total_collected' => $collected,
            'progress_percent' => $target > 0 ? min(100, round($collected / $target * 100, 1)) : 0,
            'donors_count' => (int) ($this->donors_count ?? 0),
            'category' => $this->whenLoaded('category', fn () => [
                'id' => $this->category->id,
                'name' => $this->category->name,
            ]),
            'manager' => $this->whenLoaded('manager', fn () => [
                'id' => $this->manager->id,
                'name' => $this->manager->name,
            ]),
            'updates' => $this->whenLoaded('updates', fn () => $this->updates->map(fn ($update) => [
                'id' => $update->id,
                'title' => $update->title,
                'content' => $update->content,
                'created_at' => $update->created_at?->toISOString(),
            ])->all()),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}