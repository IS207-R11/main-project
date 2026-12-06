<?php

namespace App\Policies;

use App\Enums\PostStatus;
use App\Models\CommunityPost;
use App\Models\User;

/**
 * Quyền trên bài viết cộng đồng. Được Laravel tự phát hiện theo quy ước tên.
 */
class CommunityPostPolicy
{
    /**
     * Bài PUBLISHED công khai; bài chờ duyệt/bị ẩn chỉ tác giả và kiểm duyệt viên thấy;
     * bài đã xóa chỉ kiểm duyệt viên thấy.
     */
    // [Thuyết trình slide 9, 15] Bài PENDING chỉ tác giả và staff xem được; người khác nhận 404
    public function view(?User $user, CommunityPost $post): bool
    {
        if ($post->status === PostStatus::PUBLISHED) {
            return true;
        }

        if (! $user) {
            return false;
        }

        if ($user->isStaff()) {
            return true;
        }

        return $post->status !== PostStatus::DELETED && (int) $post->author_id === $user->id;
    }

    public function delete(User $user, CommunityPost $post): bool
    {
        return $user->isStaff() || (int) $post->author_id === $user->id;
    }

    public function moderate(User $user): bool
    {
        return $user->isStaff();
    }
}
