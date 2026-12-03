<?php

namespace App\Http\Requests;

class StoreCommunityTopicRequest extends ApiFormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'min:3', 'max:100'],
            'description' => ['nullable', 'string', 'max:500'],
            'cover_image' => ['nullable', 'url:http,https', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'title' => 'tên chủ đề',
            'description' => 'mô tả',
            'cover_image' => 'ảnh bìa',
        ];
    }
}
