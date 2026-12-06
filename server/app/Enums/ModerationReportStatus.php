<?php

namespace App\Enums;

/** Trạng thái báo cáo vi phạm nội dung cộng đồng. */
// [Thuyết trình slide 10] Trạng thái báo cáo: PENDING, RESOLVED, DISMISSED
enum ModerationReportStatus: string
{
    case PENDING = 'PENDING';
    case RESOLVED = 'RESOLVED';
    case DISMISSED = 'DISMISSED';
}
