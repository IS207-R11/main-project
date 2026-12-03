<?php

namespace App\Http\Requests;

use App\Enums\ReportType;
use Illuminate\Validation\Rule;

class StoreFeedbackReportRequest extends ApiFormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'type' => ['nullable', Rule::enum(ReportType::class)],
            'title' => ['nullable', 'string', 'max:255'],
            'content' => ['required', 'string', 'min:10', 'max:3000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'type' => 'loại góp ý',
            'title' => 'tiêu đề',
            'content' => 'nội dung',
        ];
    }
}
