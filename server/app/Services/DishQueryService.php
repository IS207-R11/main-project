<?php

namespace App\Services;

use App\Enums\InteractionType;
use App\Models\SystemDish;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Query\Builder as QueryBuilder;

/**
 * Bộ lọc dùng chung cho danh sách món, Tinder và Gacha.
 *
 * Quy tắc an toàn quan trọng nhất: với người dùng đã đăng nhập, luôn loại bỏ món chứa nguyên liệu
 * họ dị ứng và món họ đã đánh dấu "không thích"/"dị ứng".
 *
 * Lưu ý: các bộ lọc chay/mặn, buổi ăn, danh mục dinh dưỡng hiện dựa trên từ khóa trong tên món
 * và mô tả vì dữ liệu scrape chưa có thẻ phân loại; bộ lọc `price` thực chất là dải năng lượng (Kcal).
 */
class DishQueryService
{
    /** @var list<string> */
    public const CATEGORIES = ['giam_mo', 'eat_clean', 'co_xuong', 'bo_mau', 'tri_nao', 'quick', 'gan', 'than'];

    /** @var list<string> */
    public const PACK_TYPES = ['random', 'breakfast', 'clean_eat', 'family'];

    /** @var list<string> */
    public const DIETARY = ['all', 'veg', 'meat'];

    /** @var list<string> */
    public const SESSIONS = ['all', 'auto', 'breakfast', 'lunch', 'snack', 'dinner', 'Sáng sớm', 'Giữa trưa', 'Chiều', 'Tối'];

    /** @var list<string> */
    public const CALORIE_BANDS = ['all', 'under_30k', '30k_50k', '50k_100k', 'over_100k', 'under_50', '50_80', '80_120', 'above_120'];

    public function query(): Builder
    {
        return SystemDish::query();
    }

    /**
     * Loại món chứa nguyên liệu dị ứng và món người dùng đã đánh dấu DISLIKE/ALLERGY.
     */
    public function excludeUnsafeFor(Builder $query, ?User $user): Builder
    {
        if (! $user) {
            return $query;
        }

        return $query
            ->whereNotExists(function (QueryBuilder $sub) use ($user) {
                $sub->selectRaw('1')
                    ->from('system_dish_ingredients as sdi')
                    ->join('user_allergy_ingredients as uai', 'uai.ingredient_id', '=', 'sdi.ingredient_id')
                    ->whereColumn('sdi.dish_id', 'system_dishes.id')
                    ->where('uai.user_id', $user->id);
            })
            ->whereNotExists(function (QueryBuilder $sub) use ($user) {
                $sub->selectRaw('1')
                    ->from('user_dish_interactions as udi')
                    ->whereColumn('udi.dish_id', 'system_dishes.id')
                    ->where('udi.user_id', $user->id)
                    ->whereIn('udi.interaction_type', [InteractionType::DISLIKE->value, InteractionType::ALLERGY->value]);
            });
    }

    /**
     * Gắn cờ is_favourited / is_disliked / is_allergic của người dùng hiện tại.
     */
    public function withUserFlags(Builder $query, ?User $user): Builder
    {
        if (! $user) {
            return $query;
        }

        $flags = [];
        foreach (['is_favourited' => InteractionType::FAVOURITE, 'is_disliked' => InteractionType::DISLIKE, 'is_allergic' => InteractionType::ALLERGY] as $alias => $type) {
            $flags["interactions as {$alias}"] = fn (Builder $q) => $q->where('user_id', $user->id)->where('interaction_type', $type->value);
        }

        return $query->withExists($flags);
    }

    public function search(Builder $query, ?string $term): Builder
    {
        $term = trim((string) $term);
        if ($term === '') {
            return $query;
        }

        return $query->where(function (Builder $q) use ($term) {
            $q->where('title', 'like', "%{$term}%")
                ->orWhere('instructions', 'like', "%{$term}%");
        });
    }

