<?php

namespace App\Http\Requests;

use App\Enums\ReportTargetType;
use Illuminate\Validation\Rule;

class StoreModerationReportRequest extends ApiFormRequest
{
    /**
     * @return array<string, mixed>
     */
    // [Thuyết trình slide 12] Kiểm tra dữ liệu báo cáo: lý do, mô tả
    public function rules(): array
    {
        return [
            'target_type' => ['required', Rule::enum(ReportTargetType::class)],
            'target_id' => ['required', 'integer', 'min:1'],
            'reason' => ['required', 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'target_type' => 'loại nội dung',
            'target_id' => 'nội dung',
            'reason' => 'lý do báo cáo',
            'description' => 'mô tả chi tiết',
        ];
    }
}
