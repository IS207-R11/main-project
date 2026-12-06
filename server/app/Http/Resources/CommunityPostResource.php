<?php

namespace App\Http\Resources;

use App\Models\CommunityPost;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin CommunityPost
 */
// [Thuyết trình slide 6] Resource: trả JSON cho client, không lộ dữ liệu nhạy cảm
class CommunityPostResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'topic_id' => $this->topic_id,
            'author_id' => $this->author_id,
            'title' => $this->title,
            'story' => $this->story,
            'servings' => (int) $this->servings,
            'cook_time' => $this->cook_time,
            'ingredients' => is_array($this->ingredients_json) ? $this->ingredients_json : [],
            'steps' => is_array($this->steps_json) ? $this->steps_json : [],
            'status' => $this->status->value,
            'reject_reason' => $this->reject_reason,
            'reviewed_at' => $this->reviewed_at?->toDateTimeString(),
            'created_at' => $this->created_at?->toDateTimeString(),
            'author_name' => $this->whenLoaded('author', fn () => $this->author?->display_name),
            'author_avatar' => $this->whenLoaded('author', fn () => $this->author?->avatar_url),
            'topic_title' => $this->whenLoaded('topic', fn () => $this->topic?->title),
            'comment_count' => $this->whenHas('comment_count', fn () => (int) $this->comment_count),
            'cooksnap_count' => $this->whenHas('cooksnap_count', fn () => (int) $this->cooksnap_count),
            'comments' => CommunityCommentResource::collection($this->whenLoaded('allComments')),
        ];
    }
}
