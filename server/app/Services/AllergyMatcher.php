<?php

namespace App\Services;

use App\Models\NutritionIngredient;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Khớp nguyên liệu chuẩn hóa (`nutrition_ingredients`) với văn bản nguyên liệu / tên món
 * để vừa hiển thị đủ nguyên liệu có thể chọn trong hộp thoại Báo dị ứng,
 * vừa đảm bảo lọc loại trừ món chứa nguyên liệu dị ứng kể cả khi món chưa có bản ghi pivot.
 */
class AllergyMatcher
{
    /**
     * Các nguyên liệu phổ biến & thường gây dị ứng bổ sung vào `nutrition_ingredients`
     * (ngoài 32 nguyên liệu gốc trong catalog.json.gz).
     *
     * @var list<array{name: string, calo_per_100g: float, refuse_rate: float}>
     */
    public const EXTRA_INGREDIENTS = [
        ['name' => 'Thịt vịt', 'calo_per_100g' => 200.00, 'refuse_rate' => 25.00],
        ['name' => 'Cua / Ghẹ', 'calo_per_100g' => 87.00, 'refuse_rate' => 45.00],
        ['name' => 'Nghêu / Sò / Ốc', 'calo_per_100g' => 74.00, 'refuse_rate' => 50.00],
        ['name' => 'Hàu tươi', 'calo_per_100g' => 68.00, 'refuse_rate' => 50.00],
        ['name' => 'Bạch tuộc', 'calo_per_100g' => 82.00, 'refuse_rate' => 15.00],
        ['name' => 'Thịt ếch', 'calo_per_100g' => 73.00, 'refuse_rate' => 35.00],
        ['name' => 'Măng tươi / Măng chua', 'calo_per_100g' => 25.00, 'refuse_rate' => 15.00],
        ['name' => 'Dừa tươi / Nước cốt dừa', 'calo_per_100g' => 180.00, 'refuse_rate' => 10.00],
        ['name' => 'Sả', 'calo_per_100g' => 99.00, 'refuse_rate' => 20.00],
        ['name' => 'Gừng', 'calo_per_100g' => 80.00, 'refuse_rate' => 15.00],
        ['name' => 'Củ sắn (củ đậu)', 'calo_per_100g' => 38.00, 'refuse_rate' => 12.00],
        ['name' => 'Đậu nành / Tương đậu', 'calo_per_100g' => 400.00, 'refuse_rate' => 0.00],
        ['name' => 'Bún / Phở / Miến', 'calo_per_100g' => 110.00, 'refuse_rate' => 0.00],
        ['name' => 'Khoai tây / Khoai lang', 'calo_per_100g' => 93.00, 'refuse_rate' => 15.00],
        ['name' => 'Bí đỏ / Bí đao', 'calo_per_100g' => 26.00, 'refuse_rate' => 20.00],
        ['name' => 'Rau thơm (ngò, húng, quế)', 'calo_per_100g' => 23.00, 'refuse_rate' => 10.00],
        ['name' => 'Chanh / Tắc', 'calo_per_100g' => 29.00, 'refuse_rate' => 35.00],
        ['name' => 'Ớt tươi', 'calo_per_100g' => 40.00, 'refuse_rate' => 10.00],
    ];

