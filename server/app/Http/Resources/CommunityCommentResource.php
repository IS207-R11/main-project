<?php

namespace App\Http\Resources;

use App\Models\CommunityComment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin CommunityComment
 */
class CommunityCommentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $photos = is_array($this->image_url) ? array_values($this->image_url) : [];

        return [
            'id' => $this->id,
            'post_id' => $this->post_id,
            'user_id' => $this->user_id,
            'parent_comment_id' => $this->parent_comment_id,
            'content' => $this->content,
            'image_url' => $photos,
            'photos' => $photos,
            'status' => $this->status->value,
            'created_at' => $this->created_at?->toDateTimeString(),
            'user_name' => $this->whenLoaded('user', fn () => $this->user?->display_name),
            'user_avatar' => $this->whenLoaded('user', fn () => $this->user?->avatar_url),
        ];
    }
}
