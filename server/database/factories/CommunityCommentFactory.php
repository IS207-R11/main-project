<?php

namespace Database\Factories;

use App\Enums\CommentStatus;
use App\Models\CommunityComment;
use App\Models\CommunityPost;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CommunityComment>
 */
class CommunityCommentFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'post_id' => CommunityPost::factory()->published(),
            'user_id' => User::factory(),
            'parent_comment_id' => null,
            'content' => fake()->sentence(),
            'image_url' => null,
            'status' => CommentStatus::PUBLISHED,
        ];
    }
}
