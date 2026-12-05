<?php

namespace App\Http\Resources;

use App\Models\ModerationReport;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin ModerationReport
 */
class ModerationReportResource extends JsonResource
{
    /**
     * `target_title_preview` và `total_reports_for_target` do controller gắn thêm khi liệt kê hàng đợi.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reporter_id' => $this->reporter_id,
            'reporter_name' => $this->whenLoaded('reporter', fn () => $this->reporter?->display_name),
            'target_type' => $this->target_type->value,
            'target_id' => $this->target_id,
            'reason' => $this->reason,
            'description' => $this->description,
            'status' => $this->status->value,
            'reviewed_by' => $this->reviewed_by,
            'created_at' => $this->created_at?->toDateTimeString(),
            'target_title_preview' => $this->whenHas('target_title_preview'),
            'target_post_id' => $this->whenHas('target_post_id'),
            'total_reports_for_target' => $this->whenHas('total_reports_for_target', fn () => (int) $this->total_reports_for_target),
        ];
    }
}