    /**
     * Bản đồ từ khóa nhận diện (đã viết thường) cho các nguyên liệu chuẩn hóa trong kho món.
     *
     * @var array<string, list<string>>
     */
    private const KEYWORD_MAP = [
        'thịt nạc heo' => ['thịt heo', 'thịt lợn', 'thịt nạc', 'thịt xay', 'ba chỉ', 'ba rọi', 'giò sống', 'nạc vai', 'nạc dăm'],
        'sườn non heo' => ['sườn non', 'sườn heo', 'sườn sụn', 'sườn'],
        'thịt bò bắp' => ['thịt bò', 'bò bắp', 'bò thăn', 'nạm bò', 'gầu bò', 'bắp bò', 'bò'],
        'thịt gà ta' => ['thịt gà', 'gà ta', 'ức gà', 'đùi gà', 'cánh gà', 'chân gà', 'phi lê gà', 'lòng gà'],
        'tôm sú tươi' => ['tôm sú', 'tôm thẻ', 'tôm đất', 'tôm khô', 'tôm tươi', 'chả tôm', 'tôm'],
        'cá lóc phi lê' => ['cá lóc', 'cá hồi', 'cá thu', 'cá basa', 'cá diêu hồng', 'cá nục', 'cá trắm', 'cá chép', 'cá ngừ', 'cá trứng', 'cá cơm', 'cá'],
        'lươn đồng' => ['lươn'],
        'trứng gà' => ['trứng gà', 'lòng trắng trứng', 'lòng đỏ trứng', 'trứng vịt', 'trứng cút', 'trứng'],
        'đậu hũ trắng' => ['đậu hũ', 'đậu phụ', 'tàu hũ'],
        'nấm mèo khô' => ['nấm mèo', 'mộc nhĩ'],
        'nấm rơm tươi' => ['nấm rơm', 'nấm hương', 'nấm đông cô', 'nấm kim châm', 'nấm đùi gà', 'nấm bào ngư', 'nấm'],
        'cà chua' => ['cà chua'],
        'bông cải xanh' => ['bông cải xanh', 'súp lơ xanh', 'bông cải'],
        'bắp ngọt' => ['bắp ngọt', 'ngô ngọt', 'bắp mỹ', 'hạt bắp'],
        'bạc hà (dọc mùng)' => ['bạc hà', 'dọc mùng'],
        'đậu bắp' => ['đậu bắp'],
        'cải chua' => ['cải chua', 'dưa cải'],
        'giá đỗ' => ['giá đỗ', 'giá sống'],
        'dứa (thơm)' => ['dứa', 'trái thơm', 'thơm băm', 'khóm'],
        'đậu phộng (lạc)' => ['đậu phộng', 'lạc rang', 'đậu phụng'],
        'mực tươi' => ['mực tươi', 'mực ống', 'mực lá', 'mực khô', 'mực nang', 'mực'],
        'sữa bò tươi' => ['sữa tươi', 'sữa bò', 'sữa đặc', 'kem tươi', 'whipping cream', 'phô mai', 'mayonnaise'],
        'bột mì đa dụng' => ['bột mì', 'bánh mì', 'bánh quẩy'],
        'mè trắng (vừng)' => ['mè trắng', 'mè rang', 'mè đen', 'hạt mè', 'vừng'],
        'hành tây' => ['hành tây'],
        'tỏi khô' => ['tỏi khô', 'tỏi băm', 'tỏi phi', 'hành tỏi', 'tép tỏi', 'tỏi'],
        'ớt chuông' => ['ớt chuông'],
        'bơ thực vật' => ['bơ thực vật', 'bơ lạt', 'bơ mặn'],
        'cơm trắng gạo tẻ' => ['cơm trắng', 'gạo tẻ', 'cơm nguội'],
        'mì ý (spaghetti)' => ['mì ý', 'spaghetti'],
        'cà rốt' => ['cà rốt'],
        'hành tím' => ['hành tím', 'hành khô', 'hành tỏi', 'hành phi'],
        'thịt vịt' => ['thịt vịt', 'vịt xiêm', 'đùi vịt', 'ức vịt', 'cánh vịt', 'lẩu vịt', 'vịt'],
        'cua / ghẹ' => ['thịt cua', 'cua đồng', 'cua biển', 'ghẹ', 'cua'],
        'nghêu / sò / ốc' => ['nghêu', 'ngao', 'sò huyết', 'sò điệp', 'sò lông', 'ốc hương', 'ốc bươu', 'ốc'],
        'hàu tươi' => ['hàu sữa', 'hàu tươi', 'hàu'],
        'bạch tuộc' => ['bạch tuộc'],
        'thịt ếch' => ['thịt ếch', 'đùi ếch', 'ếch'],
        'măng tươi / măng chua' => ['măng chua', 'măng tươi', 'măng khô', 'măng tây', 'măng'],
        'dừa tươi / nước cốt dừa' => ['nước dừa', 'nước cốt dừa', 'cơm dừa', 'dừa tươi', 'dừa nạo', 'dừa'],
        'sả' => ['sả cây', 'sả băm', 'cây sả', 'sả'],
        'gừng' => ['gừng băm', 'gừng tươi', 'củ gừng', 'gừng'],
        'củ sắn (củ đậu)' => ['củ sắn', 'củ đậu'],
        'đậu nành / tương đậu' => ['đậu nành', 'sữa đậu nành', 'tương đậu', 'tương hột', 'nước tương'],
        'bún / phở / miến' => ['bún tươi', 'bún gạo', 'bánh phở', 'miến dong', 'miến'],
        'khoai tây / khoai lang' => ['khoai tây', 'khoai lang', 'khoai môn'],
        'bí đỏ / bí đao' => ['bí đỏ', 'bí đao', 'bí xanh'],
        'rau thơm (ngò, húng, quế)' => ['ngò rí', 'ngò gai', 'rau om', 'húng quế', 'rau răm', 'tía tô', 'kinh giới'],
        'chanh / tắc' => ['nước cốt chanh', 'chanh tươi', 'lá chanh', 'trái tắc', 'nước tắc', 'chanh'],
        'ớt tươi' => ['ớt hiểm', 'ớt sừng', 'ớt tươi', 'ớt khô', 'ớt băm', 'ớt bột'],
    ];

