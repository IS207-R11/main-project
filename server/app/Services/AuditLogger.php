<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;

/**
 * Ghi nhật ký kiểm toán cho các thao tác nhạy cảm (sửa/xóa dữ liệu, đổi trạng thái, phân quyền).
 */
class AuditLogger
{
    /**
     * @param  array<string, mixed>  $meta
     */
    // [Thuyết trình slide 3, 8, 12, 15] Ghi nhật ký kiểm toán; mọi thao tác kiểm duyệt gọi hàm này trong cùng transaction
    public function log(?User $actor, string $action, string $targetType, ?int $targetId, array $meta = []): AuditLog
    {
        return AuditLog::create([
            'actor_id' => $actor?->id,
            'action' => $action,
            'target_type' => $targetType,
            'target_id' => $targetId,
            'meta' => $meta === [] ? null : $meta,
            'ip_address' => request()?->ip(),
            'created_at' => now(),
        ]);
    }
}
