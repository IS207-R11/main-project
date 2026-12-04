<?php

namespace App\Http\Requests;

use App\Services\DishQueryService;
use Illuminate\Validation\Rule;

/**
 * Bộ lọc chung cho Tinder (GET) và Gacha (POST).
 */
class MiniGameRequest extends ApiFormRequest
{
    /**
     * Chấp nhận các tên tham số cũ của client: `diet`, `mealSession`, `numberOfResult`, `num`.
     */
    protected function prepareForValidation(): void
    {
        $this->merge(array_filter([
            'dietary' => $this->input('dietary', $this->input('diet')),
            'session' => $this->input('session', $this->input('mealSession')),
            'limit' => $this->input('limit', $this->input('numberOfResult')),
            'dish_count' => $this->input('dish_count', $this->input('num')),
        ], fn ($value) => $value !== null));
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'dietary' => ['nullable', 'string', Rule::in(DishQueryService::DIETARY)],
            'session' => ['nullable', 'string', Rule::in(DishQueryService::SESSIONS)],
            'price' => ['nullable', 'string', Rule::in(DishQueryService::CALORIE_BANDS)],
            'pack_type' => ['nullable', 'string', Rule::in(DishQueryService::PACK_TYPES)],
            'limit' => ['nullable', 'integer', 'min:1', 'max:50'],
            'dish_count' => ['nullable', 'integer', 'min:1', 'max:10'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'dietary' => 'chế độ ăn',
            'session' => 'buổi ăn',
            'price' => 'mức năng lượng',
            'pack_type' => 'loại gói thẻ',
            'limit' => 'số món',
            'dish_count' => 'số thẻ',
        ];
    }
}
