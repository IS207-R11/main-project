<?php

namespace App\Models;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

/**
 * @property int $id
 * @property string $email
 * @property string $password_hash
 * @property string $display_name
 * @property string|null $avatar_url
 * @property UserRole $role
 * @property UserStatus $status
 */
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    protected $table = 'users';

    protected $fillable = [
        'email',
        'password_hash',
        'display_name',
        'avatar_url',
        'role',
        'status',
    ];

    protected $hidden = [
        'password_hash',
    ];

    protected function casts(): array
    {
        return [
            'role' => UserRole::class,
            'status' => UserStatus::class,
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    /** Alias giữ tương thích với payload JWT và client (`user_id`). */
    public function getUserIdAttribute(): int
    {
        return (int) $this->id;
    }

    public function getAuthPassword(): string
    {
        return $this->password_hash;
    }

    public function hasRole(UserRole ...$roles): bool
    {
        return in_array($this->role, $roles, true);
    }

    public function isAdmin(): bool
    {
        return $this->role === UserRole::ADMIN;
    }

    /** ADMIN hoặc MODERATOR. */
    public function isStaff(): bool
    {
        return $this->hasRole(UserRole::ADMIN, UserRole::MODERATOR);
    }

    public function isActive(): bool
    {
        return $this->status === UserStatus::ACTIVE;
    }

    public function allergyIngredients(): BelongsToMany
    {
        return $this->belongsToMany(NutritionIngredient::class, 'user_allergy_ingredients', 'user_id', 'ingredient_id');
    }

    public function dishInteractions(): HasMany
    {
        return $this->hasMany(UserDishInteraction::class, 'user_id');
    }

    public function eatenDishes(): HasMany
    {
        return $this->hasMany(UserEatenDish::class, 'user_id');
    }

    public function communityPosts(): HasMany
    {
        return $this->hasMany(CommunityPost::class, 'author_id');
    }

    public function feedbackReports(): HasMany
    {
        return $this->hasMany(FeedbackReport::class, 'author_id');
    }
}
