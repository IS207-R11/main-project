<?php

namespace App\Services;

/**
 * Tính năng lượng món ăn: T = Σ Wi × (1 − Ri/100) × (Ni / 100)
 *  - Wi: khối lượng nguyên liệu (gram)
 *  - Ri: tỷ lệ thải bỏ (%)
 *  - Ni: năng lượng trên 100g (Kcal)
 */
class NutritionCalculator
{
    // [Thuyết trình slide 14] Tính calo ở server từ khối lượng và tỷ lệ thải bỏ
    public function ingredientCalories(float $weightInGrams, float $refuseRatePercent, float $caloPer100g): float
    {
        return $weightInGrams * (1.0 - $refuseRatePercent / 100.0) * ($caloPer100g / 100.0);
    }

    /**
     * @param  iterable<array{weight_in_grams: float|int|string, refuse_rate: float|int|string, calo_per_100g: float|int|string}>  $items
     */
    public function totalCalories(iterable $items): float
    {
        $total = 0.0;
        foreach ($items as $item) {
            if (! isset($item['weight_in_grams']) || $item['weight_in_grams'] === null) {
                continue;
            }
            $total += $this->ingredientCalories(
                (float) $item['weight_in_grams'],
                (float) ($item['refuse_rate'] ?? 0),
                (float) ($item['calo_per_100g'] ?? 0),
            );
        }

        return round($total, 2);
    }
}
