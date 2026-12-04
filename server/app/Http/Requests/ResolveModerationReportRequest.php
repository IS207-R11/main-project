<?php

namespace App\Http\Requests;

use App\Enums\ModerationAction;
use Illuminate\Validation\Rule;

class ResolveModerationReportRequest extends ApiFormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'action' => ['required', Rule::enum(ModerationAction::class)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return ['action' => 'hành động xử lý'];
    }
}
