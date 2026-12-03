<?php

namespace App\Http\Resources;

use App\Models\FeedbackReport;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin FeedbackReport
 */
class FeedbackReportResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'report_id' => $this->id,
            'id' => $this->id,
            'type' => $this->type->value,
            'status' => $this->status->value,
            'title' => $this->title,
            'content' => $this->content,
            'author' => $this->whenLoaded('author', fn () => [
                'user_id' => $this->author_id,
                'username' => $this->author?->display_name,
            ]),
            'resolved_by' => $this->whenLoaded('resolver', fn () => $this->resolver ? [
                'user_id' => $this->resolver->id,
                'username' => $this->resolver->display_name,
            ] : null),
            'resolved_at' => $this->resolved_at?->toDateTimeString(),
            'created_at' => $this->created_at?->toDateTimeString(),
            'updated_at' => $this->updated_at?->toDateTimeString(),
        ];
    }
}
