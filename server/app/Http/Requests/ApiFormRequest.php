<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Lớp cơ sở cho các FormRequest của API: thông báo lỗi tiếng Việt dùng chung.
 * Quyền truy cập được kiểm tra bằng middleware/policy, nên authorize() mặc định là true.
 */
abstract class ApiFormRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'required' => ':Attribute là bắt buộc.',
            'required_without' => ':Attribute là bắt buộc.',
            'string' => ':Attribute phải là chuỗi ký tự.',
            'integer' => ':Attribute phải là số nguyên.',
            'numeric' => ':Attribute phải là số.',
            'array' => ':Attribute không đúng định dạng danh sách.',
            'boolean' => ':Attribute không hợp lệ.',
            'email' => ':Attribute không đúng định dạng email.',
            'url' => ':Attribute phải là đường dẫn hợp lệ (http/https).',
            'date' => ':Attribute không phải ngày hợp lệ.',
            'in' => ':Attribute không hợp lệ.',
            'enum' => ':Attribute không hợp lệ.',
            'exists' => ':Attribute không tồn tại.',
            'unique' => ':Attribute đã được sử dụng.',
            'distinct' => ':Attribute bị trùng lặp.',
            'min.string' => ':Attribute phải có ít nhất :min ký tự.',
            'max.string' => ':Attribute không được vượt quá :max ký tự.',
            'min.numeric' => ':Attribute phải lớn hơn hoặc bằng :min.',
            'max.numeric' => ':Attribute phải nhỏ hơn hoặc bằng :max.',
            'min.array' => ':Attribute phải có ít nhất :min mục.',
            'max.array' => ':Attribute không được vượt quá :max mục.',
            'between.numeric' => ':Attribute phải nằm trong khoảng :min đến :max.',
            'before_or_equal' => ':Attribute không được ở tương lai.',
        ];
    }
}
