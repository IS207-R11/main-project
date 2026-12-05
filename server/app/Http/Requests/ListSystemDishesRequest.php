<?php

namespace App\Http\Requests;

use App\Services\DishQueryService;
use Illuminate\Validation\Rule;

class ListSystemDishesRequest extends ApiFormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:100'],
            'q' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', 'string', Rule::in(DishQueryService::CATEGORIES)],
            'dietary' => ['nullable', 'string', Rule::in(DishQueryService::DIETARY)],
            'session' => ['nullable', 'string', Rule::in(DishQueryService::SESSIONS)],
            'max_cook_time' => ['nullable', 'integer', 'min:1', 'max:600'],
            'calo_band' => ['nullable', 'string', Rule::in(['under_400', '400_600', 'over_600'])],
            'sort' => ['nullable', 'string', Rule::in(['popular', 'newest', 'calo_asc', 'quickest'])],
            'limit' => ['nullable', 'integer', 'min:1', 'max:100'],
            'offset' => ['nullable', 'integer', 'min:0'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'search' => 'từ khóa tìm kiếm',
            'category' => 'danh mục',
            'limit' => 'số món mỗi trang',
            'offset' => 'vị trí bắt đầu',
        ];
    }
}
