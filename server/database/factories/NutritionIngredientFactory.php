<?php

namespace Database\Factories;

use App\Models\NutritionIngredient;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<NutritionIngredient>
 */
class NutritionIngredientFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->unique()->word(),
            'calo_per_100g' => fake()->randomFloat(2, 10, 400),
            'refuse_rate' => fake()->randomFloat(2, 0, 30),
        ];
    }
}
