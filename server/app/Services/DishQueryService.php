<?php

namespace App\Services;

use App\Enums\InteractionType;
use App\Models\SystemDish;
use App\Models\User;
use App\Models\UserDishInteraction;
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
     * Loại món chứa nguyên liệu dị ứng (cả liên kết pivot lẫn văn bản tên/nguyên liệu)
     * và món người dùng đã đánh dấu DISLIKE/ALLERGY.
     */
    public function excludeUnsafeFor(Builder $query, ?User $user): Builder
    {
        if (! $user) {
            return $query;
        }

        $query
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

        $allergyNames = $user->allergyIngredients()->pluck('name')->all();
        if ($allergyNames !== []) {
            $matcher = app(AllergyMatcher::class);
            $driver = $query->getConnection()->getDriverName();
            $keywords = [];
            foreach ($allergyNames as $name) {
                foreach ($matcher->keywordsFor((string) $name) as $kw) {
                    $keywords[$kw] = true;
                }
            }

            if ($keywords !== []) {
                $query->whereNot(function (Builder $unsafeQ) use ($keywords, $driver) {
                    foreach (array_keys($keywords) as $kw) {
                        if ($driver === 'mysql' || $driver === 'mariadb') {
                            $pattern = '(^|[^\\p{L}\\p{N}])'.preg_quote($kw, '/').'([^\\p{L}\\p{N}]|$)';
                            $unsafeQ->orWhereRaw("REGEXP_LIKE(LOWER(title), ?, 'i')", [$pattern])
                                ->orWhereRaw("REGEXP_LIKE(LOWER(COALESCE(instructions, '')), ?, 'i')", [$pattern]);
                        } else {
                            $capitalized = mb_strtoupper(mb_substr($kw, 0, 1, 'UTF-8'), 'UTF-8').mb_substr($kw, 1, null, 'UTF-8');
                            $titleNorm = "(' ' || REPLACE(REPLACE(REPLACE(REPLACE(LOWER(title), ',', ' '), '.', ' '), '\"', ' '), '-', ' ') || ' ')";
                            $titleRaw = "(' ' || REPLACE(REPLACE(REPLACE(REPLACE(title, ',', ' '), '.', ' '), '\"', ' '), '-', ' ') || ' ')";
                            $instNorm = "(' ' || REPLACE(REPLACE(REPLACE(REPLACE(LOWER(COALESCE(instructions, '')), ',', ' '), '.', ' '), '\"', ' '), '-', ' ') || ' ')";
                            $instRaw = "(' ' || REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(instructions, ''), ',', ' '), '.', ' '), '\"', ' '), '-', ' ') || ' ')";
                            $unsafeQ->orWhereRaw("{$titleNorm} LIKE ?", ['% '.$kw.' %'])
                                ->orWhereRaw("{$titleRaw} LIKE ?", ['% '.$capitalized.' %'])
                                ->orWhereRaw("{$instNorm} LIKE ?", ['% '.$kw.' %'])
                                ->orWhereRaw("{$instRaw} LIKE ?", ['% '.$capitalized.' %']);
                        }
                    }
                });
            }
        }

        return $query;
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

    /**
     * Gắn trực tiếp các cờ tương tác lên model đã nạp từ route binding để tránh truy vấn lại `system_dishes`.
     */
    public function attachUserFlagsToDish(SystemDish $dish, ?User $user): void
    {
        if (! $user) {
            return;
        }

        $types = UserDishInteraction::query()
            ->where('user_id', $user->id)
            ->where('dish_id', $dish->id)
            ->pluck('interaction_type')
            ->map(fn ($type): string => $type instanceof InteractionType ? $type->value : (string) $type)
            ->all();

        $dish->setAttribute('is_favourited', in_array(InteractionType::FAVOURITE->value, $types, true));
        $dish->setAttribute('is_disliked', in_array(InteractionType::DISLIKE->value, $types, true));
        $dish->setAttribute('is_allergic', in_array(InteractionType::ALLERGY->value, $types, true));
    }

    /** @var array<string, list<string>> */
    private const ENGLISH_TO_VIETNAMESE = [
        'chicken' => ['gà'],
        'duck' => ['vịt'],
        'beef' => ['bò'],
        'pork' => ['heo', 'lợn', 'sườn', 'ba chỉ'],
        'rib' => ['sườn'],
        'ribs' => ['sườn'],
        'fish' => ['cá'],
        'salmon' => ['cá hồi'],
        'tuna' => ['cá ngừ'],
        'shrimp' => ['tôm'],
        'prawn' => ['tôm'],
        'crab' => ['cua', 'ghẹ'],
        'squid' => ['mực'],
        'octopus' => ['bạch tuộc'],
        'clam' => ['ngao', 'nghêu'],
        'oyster' => ['hàu'],
        'snail' => ['ốc'],
        'eel' => ['lươn'],
        'frog' => ['ếch'],
        'egg' => ['trứng'],
        'eggs' => ['trứng'],
        'tofu' => ['đậu hũ', 'đậu phụ'],
        'sausage' => ['xúc xích', 'lạp xưởng'],
        'bacon' => ['ba chỉ'],
        'meat' => ['thịt'],
        'seafood' => ['hải sản', 'tôm', 'cá', 'mực'],
        'rice' => ['cơm', 'xôi'],
        'noodle' => ['mì', 'bún', 'phở', 'miến', 'hủ tiếu'],
        'noodles' => ['mì', 'bún', 'phở', 'miến', 'hủ tiếu'],
        'soup' => ['canh', 'súp'],
        'porridge' => ['cháo'],
        'congee' => ['cháo'],
        'hotpot' => ['lẩu'],
        'hot pot' => ['lẩu'],
        'salad' => ['salad', 'gỏi', 'nộm'],
        'spring roll' => ['gỏi cuốn', 'chả giò', 'nem'],
        'curry' => ['cà ri'],
        'bread' => ['bánh mì'],
        'cake' => ['bánh'],
        'pancake' => ['bánh xèo', 'bánh'],
        'dumpling' => ['há cảo', 'hoành thánh', 'bánh bao'],
        'stew' => ['hầm', 'kho', 'ragu'],
        'vegetable' => ['rau'],
        'vegetables' => ['rau'],
        'mushroom' => ['nấm'],
        'mushrooms' => ['nấm'],
        'potato' => ['khoai tây'],
        'sweet potato' => ['khoai lang'],
        'tomato' => ['cà chua'],
        'pumpkin' => ['bí đỏ'],
        'cabbage' => ['bắp cải', 'cải thảo'],
        'spinach' => ['cải bó xôi', 'rau muống'],
        'corn' => ['bắp', 'ngô'],
        'bean' => ['đậu'],
        'beans' => ['đậu'],
        'lotus' => ['sen'],
        'bamboo' => ['măng'],
        'avocado' => ['bơ'],
        'mango' => ['xoài'],
        'pineapple' => ['thơm', 'dứa'],
        'coconut' => ['dừa'],
        'lemongrass' => ['sả'],
        'ginger' => ['gừng'],
        'garlic' => ['tỏi'],
        'chili' => ['ớt'],
        'pepper' => ['tiêu'],
        'honey' => ['mật ong'],
        'butter' => ['bơ'],
        'cheese' => ['phô mai'],
        'milk' => ['sữa'],
        'tea' => ['trà'],
        'coffee' => ['cà phê'],
        'smoothie' => ['sinh tố'],
        'fried' => ['chiên', 'rán'],
        'grilled' => ['nướng'],
        'roasted' => ['nướng', 'quay', 'rang'],
        'steamed' => ['hấp'],
        'boiled' => ['luộc'],
        'braised' => ['kho', 'om', 'rim'],
        'stir fry' => ['xào'],
        'stir-fry' => ['xào'],
        'stir fried' => ['xào'],
        'sweet and sour' => ['chua ngọt'],
        'spicy' => ['cay', 'sa tế'],
        'sour' => ['chua'],
        'vegetarian' => ['chay'],
        'vegan' => ['chay'],
    ];

    /** @var array<string, string> */
    private const VIETNAMESE_CHAR_GROUPS = [
        'a' => '[aàáảãạăắằẳẵặâấầẩẫậ]',
        'd' => '[dđ]',
        'e' => '[eèéẻẽẹêếềểễệ]',
        'i' => '[iìíỉĩị]',
        'o' => '[oòóỏõọôốồổỗộơớờởỡợ]',
        'u' => '[uùúủũụưứừửữự]',
        'y' => '[yỳýỷỹỵ]',
    ];

    // [Thuyết trình slide 3] Tìm kiếm chuẩn theo tên món cho toàn bộ kho món:
    // - Hỗ trợ tiếng Việt có dấu (khớp chính xác dấu của từng từ), không dấu (kể cả d/đ), và gõ lẫn có/không dấu.
    // - Hỗ trợ từ khóa tiếng Anh đơn và ghép (vd: "chicken", "fried chicken", "beef soup").
    // - Nhiều từ sẽ yêu cầu mọi từ đều xuất hiện trong tên món (vd: "gà mật ong" tìm ra "Gà nướng mật ong").
    public function search(Builder $query, ?string $term): Builder
    {
        $term = trim((string) preg_replace('/\s+/u', ' ', (string) $term));
        if ($term === '') {
            return $query;
        }

        $driver = $query->getConnection()->getDriverName();
        $lower = mb_strtolower($term, 'UTF-8');

        // 1. Khớp trực tiếp cụm tiếng Anh có sẵn trong từ điển (vd: "chicken", "spring roll", "sweet and sour")
        if (isset(self::ENGLISH_TO_VIETNAMESE[$lower])) {
            $candidates = array_values(array_unique([$lower, ...self::ENGLISH_TO_VIETNAMESE[$lower]]));

            return $query->where(function (Builder $q) use ($candidates, $driver) {
                foreach ($candidates as $candidate) {
                    $q->orWhere(fn (Builder $sub) => $this->applyAllWordsMatch($sub, $candidate, $driver));
                }
            });
        }

        // 2. Tách theo từng từ: mỗi từ phải khớp trong tên món (có mở rộng sang tiếng Việt nếu là từ tiếng Anh)
        $words = explode(' ', $lower);

        return $query->where(function (Builder $andQ) use ($words, $driver) {
            foreach ($words as $word) {
                if ($word === '') {
                    continue;
                }

                $options = isset(self::ENGLISH_TO_VIETNAMESE[$word])
                    ? array_values(array_unique([$word, ...self::ENGLISH_TO_VIETNAMESE[$word]]))
                    : [$word];

                $andQ->where(function (Builder $optQ) use ($options, $driver) {
                    foreach ($options as $opt) {
                        $optQ->orWhere(fn (Builder $sub) => $this->applyAllWordsMatch($sub, $opt, $driver));
                    }
                });
            }
        });
    }

    /**
     * Khớp tất cả các từ trong một cụm (vd: "đậu hũ" → phải chứa cả "đậu" và "hũ" trong title).
     */
    private function applyAllWordsMatch(Builder $query, string $phrase, string $driver): Builder
    {
        $words = array_values(array_filter(explode(' ', mb_strtolower(trim($phrase), 'UTF-8'))));

        foreach ($words as $word) {
            $this->applySingleWordMatch($query, $word, $driver);
        }

        return $query;
    }

    /**
     * Khớp đúng ranh giới 1 từ trên cột `title` (không dính nhầm kiểu "ga" → "gạo").
     * Từ nào có dấu tiếng Việt thì khớp chính xác dấu; từ nào không dấu thì tự mở rộng dấu tiếng Việt (kể cả d/đ).
     */
    private function applySingleWordMatch(Builder $query, string $word, string $driver): Builder
    {
        $hasDiacritics = preg_match('/[àáảãạăắằẳẵặâấầẩẫậđèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/iu', $word) === 1;

        if ($driver === 'mysql' || $driver === 'mariadb') {
            $body = $hasDiacritics
                ? preg_quote($word, '/')
                : $this->buildAccentFoldedRegex($word);
            $pattern = '(^|[^\\p{L}\\p{N}])'.$body.'([^\\p{L}\\p{N}]|$)';

            return $query->whereRaw("REGEXP_LIKE(LOWER(title), ?, 'i')", [$pattern]);
        }

        // SQLite (dùng cho test/local): dùng slug (ASCII thường phân tách bằng '-') khi từ không dấu
        if (! $hasDiacritics) {
            $slugWord = trim((string) preg_replace('/[^a-z0-9]+/', '-', $word), '-');
            if ($slugWord !== '') {
                return $query->where(function (Builder $q) use ($slugWord, $word) {
                    $q->whereRaw("('-' || LOWER(slug) || '-') LIKE ?", ['%-'.$slugWord.'-%'])
                        ->orWhereRaw('LOWER(title) LIKE ?', ['%'.$word.'%']);
                });
            }
        }

        // SQLite LOWER() không tự hạ chữ hoa có dấu tiếng Việt (vd: 'Đ' → 'đ'), nên kiểm tra thêm dạng viết hoa chữ đầu
        $capitalized = mb_strtoupper(mb_substr($word, 0, 1, 'UTF-8'), 'UTF-8').mb_substr($word, 1, null, 'UTF-8');

        return $query->where(function (Builder $q) use ($word, $capitalized) {
            $q->whereRaw('LOWER(title) LIKE ?', ['%'.$word.'%'])
                ->orWhere('title', 'like', '%'.$capitalized.'%');
        });
    }

    private function buildAccentFoldedRegex(string $word): string
    {
        $chars = preg_split('//u', $word, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $out = '';

        foreach ($chars as $ch) {
            $out .= self::VIETNAMESE_CHAR_GROUPS[$ch] ?? preg_quote($ch, '/');
        }

        return $out;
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
            'quick' => $query->whereNotNull('cook_time_minutes')
                ->where('cook_time_minutes', '>', 0)
                ->where('cook_time_minutes', '<=', 15),
            default => $query,
        };
    }

    public function packType(Builder $query, ?string $packType): Builder
    {
        return match ($packType) {
            'breakfast' => $query->where(function (Builder $q) {
                $q->where(function (Builder $sub) {
                    $sub->whereNotNull('cook_time_minutes')
                        ->where('cook_time_minutes', '>', 0)
                        ->where('cook_time_minutes', '<=', 15);
                })->orWhere('title', 'like', '%sáng%');
            }),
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
            'breakfast', 'Sáng sớm' => $query->where(function (Builder $q) {
                $q->where(function (Builder $sub) {
                    $sub->whereNotNull('cook_time_minutes')
                        ->where('cook_time_minutes', '>', 0)
                        ->where('cook_time_minutes', '<=', 15);
                })
                    ->orWhere('title', 'like', '%sáng%')
                    ->orWhere('title', 'like', '%bánh mì%')
                    ->orWhere('title', 'like', '%xôi%');
            }),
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
