<?php

namespace App\Http\Resources;

use App\Models\SystemDish;
use App\Services\AllergyMatcher;
use App\Services\DishIngredientParser;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Món ăn hệ thống. Không bao giờ trả về số lượt "không thích"/"dị ứng" của người khác.
 *
 * @mixin SystemDish
 */
class SystemDishResource extends JsonResource
{
    /**
     * Ở trang chi tiết, khi món chưa có nguyên liệu chuẩn hóa, dùng năng lượng ước tính
     * từ danh sách nguyên liệu văn bản.
     */
    private bool $estimateCalories = false;

    public function withEstimatedCalories(): static
    {
        $this->estimateCalories = true;

        return $this;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $parser = app(DishIngredientParser::class);
        $parsedInstructions = $parser->parseInstructions($this->instructions);
        $totalCalo = (float) $this->total_calo;

        $linkedIngredients = $this->relationLoaded('ingredients')
            ? $this->ingredients->map(fn ($ingredient) => [
                'ingredient_id' => $ingredient->id,
                'name' => $ingredient->name,
                'quantity_display' => $ingredient->pivot->quantity_display,
                'weight_in_grams' => (float) $ingredient->pivot->weight_in_grams,
                'calo_per_100g' => (float) $ingredient->calo_per_100g,
                'refuse_rate' => (float) $ingredient->refuse_rate,
            ])->values()->all()
            : [];

        $ingredients = $linkedIngredients;
        $sideNotes = [];

        $rawList = $parsedInstructions['ingredients_gram'] ?? $parsedInstructions['ingredients'] ?? [];
        $allergyIngredients = $linkedIngredients;
        if ($this->relationLoaded('ingredients')) {
            $rawStrings = is_array($rawList)
                ? array_values(array_filter($rawList, fn ($v) => is_string($v) && trim($v) !== ''))
                : [];
            $preparedIngredients = [];

            if ($rawStrings !== []) {
                $inferred = $parser->inferIngredients($parsedInstructions);
                $preparedIngredients = $inferred['ingredients'];
                if ($this->estimateCalories) {
                    // Trang chi tiết hiển thị đầy đủ nguyên liệu gốc + tách ghi chú ăn kèm/gia vị, giữ nguyên total_calo đồng nhất với danh sách
                    $ingredients = $preparedIngredients;
                    $sideNotes = $inferred['side_notes'];
                }
            }

            // Hộp thoại Báo dị ứng hiển thị trùng khớp 100% danh sách Nguyên liệu chuẩn bị (đã loại trùng)
            $allergyIngredients = app(AllergyMatcher::class)->buildSelectableFromPreparedIngredients(
                $preparedIngredients,
                $linkedIngredients,
            );
        }

        $timeBreakdown = $this->estimateCalories ? $parser->computeTimeBreakdown($parsedInstructions) : null;

        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'image_url' => $this->image_url,
            'instructions' => $this->instructions,
            'parsed_instructions' => $parsedInstructions,
            'total_calo' => $totalCalo,
            'cook_time_minutes' => $this->cook_time_minutes !== null ? (int) $this->cook_time_minutes : null,
            'favourite_count' => (int) $this->favourite_count,
            'source_url' => $this->source_url,
            'created_at' => $this->created_at?->toDateTimeString(),
            'updated_at' => $this->updated_at?->toDateTimeString(),
            'ingredients' => $this->when($this->relationLoaded('ingredients'), $ingredients),
            'allergy_ingredients' => $this->when($this->relationLoaded('ingredients'), $allergyIngredients),
            'side_notes' => $this->when($this->estimateCalories, $sideNotes),
            'time_breakdown' => $this->when($this->estimateCalories, $timeBreakdown),
            'is_favourited' => $this->when(isset($this->is_favourited), fn () => (bool) $this->is_favourited),
            'is_disliked' => $this->when(isset($this->is_disliked), fn () => (bool) $this->is_disliked),
            'is_allergic' => $this->when(isset($this->is_allergic), fn () => (bool) $this->is_allergic),
        ];
    }
}
