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
