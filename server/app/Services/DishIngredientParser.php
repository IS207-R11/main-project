<?php

namespace App\Services;

/**
 * Với các món được scrape (chưa có dòng nào trong `system_dish_ingredients`), suy ra danh sách
 * nguyên liệu và ước tính năng lượng từ chuỗi văn bản trong `instructions.ingredients_gram`.
 *
 * Đây là ước tính heuristic theo nhóm thực phẩm, chỉ dùng để hiển thị; món có nguyên liệu
 * chuẩn hóa luôn ưu tiên dữ liệu trong CSDL.
 */
class DishIngredientParser
{
    /**
     * Bảng năng lượng (Kcal/100g) và tỷ lệ thải bỏ (%) theo nhóm, xét theo thứ tự.
     *
     * @var list<array{keywords: list<string>, calo: int, refuse: int}>
     */
    private const FOOD_GROUPS = [
        ['keywords' => ['sườn', 'heo', 'lợn', 'ba rọi'], 'calo' => 260, 'refuse' => 15],
        ['keywords' => ['bò'], 'calo' => 180, 'refuse' => 5],
        ['keywords' => ['gà', 'vịt'], 'calo' => 165, 'refuse' => 12],
        ['keywords' => ['cá', 'tôm', 'mực', 'nghêu', 'sò', 'cua'], 'calo' => 95, 'refuse' => 15],
        ['keywords' => ['trứng'], 'calo' => 155, 'refuse' => 10],
        ['keywords' => ['đậu hũ', 'tàu hũ', 'đậu phụ'], 'calo' => 76, 'refuse' => 0],
        ['keywords' => ['dầu', 'mỡ', 'bơ'], 'calo' => 884, 'refuse' => 0],
        ['keywords' => ['khoai', 'bắp', 'bún', 'miến', 'bột'], 'calo' => 135, 'refuse' => 5],
        ['keywords' => ['cơm', 'gạo'], 'calo' => 130, 'refuse' => 0],
        ['keywords' => ['rau', 'cải', 'cà chua', 'dưa', 'ớt', 'hành', 'nấm'], 'calo' => 35, 'refuse' => 8],
    ];

    private const DEFAULT_CALO = 110;

    private const DEFAULT_REFUSE = 5;

    public function __construct(private NutritionCalculator $calculator) {}

    /**
     * Giải mã cột `instructions` (JSON hoặc văn bản thuần).
     *
     * @return array<string, mixed>
     */
    public function parseInstructions(?string $instructions): array
    {
        if ($instructions === null || $instructions === '') {
            return [];
        }

        $decoded = json_decode($instructions, true);

        return is_array($decoded) ? $decoded : ['description' => $instructions];
    }

    /**
     * @param  array<string, mixed>  $parsedInstructions
     * @return array{ingredients: list<array<string, mixed>>, total_calo: float}
     */
    public function inferIngredients(array $parsedInstructions): array
    {
        $rawList = $parsedInstructions['ingredients_gram'] ?? $parsedInstructions['ingredients'] ?? [];
        if (! is_array($rawList)) {
            return ['ingredients' => [], 'total_calo' => 0.0];
        }

        $ingredients = [];
        foreach (array_values($rawList) as $index => $line) {
            if (! is_string($line) || trim($line) === '') {
                continue;
            }
            $ingredients[] = $this->parseLine($line, $index + 1);
        }

        return [
            'ingredients' => $ingredients,
            'total_calo' => $this->calculator->totalCalories($ingredients),
        ];
    }

    /**
     * Nguyên liệu suy luận từ văn bản không tồn tại trong bảng nutrition_ingredients:
     * `ingredient_id` = null (không được dùng làm khóa dị ứng), `position` chỉ để hiển thị.
     *
     * @return array{ingredient_id: null, position: int, inferred: true, name: string, quantity_display: string, weight_in_grams: float, calo_per_100g: int, refuse_rate: int}
     */
    private function parseLine(string $line, int $position): array
    {
        $cleaned = trim((string) preg_replace('/[\t\r\n]+/u', ' - ', $line));
        [$weight, $quantityDisplay] = $this->parseQuantity($cleaned);

        $name = trim((string) preg_split('/[\t:–-]+/u', $cleaned)[0]);
        if ($name === '' || mb_strlen($name) > 50) {
            $name = trim(mb_substr($cleaned, 0, 40));
        }

        [$calo, $refuse] = $this->classify(mb_strtolower($name));

        return [
            'ingredient_id' => null,
            'position' => $position,
            'inferred' => true,
            'name' => $name,
            'quantity_display' => $quantityDisplay,
            'weight_in_grams' => $weight,
            'calo_per_100g' => $calo,
            'refuse_rate' => $refuse,
        ];
    }

    /**
     * @return array{0: float, 1: string}
     */
    private function parseQuantity(string $text): array
    {
        if (preg_match('/(\d+(?:\.\d+)?)\s*(kg|gram|g|lạng)/iu', $text, $match)) {
            $value = (float) $match[1];
            if (mb_strtolower($match[2]) === 'kg') {
                return [$value * 1000, $this->formatNumber($value).'kg'];
            }

            return [$value, $this->formatNumber($value).'g'];
        }

        if (preg_match('/(\d+(?:\/\d+)?)\s*(?:quả|củ|trái|muỗng|M|m|chén|cái|nhánh|cọng|tép|lát)/iu', $text, $match)) {
            return [30.0, $match[0]];
        }

        return [15.0, 'Vừa đủ'];
    }

    /**
     * @return array{0: int, 1: int}
     */
    private function classify(string $lowerName): array
    {
        foreach (self::FOOD_GROUPS as $group) {
            foreach ($group['keywords'] as $keyword) {
                if (str_contains($lowerName, $keyword)) {
                    return [$group['calo'], $group['refuse']];
                }
            }
        }

        return [self::DEFAULT_CALO, self::DEFAULT_REFUSE];
    }

    private function formatNumber(float $value): string
    {
        return rtrim(rtrim(number_format($value, 2, '.', ''), '0'), '.');
    }
}
