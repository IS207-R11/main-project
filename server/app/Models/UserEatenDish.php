<?php

namespace App\Models;

use App\Enums\MealSession;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Một lần ăn được ghi trong nhật ký ăn uống. */
class UserEatenDish extends Model
{
    use HasFactory;

    protected $table = 'user_eaten_dishes';

    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'dish_id',
        'eaten_at',
        'meal_session',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'eaten_at' => 'datetime',
            'meal_session' => MealSession::class,
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function dish(): BelongsTo
    {
        return $this->belongsTo(SystemDish::class, 'dish_id');
    }
}
