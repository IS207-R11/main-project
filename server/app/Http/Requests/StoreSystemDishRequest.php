<?php

namespace App\Http\Requests;

class StoreSystemDishRequest extends ApiFormRequest
{
    /**
     * Client có thể gửi `instructions` dạng object; lưu thống nhất dưới dạng chuỗi JSON.
     */
    protected function prepareForValidation(): void
    {
        $instructions = $this->input('instructions');
        if (is_array($instructions)) {
            $this->merge(['instructions' => json_encode($instructions, JSON_UNESCAPED_UNICODE)]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'min:3', 'max:255'],
            'image_url' => ['nullable', 'url:http,https', 'max:500'],
            'instructions' => ['required', 'string', 'max:20000'],
            'source_url' => ['nullable', 'url:http,https', 'max:500'],
            'ingredients' => ['required', 'array', 'min:1', 'max:50'],
            'ingredients.*.ingredient_id' => ['required', 'integer', 'distinct', 'exists:nutrition_ingredients,id'],
            'ingredients.*.quantity_display' => ['nullable', 'string', 'max:100'],
            'ingredients.*.weight_in_grams' => ['required', 'numeric', 'min:0', 'max:10000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'title' => 'tên món',
            'image_url' => 'ảnh món',
            'instructions' => 'hướng dẫn nấu',
            'source_url' => 'nguồn tham khảo',
            'ingredients' => 'danh sách nguyên liệu',
            'ingredients.*.ingredient_id' => 'nguyên liệu',
            'ingredients.*.quantity_display' => 'định lượng hiển thị',
            'ingredients.*.weight_in_grams' => 'khối lượng (gram)',
        ];
    }
}