    /**
     * Bổ sung các nguyên liệu phổ biến vào bảng `nutrition_ingredients` nếu chưa có (an toàn khi chạy nhiều lần).
     */
    public static function seedExtraIngredients(): void
    {
        $now = now();
        foreach (self::EXTRA_INGREDIENTS as $item) {
            $exists = DB::table('nutrition_ingredients')->where('name', $item['name'])->exists();
            if (! $exists) {
                DB::table('nutrition_ingredients')->insert([
                    'name' => $item['name'],
                    'calo_per_100g' => $item['calo_per_100g'],
                    'refuse_rate' => $item['refuse_rate'],
                    'created_at' => $now,
                ]);
            }
        }
        Cache::forget('nutrition_ingredients:all_for_allergy_match:v2');
    }

    /**
     * Hậu tố sơ chế phổ biến cần bóc tách khi rút từ khóa lọc dị ứng từ tên nguyên liệu gốc
     * (vd: "Hành tím thái lát" → "hành tím", "Gừng thái sợi" → "gừng", "Hạt sen tươi" → "hạt sen").
     */
    private const PREP_SUFFIX_PATTERN = '/\s+(?:thái\s+lát|thái\s+sợi|thái\s+hạt\s+lựu|thái\s+mỏng|thái\s+nhỏ|cắt\s+khúc|cắt\s+nhỏ|cắt\s+miếng|băm\s+nhuyễn|băm\s+nhỏ|băm|xay\s+nhuyễn|xay|đập\s+dập|bóc\s+vỏ|size\s*\d+(?:\s*-\s*\d+)?|đã\s+luộc|luộc\s+chín|tươi|khô|lớn|nhỏ)\b.*$/iu';

    /** @var list<string> */
    private const TOO_GENERIC_KEYWORDS = ['lá', 'củ', 'hạt', 'nước', 'bột', 'thịt', 'rau', 'trái', 'quả', 'xốt', 'sốt', 'dầu', 'màu'];

    /**
     * Lấy danh sách từ khóa để kiểm tra món có chứa nguyên liệu dị ứng hay không.
     *
     * @return list<string>
     */
    public function keywordsFor(string $ingredientName): array
    {
        $lower = mb_strtolower(trim($ingredientName), 'UTF-8');
        if ($lower === '') {
            return [];
        }

        if (isset(self::KEYWORD_MAP[$lower])) {
            return self::KEYWORD_MAP[$lower];
        }

        $keywords = [$lower];

        // Bỏ phần ghi chú trong ngoặc nếu có, vd: "Bắp hạt vàng (đã luộc)" → "bắp hạt vàng"
        $withoutParens = trim((string) preg_replace('/\([^)]*\)/u', '', $lower));
        $withoutParens = trim((string) preg_replace('/\s+/u', ' ', $withoutParens));
        if ($withoutParens !== '' && $withoutParens !== $lower) {
            $keywords[] = $withoutParens;
        }

        // Bỏ phần sơ chế phía sau, vd: "Hành tím thái lát" → "hành tím", "Gừng thái sợi" → "gừng"
        $base = trim((string) preg_replace(self::PREP_SUFFIX_PATTERN, '', $withoutParens !== '' ? $withoutParens : $lower));
        if (
            $base !== ''
            && mb_strlen($base, 'UTF-8') >= 2
            && ! in_array($base, self::TOO_GENERIC_KEYWORDS, true)
        ) {
            $keywords[] = $base;
        }

        return array_values(array_unique($keywords));
    }

