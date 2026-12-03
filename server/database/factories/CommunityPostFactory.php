<?php

namespace Database\Factories;

use App\Enums\PostStatus;
use App\Models\CommunityPost;
use App\Models\CommunityTopic;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CommunityPost>
 */
class CommunityPostFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'topic_id' => CommunityTopic::factory(),
            'author_id' => User::factory(),
            'title' => fake()->sentence(4),
            'story' => fake()->paragraph(),
            'servings' => 2,
            'cook_time' => '30 phút',
            'ingredients_json' => ['200g thịt heo', '1 củ hành tím'],
            'steps_json' => [['step' => 1, 'text' => 'Sơ chế nguyên liệu.', 'image' => '']],
            'status' => PostStatus::PENDING,
        ];
    }

    public function published(): static
    {
        return $this->state(fn (array $attributes) => ['status' => PostStatus::PUBLISHED]);
    }

    public function hidden(): static
    {
        return $this->state(fn (array $attributes) => ['status' => PostStatus::HIDDEN]);
    }

    public function deleted(): static
    {
        return $this->state(fn (array $attributes) => ['status' => PostStatus::DELETED]);
    }
}
