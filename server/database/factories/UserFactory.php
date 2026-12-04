<?php

namespace Database\Factories;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'email' => fake()->unique()->safeEmail(),
            'password_hash' => static::$password ??= Hash::make('Password123!'),
            'display_name' => fake()->unique()->userName(),
            'avatar_url' => null,
            'role' => UserRole::USER,
            'status' => UserStatus::ACTIVE,
        ];
    }

    public function admin(): static
    {
        return $this->state(fn (array $attributes) => ['role' => UserRole::ADMIN]);
    }

    public function moderator(): static
    {
        return $this->state(fn (array $attributes) => ['role' => UserRole::MODERATOR]);
    }

    public function banned(): static
    {
        return $this->state(fn (array $attributes) => ['status' => UserStatus::BANNED]);
    }
}
