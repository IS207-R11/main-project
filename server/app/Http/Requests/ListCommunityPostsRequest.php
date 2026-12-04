<?php

namespace App\Http\Requests;

class ListCommunityPostsRequest extends ApiFormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'topic_id' => ['nullable', 'integer'],
            'search' => ['nullable', 'string', 'max:100'],
            'exclude' => ['nullable', 'string', 'max:100'],
            'sort' => ['nullable', 'in:newest,popular'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:50'],
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'search' => 'từ khóa tìm kiếm',
            'exclude' => 'nguyên liệu loại trừ',
            'sort' => 'kiểu sắp xếp',
            'limit' => 'số bài mỗi trang',
            'page' => 'trang',
        ];
    }
}
