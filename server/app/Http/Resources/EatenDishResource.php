<?php

namespace App\Http\Resources;

use App\Models\UserEatenDish;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin UserEatenDish
 */
class EatenDishResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'dish_id' => $this->dish_id,
            'eaten_at' => $this->eaten_at?->toDateTimeString(),
            'meal_session' => $this->meal_session?->value,
            'note' => $this->note,
            'dish' => $this->whenLoaded('dish', fn () => $this->dish ? [
                'id' => $this->dish->id,
                'title' => $this->dish->title,
                'slug' => $this->dish->slug,
                'image_url' => $this->dish->image_url,
                'total_calo' => (float) $this->dish->total_calo,
            ] : null),
        ];
    }
}
