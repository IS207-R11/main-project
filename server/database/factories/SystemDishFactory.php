<?php

namespace Database\Factories;

use App\Models\SystemDish;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<SystemDish>
 */
class SystemDishFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $title = fake()->unique()->words(3, true);

        return [
            'title' => $title,
            'slug' => Str::slug($title).'-'.Str::lower(Str::random(5)),
            'image_url' => null,
            'instructions' => json_encode([
                'cook_time' => '20 phút',
                'servings' => 2,
                'difficulty' => 'Dễ',
                'description' => fake()->sentence(),
            ], JSON_UNESCAPED_UNICODE),
            'total_calo' => fake()->randomFloat(2, 150, 800),
            'favourite_count' => 0,
            'source_url' => null,
        ];
    }
}
