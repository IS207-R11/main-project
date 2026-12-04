<?php

namespace App\Http\Resources;

use App\Models\NutritionIngredient;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin NutritionIngredient
 */
class NutritionIngredientResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'calo_per_100g' => (float) $this->calo_per_100g,
            'refuse_rate' => (float) $this->refuse_rate,
        ];
    }
}