    /**
     * Tách một dòng nguyên liệu ghép nhiều món bằng dấu phẩy (ngoài ngoặc đơn) thành từng nguyên liệu riêng lẻ.
     * Ví dụ: "Mè rang, tiêu, đường, nước mắm, dầu ăn" → ["Mè rang", "Tiêu", "Đường", "Nước mắm", "Dầu ăn"].
     * Giữ nguyên dấu phẩy bên trong ngoặc đơn như "Rau thơm (ngò, húng, quế)".
     *
     * @return list<string>
     */
    public function splitCompoundIngredientName(string $raw): array
    {
        $raw = trim($raw);
        if ($raw === '') {
            return [];
        }

        // Tách theo dấu ',' hoặc ';' khi không nằm trong ngoặc đơn (...)
        $parts = preg_split('/[,;](?![^(]*\))/u', $raw) ?: [$raw];
        $items = [];

        foreach ($parts as $part) {
            $clean = trim((string) preg_replace('/\s+/u', ' ', $part));
            $clean = trim((string) preg_replace('/\s*(?:vừa\s+đủ|tùy\s+thích|tùy\s+khẩu\s+vị)\s*$/iu', '', $clean));
            $clean = trim($clean, " \t\n\r\0\x0B.,;:-");
            if ($clean === '' || mb_strlen($clean, 'UTF-8') < 2) {
                continue;
            }

            // Viết hoa chữ cái đầu cho đồng đều (vd: "tiêu" → "Tiêu")
            $first = mb_strtoupper(mb_substr($clean, 0, 1, 'UTF-8'), 'UTF-8');
            $rest = mb_substr($clean, 1, null, 'UTF-8');
            $items[] = $first.$rest;
        }

        return $items;
    }

    /**
     * Xây dựng danh sách nguyên liệu cho hộp thoại Báo dị ứng trùng khớp với "Nguyên liệu chuẩn bị" của món,
     * đồng thời tự tách các dòng ghép nhiều nguyên liệu (vd: "Mè rang, tiêu, đường, nước mắm, dầu ăn").
     * Nếu món không có nguyên liệu văn bản (món tạo thủ công từ Admin), giữ nguyên danh sách liên kết từ pivot.
     *
     * @param  list<array<string, mixed>>  $preparedIngredients
     * @param  list<array<string, mixed>>  $linkedIngredients
     * @return list<array<string, mixed>>
     */
    public function buildSelectableFromPreparedIngredients(array $preparedIngredients, array $linkedIngredients): array
    {
        if ($preparedIngredients === []) {
            return array_values($linkedIngredients);
        }

        $existingByLowerName = [];
        foreach ($this->cachedIngredients() as $ing) {
            $existingByLowerName[mb_strtolower(trim($ing['name']), 'UTF-8')] = $ing;
        }

        $result = [];
        $seen = [];

        foreach ($preparedIngredients as $item) {
            $rawName = trim((string) ($item['name'] ?? ''));
            if ($rawName === '') {
                continue;
            }

            foreach ($this->splitCompoundIngredientName($rawName) as $name) {
                $key = mb_strtolower($name, 'UTF-8');
                if (isset($seen[$key])) {
                    continue;
                }
                $seen[$key] = true;

                // Khớp theo tên chính xác hoặc tên gốc sau khi bỏ hậu tố sơ chế (vd: "Hành tím thái lát" → "Hành tím")
                $matched = $existingByLowerName[$key] ?? null;
                if ($matched === null) {
                    foreach ($this->keywordsFor($name) as $kw) {
                        if (isset($existingByLowerName[$kw])) {
                            $matched = $existingByLowerName[$kw];
                            break;
                        }
                    }
                }

                $result[] = [
                    'ingredient_id' => $matched ? (int) $matched['id'] : null,
                    'name' => $name,
                    'quantity_display' => $item['quantity_display'] ?? null,
                    'weight_in_grams' => $item['weight_in_grams'] ?? null,
                    'calo_per_100g' => $matched ? (float) $matched['calo_per_100g'] : (float) ($item['calo_per_100g'] ?? 80),
                    'refuse_rate' => $matched ? (float) $matched['refuse_rate'] : (float) ($item['refuse_rate'] ?? 5),
                ];
            }
        }

        return $result;
    }

