<?php

namespace App\Http\Requests;

class StoreCommunityCommentRequest extends ApiFormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'post_id' => ['required', 'integer'],
            'parent_comment_id' => ['nullable', 'integer'],
            'content' => ['required', 'string', 'max:2000'],
            'image_url' => ['nullable', 'array', 'max:5'],
            'image_url.*' => ['url:http,https', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'post_id' => 'bài viết',
            'parent_comment_id' => 'bình luận gốc',
            'content' => 'nội dung bình luận',
            'image_url' => 'ảnh Cooksnap',
            'image_url.*' => 'ảnh Cooksnap',
        ];
    }
}
