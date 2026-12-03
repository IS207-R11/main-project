<?php

namespace App\Http\Requests;

use App\Enums\MealSession;
use Illuminate\Validation\Rule;

/**
 * Thêm (POST) hoặc sửa (PUT) một mục trong nhật ký ăn uống.
 */
class EatenDishRequest extends ApiFormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $isCreate = $this->isMethod('post');

        return [
            'dish_id' => [$isCreate ? 'required' : 'sometimes', 'integer', 'exists:system_dishes,id'],
            'meal_session' => [$isCreate ? 'required' : 'sometimes', Rule::enum(MealSession::class)],
            'eaten_at' => ['nullable', 'date', 'before_or_equal:now'],
            'note' => ['nullable', 'string', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'dish_id' => 'món ăn',
            'meal_session' => 'bữa ăn',
            'eaten_at' => 'thời điểm ăn',
            'note' => 'ghi chú',
        ];
    }
}
