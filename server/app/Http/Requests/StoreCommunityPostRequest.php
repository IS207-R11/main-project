<?php

namespace App\Http\Requests;

class StoreCommunityPostRequest extends ApiFormRequest
{
    /**
     * @return array<string, mixed>
     */
    // [Thuyết trình slide 6, 9, 11] Kiểm tra dữ liệu bài đăng: tiêu đề, nguyên liệu, bước; sai → 422
    public function rules(): array
    {
        return [
            'topic_id' => ['required', 'integer', 'exists:community_topics,id'],
            'title' => ['required', 'string', 'min:3', 'max:255'],
            'story' => ['nullable', 'string', 'max:5000'],
            'servings' => ['nullable', 'integer', 'min:1', 'max:50'],
            'cook_time' => ['nullable', 'string', 'max:50'],
            'ingredients' => ['required', 'array', 'min:1', 'max:60'],
            'ingredients.*' => ['required', 'string', 'max:255'],
            'steps' => ['required', 'array', 'min:1', 'max:40'],
            'steps.*.text' => ['required', 'string', 'max:2000'],
            'steps.*.image' => ['nullable', 'url:http,https', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'topic_id' => 'chủ đề',
            'title' => 'tiêu đề món',
            'story' => 'câu chuyện món ăn',
            'servings' => 'khẩu phần',
            'cook_time' => 'thời gian nấu',
            'ingredients' => 'danh sách nguyên liệu',
            'ingredients.*' => 'nguyên liệu',
            'steps' => 'các bước thực hiện',
            'steps.*.text' => 'nội dung bước',
            'steps.*.image' => 'ảnh minh họa bước',
        ];
    }
}