    public function category(Builder $query, ?string $category): Builder
    {
        return match ($category) {
            'giam_mo', 'eat_clean' => $query->where('total_calo', '<=', 400),
            'co_xuong' => $this->titleOrInstructionsLike($query, ['Bò', 'Gà'], ['protein']),
            'bo_mau' => $this->titleOrInstructionsLike($query, ['Bò', 'Lươn']),
            'tri_nao' => $this->titleOrInstructionsLike($query, ['Cá', 'Trứng']),
            'gan' => $this->titleOrInstructionsLike($query, ['Rau', 'Canh']),
            'than' => $this->titleOrInstructionsLike($query, ['Canh', 'Hấp']),
            'quick' => $query->where('instructions', 'like', '%15 phút%'),
            default => $query,
        };
    }

    public function packType(Builder $query, ?string $packType): Builder
    {
        return match ($packType) {
            'breakfast' => $this->titleOrInstructionsLike($query, ['sáng'], ['15 phút', '10 phút']),
            'clean_eat' => $query->where('total_calo', '<=', 400),
            'family' => $this->titleOrInstructionsLike($query, [], ['cơm', 'kho', 'canh']),
            default => $query,
        };
    }

    public function dietary(Builder $query, ?string $dietary): Builder
    {
        return match ($dietary) {
            'veg' => $this->titleOrInstructionsLike($query, ['chay'], ['chay']),
            'meat' => $query->where('title', 'not like', '%chay%')->where('instructions', 'not like', '%món chay%'),
            default => $query,
        };
    }

    public function session(Builder $query, ?string $session): Builder
    {
        $session = $session === 'auto' ? $this->currentSession() : $session;

        return match ($session) {
            'breakfast', 'Sáng sớm' => $this->titleOrInstructionsLike($query, ['sáng', 'bánh mì', 'xôi'], ['15 phút', '10 phút', 'sáng']),
            'lunch', 'Giữa trưa' => $this->titleOrInstructionsLike($query, ['cơm', 'canh', 'kho'], ['cơm']),
            'dinner', 'Tối' => $this->titleOrInstructionsLike($query, ['lẩu', 'nướng', 'hấp'], ['tối']),
            'snack', 'Chiều' => $this->titleOrInstructionsLike($query, ['chè', 'bánh', 'ăn vặt']),
            default => $query,
        };
    }

    /**
     * Dải năng lượng. Tham số mang tên `price` vì giao diện gọi là "mức giá".
     */
    public function calorieBand(Builder $query, ?string $band): Builder
    {
        return match ($band) {
            'under_30k', 'under_50' => $query->where('total_calo', '<=', 400),
            '30k_50k', '50_80' => $query->whereBetween('total_calo', [350, 550]),
            '50k_100k', 'over_100k', '80_120', 'above_120' => $query->where('total_calo', '>=', 450),
            default => $query,
        };
    }

    /**
     * Buổi ăn theo giờ hiện tại (giờ Việt Nam).
     */
    public function currentSession(): string
    {
        $hour = (int) now('Asia/Ho_Chi_Minh')->format('G');

        return match (true) {
            $hour >= 5 && $hour < 10 => 'breakfast',
            $hour >= 10 && $hour < 14 => 'lunch',
            $hour >= 14 && $hour < 17 => 'snack',
            default => 'dinner',
        };
    }

    /**
     * @param  list<string>  $titleKeywords
     * @param  list<string>  $instructionKeywords
     */
    private function titleOrInstructionsLike(Builder $query, array $titleKeywords, array $instructionKeywords = []): Builder
    {
        return $query->where(function (Builder $q) use ($titleKeywords, $instructionKeywords) {
            foreach ($titleKeywords as $keyword) {
                $q->orWhere('title', 'like', "%{$keyword}%");
            }
            foreach ($instructionKeywords as $keyword) {
                $q->orWhere('instructions', 'like', "%{$keyword}%");
            }
        });
    }
}
