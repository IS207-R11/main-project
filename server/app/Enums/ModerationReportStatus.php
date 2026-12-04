<?php

namespace App\Enums;

/** Trạng thái báo cáo vi phạm nội dung cộng đồng. */
enum ModerationReportStatus: string
{
    case PENDING = 'PENDING';
    case RESOLVED = 'RESOLVED';
    case DISMISSED = 'DISMISSED';
}
