<?php

namespace App\Enums;

enum CommentStatus: string
{
    case PUBLISHED = 'PUBLISHED';
    case HIDDEN = 'HIDDEN';
    case DELETED = 'DELETED';
}
