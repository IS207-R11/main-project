<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * Vi phạm quy tắc nghiệp vụ (chuyển trạng thái không hợp lệ, báo cáo trùng...).
 * Được render thành JSON với mã HTTP tương ứng trong bootstrap/app.php.
 */
class BusinessRuleViolation extends RuntimeException
{
    public function __construct(string $message, public readonly int $status = 409)
    {
        parent::__construct($message);
    }
}
