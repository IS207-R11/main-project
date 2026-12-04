<?php

namespace App\Enums;

/** Hành động xử lý một báo cáo vi phạm. */
enum ModerationAction: string
{
    case RESOLVE = 'RESOLVE';
    case DISMISS = 'DISMISS';
    case DELETE_TARGET = 'DELETE_TARGET';
    case BAN_USER = 'BAN_USER';
}
