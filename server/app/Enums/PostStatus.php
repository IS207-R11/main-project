<?php

namespace App\Enums;

/**
 * Vòng đời bài viết cộng đồng (luồng nghiệp vụ chính).
 *
 * PENDING ──duyệt──► PUBLISHED ──(≥3 người báo cáo)──► HIDDEN
 *    │                   │                                │
 *    └──từ chối──► DELETED ◄──xóa (tác giả / kiểm duyệt)──┘
 */
enum PostStatus: string
{
    case PENDING = 'PENDING';
    case PUBLISHED = 'PUBLISHED';
    case HIDDEN = 'HIDDEN';
    case DELETED = 'DELETED';

    /** Các trạng thái được phép chuyển tới từ trạng thái hiện tại. */
    // [Thuyết trình slide 6, 10, 14] Bảng chuyển trạng thái hợp lệ của bài viết
    public function allowedTransitions(): array
    {
        return match ($this) {
            self::PENDING => [self::PUBLISHED, self::DELETED],
            self::PUBLISHED => [self::HIDDEN, self::DELETED],
            self::HIDDEN => [self::PUBLISHED, self::DELETED],
            self::DELETED => [],
        };
    }

    // [Thuyết trình slide 6, 10] Kiểm tra chuyển trạng thái; không hợp lệ → 409
    public function canTransitionTo(self $next): bool
    {
        return in_array($next, $this->allowedTransitions(), true);
    }
}
