<?php

namespace App\Enums;

/** Tương tác riêng tư của người dùng với món ăn hệ thống. */
enum InteractionType: string
{
    case FAVOURITE = 'FAVOURITE';
    case DISLIKE = 'DISLIKE';
    case ALLERGY = 'ALLERGY';
}
