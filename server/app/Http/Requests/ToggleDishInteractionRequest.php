<?php

namespace App\Http\Requests;

use App\Enums\InteractionType;
use Illuminate\Validation\Rule;

class ToggleDishInteractionRequest extends ApiFormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'interaction_type' => ['required', Rule::enum(InteractionType::class)],
            'allergy_ingredient_ids' => ['nullable', 'array', 'max:30'],
            'allergy_ingredient_ids.*' => ['integer', 'distinct', 'exists:nutrition_ingredients,id'],
            'allergy_ingredient_names' => ['nullable', 'array', 'max:30'],
            'allergy_ingredient_names.*' => ['string', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'interaction_type' => 'loại tương tác',
            'allergy_ingredient_ids' => 'danh sách nguyên liệu dị ứng',
            'allergy_ingredient_ids.*' => 'nguyên liệu dị ứng',
            'allergy_ingredient_names' => 'tên nguyên liệu dị ứng',
            'allergy_ingredient_names.*' => 'tên nguyên liệu dị ứng',
        ];
    }
}