    /**
     * Tìm hoặc tự tạo bản ghi `nutrition_ingredients` theo tên nguyên liệu chuẩn bị mà người dùng chọn báo dị ứng.
     *
     * @param  list<string>  $names
     * @return list<int>
     */
    public function findOrCreateIngredientIdsByNames(array $names, DishIngredientParser $parser): array
    {
        $ids = [];
        $created = false;

        foreach ($names as $rawName) {
            $clean = trim((string) preg_replace('/\s+/u', ' ', (string) $rawName));
            if ($clean === '') {
                continue;
            }

            $lower = mb_strtolower($clean, 'UTF-8');
            $existing = NutritionIngredient::query()
                ->whereRaw('LOWER(name) = ?', [$lower])
                ->first();

            if ($existing) {
                $ids[] = (int) $existing->id;

                continue;
            }

            $parsed = $parser->inferIngredients(['ingredients' => [$clean]])['ingredients'][0] ?? null;
            $ingredient = NutritionIngredient::create([
                'name' => $clean,
                'calo_per_100g' => (float) ($parsed['calo_per_100g'] ?? 80),
                'refuse_rate' => (float) ($parsed['refuse_rate'] ?? 5),
            ]);
            $ids[] = (int) $ingredient->id;
            $created = true;
        }

        if ($created) {
            Cache::forget('nutrition_ingredients:all_for_allergy_match:v2');
        }

        return array_values(array_unique($ids));
    }

    /**
     * So khớp danh sách nguyên liệu chuẩn hóa từ tên món + mảng nguyên liệu văn bản,
     * gộp cùng các nguyên liệu đã liên kết sẵn trong `system_dish_ingredients`.
     *
     * @param  list<array<string, mixed>>  $linkedIngredients
     * @param  list<string>  $rawLines
     * @return list<array<string, mixed>>
     */
    public function resolveAllergyIngredients(array $linkedIngredients, string $title, array $rawLines): array
    {
        $byId = [];
        foreach ($linkedIngredients as $item) {
            if (isset($item['ingredient_id'])) {
                $byId[(int) $item['ingredient_id']] = $item;
            }
        }

        $haystack = mb_strtolower(trim($title.' '.implode(' ', $rawLines)), 'UTF-8');
        if ($haystack === '') {
            return array_values($byId);
        }

        $allIngredients = $this->cachedIngredients();
        foreach ($allIngredients as $ingredient) {
            $id = (int) $ingredient['id'];
            if (isset($byId[$id])) {
                continue;
            }

            if ($this->matchesAnyKeyword($haystack, $this->keywordsFor($ingredient['name']))) {
                $byId[$id] = [
                    'ingredient_id' => $id,
                    'name' => $ingredient['name'],
                    'quantity_display' => null,
                    'weight_in_grams' => null,
                    'calo_per_100g' => (float) $ingredient['calo_per_100g'],
                    'refuse_rate' => (float) $ingredient['refuse_rate'],
                ];
            }
        }

        return array_values($byId);
    }

    /**
     * Kiểm tra chuỗi văn bản có chứa bất kỳ từ khóa nào theo đúng ranh giới từ hay không.
     *
     * @param  list<string>  $keywords
     */
    public function matchesAnyKeyword(string $haystackLower, array $keywords): bool
    {
        foreach ($keywords as $keyword) {
            $pattern = '/(?<![\p{L}\p{N}])'.preg_quote($keyword, '/').'(?![\p{L}\p{N}])/u';
            if (preg_match($pattern, $haystackLower) === 1) {
                return true;
            }
        }

        return false;
    }

    /**
     * Chỉ lưu mảng thuần (primitive array) trong Cache vì Laravel 13 tắt unserialize object
     * (`serializable_classes => false`) — lưu Eloquent Collection sẽ bị `__PHP_Incomplete_Class`.
     *
     * @return list<array{id: int, name: string, calo_per_100g: float, refuse_rate: float}>
     */
    private function cachedIngredients(): array
    {
        $fetch = fn (): array => NutritionIngredient::query()
            ->get(['id', 'name', 'calo_per_100g', 'refuse_rate'])
            ->map(fn (NutritionIngredient $ing): array => [
                'id' => (int) $ing->id,
                'name' => (string) $ing->name,
                'calo_per_100g' => (float) $ing->calo_per_100g,
                'refuse_rate' => (float) $ing->refuse_rate,
            ])
            ->values()
            ->all();

        if (app()->runningUnitTests()) {
            return $fetch();
        }

        $cached = Cache::remember('nutrition_ingredients:all_for_allergy_match:v2', 600, $fetch);

        return is_array($cached) ? $cached : $fetch();
    }
}
