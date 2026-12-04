<?php

namespace App\Services;

/**
 * Chuẩn hóa phân tích nguyên liệu, quy đổi đơn vị sang gram, tách ghi chú ăn kèm/gia vị
 * và tách thời gian nấu / ướp chờ / tổng cho các món ăn hệ thống.
 */
class DishIngredientParser
{
    /**
     * Bảng năng lượng (Kcal/100g) và tỷ lệ thải bỏ (%) theo nhóm thực phẩm, xét theo thứ tự.
     *
     * @var list<array{keywords: list<string>, calo: int, refuse: int}>
     */
    private const FOOD_GROUPS = [
        ['keywords' => ['muối', 'bột ngọt', 'aji-no-moto', 'nước lọc', 'nước sôi', 'nước đá', 'đá viên'], 'calo' => 0, 'refuse' => 0],
        ['keywords' => ['nước dừa', 'dừa tươi', 'dừa xiêm'], 'calo' => 19, 'refuse' => 0],
        ['keywords' => ['nước cốt dừa'], 'calo' => 230, 'refuse' => 0],
        ['keywords' => ['kem tươi', 'whipping cream'], 'calo' => 340, 'refuse' => 0],
        ['keywords' => ['sữa tươi', 'sữa không đường', 'sữa bò'], 'calo' => 67, 'refuse' => 0],
        ['keywords' => ['sữa đặc'], 'calo' => 321, 'refuse' => 0],
        ['keywords' => ['mayonnaise', 'aji-mayo'], 'calo' => 680, 'refuse' => 0],
        ['keywords' => ['dầu ăn', 'dầu điều', 'dầu olive', 'dầu mè', 'mỡ heo', 'bơ lạt', 'bơ thực vật'], 'calo' => 884, 'refuse' => 0],
        ['keywords' => ['đường', 'mật ong'], 'calo' => 387, 'refuse' => 0],
        ['keywords' => ['nước mắm', 'nước tương', 'xì dầu', 'giấm', 'dầu hào'], 'calo' => 45, 'refuse' => 0],
        ['keywords' => ['hạt nêm', 'aji-ngon', 'aji-quick', 'bột nêm'], 'calo' => 160, 'refuse' => 0],
        ['keywords' => ['vịt', 'ngan'], 'calo' => 200, 'refuse' => 25],
        ['keywords' => ['ức gà', 'phi lê gà'], 'calo' => 165, 'refuse' => 5],
        ['keywords' => ['gà'], 'calo' => 199, 'refuse' => 25],
        ['keywords' => ['sườn', 'ba rọi', 'ba chỉ'], 'calo' => 277, 'refuse' => 20],
        ['keywords' => ['heo', 'lợn', 'thịt nạc', 'thịt xay', 'giò sống'], 'calo' => 145, 'refuse' => 5],
        ['keywords' => ['bò'], 'calo' => 130, 'refuse' => 5],
        ['keywords' => ['cá', 'tôm', 'mực', 'nghêu', 'sò', 'cua', 'ghẹ', 'lươn'], 'calo' => 95, 'refuse' => 15],
        ['keywords' => ['lòng đỏ'], 'calo' => 166, 'refuse' => 10],
        ['keywords' => ['trứng'], 'calo' => 166, 'refuse' => 10],
        ['keywords' => ['đậu hũ', 'tàu hũ', 'đậu phụ'], 'calo' => 61, 'refuse' => 0],
        ['keywords' => ['măng'], 'calo' => 25, 'refuse' => 5],
        ['keywords' => ['nấm mèo', 'mộc nhĩ'], 'calo' => 300, 'refuse' => 2],
        ['keywords' => ['nấm'], 'calo' => 31, 'refuse' => 5],
        ['keywords' => ['bún', 'phở', 'hủ tiếu'], 'calo' => 110, 'refuse' => 0],
        ['keywords' => ['cơm', 'gạo'], 'calo' => 130, 'refuse' => 0],
        ['keywords' => ['miến', 'mì', 'bột', 'khoai', 'bắp', 'ngô'], 'calo' => 135, 'refuse' => 5],
        ['keywords' => ['hành tây'], 'calo' => 40, 'refuse' => 10],
        ['keywords' => ['tỏi'], 'calo' => 149, 'refuse' => 15],
        ['keywords' => ['cà chua'], 'calo' => 20, 'refuse' => 5],
        ['keywords' => ['rau', 'cải', 'dưa', 'ớt', 'hành', 'sả', 'gừng', 'ngò', 'húng'], 'calo' => 35, 'refuse' => 8],
    ];

    private const DEFAULT_CALO = 80;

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
     * @return array{ingredients: list<array<string, mixed>>, side_notes: list<array{label: string, content: string}>, total_calo: float}
     */
    public function inferIngredients(array $parsedInstructions): array
    {
        $rawList = $parsedInstructions['ingredients_gram'] ?? $parsedInstructions['ingredients'] ?? [];
        if (! is_array($rawList)) {
            return ['ingredients' => [], 'side_notes' => [], 'total_calo' => 0.0];
        }

        $ingredients = [];
        $sideNotes = [];
        $position = 1;

        foreach (array_values($rawList) as $line) {
            if (! is_string($line) || trim($line) === '') {
                continue;
            }
            $note = $this->extractSideNote($line);
            if ($note !== null) {
                $sideNotes[] = $note;

                continue;
            }
            $ingredients[] = $this->parseLine($line, $position++);
        }

        return [
            'ingredients' => $ingredients,
            'side_notes' => $sideNotes,
            'total_calo' => $this->calculator->totalCalories($ingredients),
        ];
    }

    /**
     * Tách thời gian chuẩn bị, ướp/chờ, nấu chủ động và tổng thời gian (phút).
     *
     * @param  array<string, mixed>  $parsedInstructions
     * @return array{prep_time_minutes: ?int, wait_time_minutes: ?int, cook_time_minutes: ?int, total_time_minutes: ?int, cook_time_display: ?string}
     */
    public function computeTimeBreakdown(array $parsedInstructions): array
    {
        $parsedCookMin = $this->parseMinuteString($parsedInstructions['cook_time'] ?? null);
        $parsedPrepMin = $this->parseMinuteString($parsedInstructions['prep_time'] ?? null);

        $waitMin = 0;
        $passivePattern = '/(?<![\p{L}\p{N}])(ướp|thấm|ngâm|tủ lạnh|ngăn mát|ngăn đông|qua đêm|để nguội|ủ|lên men)(?![\p{L}\p{N}])/iu';
        $activePattern = '/(?<![\p{L}\p{N}])(nướng|hấp|kho|hầm|chiên|rán|xào|luộc|nấu|om|rim|quay|đun|lò|nồi|chảo|bếp)(?![\p{L}\p{N}])/iu';

        $extractWait = function (string $text) use (&$waitMin, $passivePattern): void {
            foreach (preg_split('/[.!?;\n]+/u', $text) ?: [] as $sentence) {
                $trimmed = trim($sentence);
                if ($trimmed === '' || preg_match($passivePattern, $trimmed) !== 1) {
                    continue;
                }
                if (preg_match_all('/(\d+(?:[.,]\d+)?)\s*(?:(?:[-–~]|đến|tới)\s*(\d+(?:[.,]\d+)?)\s*)?(phút|giờ|tiếng|h)(?![\p{L}\p{N}])/iu', $trimmed, $matches, PREG_SET_ORDER)) {
                    foreach ($matches as $m) {
                        $val = (float) str_replace(',', '.', $m[2] !== '' ? $m[2] : $m[1]);
                        $unit = mb_strtolower($m[3]);
                        $mins = in_array($unit, ['giờ', 'tiếng', 'h'], true) ? (int) round($val * 60) : (int) round($val);
                        if ($mins > 0 && $mins <= 720 && $mins > $waitMin) {
                            $waitMin = $mins;
                        }
                    }
                }
            }
        };

        $prepText = (string) ($parsedInstructions['preparation'] ?? $parsedInstructions['so_che'] ?? '');
        if ($prepText !== '') {
            $extractWait($prepText);
        }

        $maxStepMin = 0;
        $rawSteps = $parsedInstructions['steps'] ?? $parsedInstructions['thuc_hien'] ?? [];
        $stepLines = [];
        if (is_array($rawSteps)) {
            foreach ($rawSteps as $st) {
                if (is_string($st)) {
                    $stepLines[] = $st;
                } elseif (is_array($st)) {
                    $stepLines[] = (string) ($st['content'] ?? $st['text'] ?? '');
                }
            }
        } elseif (is_string($rawSteps)) {
            $stepLines[] = $rawSteps;
        }

        foreach ($stepLines as $stepText) {
            foreach (preg_split('/[.!?;\n]+/u', $stepText) ?: [] as $sentence) {
                $trimmed = trim($sentence);
                if ($trimmed === '') {
                    continue;
                }
                if (preg_match($passivePattern, $trimmed) === 1 && preg_match($activePattern, $trimmed) !== 1) {
                    $extractWait($trimmed);

                    continue;
                }
                if (preg_match_all('/(\d+)\s*(?:(?:[-–~]|đến|tới)\s*(\d+)\s*)?(phút|giờ|tiếng)(?![\p{L}\p{N}])/iu', $trimmed, $matches, PREG_SET_ORDER)) {
                    foreach ($matches as $m) {
                        $val = (int) ($m[2] !== '' ? $m[2] : $m[1]);
                        $unit = mb_strtolower($m[3]);
                        $mins = in_array($unit, ['giờ', 'tiếng'], true) ? $val * 60 : $val;
                        if ($mins > 0 && $mins <= 240 && $mins > $maxStepMin) {
                            $maxStepMin = $mins;
                        }
                    }
                }
            }
        }

        $effectiveCook = max($parsedCookMin, $maxStepMin);
        if ($effectiveCook <= 0 && $parsedPrepMin > 0) {
            $effectiveCook = $parsedPrepMin;
        }

        $cookTimeMinutes = $effectiveCook > 0 ? $effectiveCook : null;
        $prepTimeMinutes = $parsedPrepMin > 0 ? $parsedPrepMin : null;
        $waitTimeMinutes = $waitMin > 0 ? $waitMin : null;

        $totalTimeMinutes = null;
        if ($cookTimeMinutes !== null || $waitTimeMinutes !== null) {
            $activeBase = ($prepTimeMinutes && $cookTimeMinutes && $prepTimeMinutes !== $cookTimeMinutes)
                ? $prepTimeMinutes + $cookTimeMinutes
                : ($cookTimeMinutes ?? $prepTimeMinutes ?? 0);
            $totalTimeMinutes = $activeBase + ($waitTimeMinutes ?? 0);
        }

        return [
            'prep_time_minutes' => $prepTimeMinutes,
            'wait_time_minutes' => $waitTimeMinutes,
            'cook_time_minutes' => $cookTimeMinutes,
            'total_time_minutes' => $totalTimeMinutes,
            'cook_time_display' => $cookTimeMinutes !== null ? $cookTimeMinutes.' phút' : null,
        ];
    }

    /**
     * @return ?array{label: string, content: string}
     */
    private function extractSideNote(string $rawLine): ?array
    {
        $cleaned = trim((string) preg_replace('/[\t\r\n]+/u', ' ', $rawLine));
        $cleaned = trim((string) preg_replace('/\s+/u', ' ', $cleaned));
        if ($cleaned === '') {
            return null;
        }

        $headerLabels = [
            'ăn kèm', 'rau ăn kèm', 'món ăn kèm', 'dùng kèm',
            'trang trí', 'nguyên liệu',
            'gia vị', 'gia vị thông thường', 'gia vị nêm', 'gia vị ướp',
        ];

        if (preg_match('/^([^:]+):\s*(.*)$/u', $cleaned, $m)) {
            $rawLabel = trim($m[1]);
            $lowerLabel = mb_strtolower($rawLabel);
            if (in_array($lowerLabel, $headerLabels, true)) {
                $content = trim($m[2]);

                return [
                    'label' => mb_strtoupper(mb_substr($lowerLabel, 0, 1)).mb_substr($lowerLabel, 1),
                    'content' => $content !== '' ? $content : $rawLabel,
                ];
            }
        }

        if (in_array(mb_strtolower($cleaned), $headerLabels, true)) {
            return ['label' => $cleaned, 'content' => $cleaned];
        }

        return null;
    }

    /**
     * @return array<string, mixed>
     */
    private function parseLine(string $line, int $position): array
    {
        $cleaned = trim((string) preg_replace('/[\t\r\n]+/u', ' ', $line));
        $cleaned = trim((string) preg_replace('/\s+/u', ' ', $cleaned));

        [$name, $rest] = $this->splitNameAndRest($cleaned);
        [$weight, $quantityDisplay, $isMissingWeight] = $this->parseQuantity($name, $rest !== '' ? $rest : $cleaned);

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
            'is_missing_weight' => $isMissingWeight,
        ];
    }

    /**
     * @return array{0: string, 1: string}
     */
    private function splitNameAndRest(string $cleaned): array
    {
        if (preg_match('/^(.+?)(?:\t+|:\s*|\s+[–—-]\s+)(.+)$/u', $cleaned, $m)) {
            return [trim($m[1]), trim($m[2])];
        }

        if (preg_match('/^(.+?)\s+(\d+(?:[.,]\d+|\/\d+)?(?:\s*[-–~]\s*\d+(?:[.,]\d+|\/\d+)?)?\s*(?:kg|gr|gram|g|lạng|lít|ml|l|con|quả|trái|củ|chén|bát|tô|muỗng(?:\s*(?:canh|cà\s*phê|cafe))?|M|m|cây|nhánh|cọng|tép|lát|miếng|bó|mớ|gói|hộp|lon|bịch|vắt|ổ|bìa|khoanh|khúc|tai|lá|ngọn|viên)(?![\p{L}\p{N}]).*)$/iu', $cleaned, $m)) {
            return [trim($m[1]), trim($m[2])];
        }

        return [$cleaned, ''];
    }

    /**
     * @return array{0: ?float, 1: string, 2: bool}
     */
    private function parseQuantity(string $name, string $text): array
    {
        $nameLower = mb_strtolower($name);

        if (preg_match('/(\d+(?:[.,]\d+|\/\d+)?)(?:\s*[-–~]\s*(\d+(?:[.,]\d+|\/\d+)?))?\s*(kg|lạng|gr|gram|g|lít|ml|l)(?![\p{L}\p{N}])/iu', $text, $m)) {
            $v1 = $this->parseNumberToken($m[1]);
            $v2 = $m[2] !== '' ? $this->parseNumberToken($m[2]) : null;
            $avg = $v2 !== null ? ($v1 + $v2) / 2.0 : $v1;
            $unit = mb_strtolower($m[3]);
            $grams = match ($unit) {
                'kg', 'lít', 'l' => $avg * 1000.0,
                'lạng' => $avg * 100.0,
                default => $avg,
            };
            $displayUnit = in_array($unit, ['gr', 'gram'], true) ? 'g' : $unit;
            $qty = $m[2] !== '' ? $m[1].'-'.$m[2] : $m[1];

            return [(float) max(1, round($grams)), $qty.$displayUnit, false];
        }

        if (preg_match('/(\d+(?:[.,]\d+|\/\d+)?)(?:\s*[-–~]\s*(\d+(?:[.,]\d+|\/\d+)?))?\s*(muỗng\s*canh|muỗng\s*cà\s*phê|muỗng\s*cafe|muỗng|M|m)(?![\p{L}\p{N}])/u', $text, $m)) {
            $v1 = $this->parseNumberToken($m[1]);
            $v2 = $m[2] !== '' ? $this->parseNumberToken($m[2]) : null;
            $avg = $v2 !== null ? ($v1 + $v2) / 2.0 : $v1;
            $rawUnit = $m[3];
            $perSpoon = 12.0;
            if ($rawUnit === 'M' || preg_match('/muỗng\s*canh/iu', $rawUnit) === 1) {
                $perSpoon = 15.0;
            } elseif ($rawUnit === 'm' || preg_match('/muỗng\s*(?:cà\s*phê|cafe)/iu', $rawUnit) === 1) {
                $perSpoon = 5.0;
            }
            $qty = $m[2] !== '' ? $m[1].'-'.$m[2] : $m[1];
            $unitLabel = in_array($rawUnit, ['M', 'm'], true) ? $rawUnit : ' '.$rawUnit;

            return [(float) max(1, round($avg * $perSpoon)), $qty.$unitLabel, false];
        }

        if (preg_match('/(\d+(?:[.,]\d+|\/\d+)?)(?:\s*[-–~]\s*(\d+(?:[.,]\d+|\/\d+)?))?\s*(con|quả|trái|củ|chén|bát|tô|cây|nhánh|cọng|tép|lát|miếng|bó|mớ|gói|hộp|lon|bịch|vắt|ổ|bìa|khúc|khoanh|tai|lá|ngọn|viên)(?![\p{L}\p{N}])/iu', $text, $m)) {
            $v1 = $this->parseNumberToken($m[1]);
            $v2 = $m[2] !== '' ? $this->parseNumberToken($m[2]) : null;
            $avg = $v2 !== null ? ($v1 + $v2) / 2.0 : $v1;
            $unit = mb_strtolower($m[3]);
            $pieceWeight = $this->estimatePieceWeight($nameLower, $unit);
            $qty = $m[2] !== '' ? $m[1].'-'.$m[2] : $m[1];

            return [(float) max(1, round($avg * $pieceWeight)), $qty.' '.$unit, false];
        }

        return [null, 'Vừa đủ', true];
    }

    private function estimatePieceWeight(string $nameLower, string $unit): float
    {
        if ($unit === 'con') {
            if (str_contains($nameLower, 'vịt') || str_contains($nameLower, 'ngan')) {
                return 1600.0;
            }
            if (str_contains($nameLower, 'gà')) {
                return str_contains($nameLower, 'ác') ? 450.0 : 1200.0;
            }
            if (str_contains($nameLower, 'cá')) {
                return 500.0;
            }
            if (str_contains($nameLower, 'tôm')) {
                return 25.0;
            }
            if (str_contains($nameLower, 'mực')) {
                return 200.0;
            }

            return 300.0;
        }

        if ($unit === 'trái' || $unit === 'quả') {
            if (str_contains($nameLower, 'dừa')) {
                return 300.0;
            }
            if (str_contains($nameLower, 'trứng cút')) {
                return 10.0;
            }
            if (str_contains($nameLower, 'lòng đỏ') || str_contains($nameLower, 'lòng trắng')) {
                return 20.0;
            }
            if (str_contains($nameLower, 'trứng')) {
                return 55.0;
            }
            if (str_contains($nameLower, 'ớt')) {
                return 5.0;
            }
            if (str_contains($nameLower, 'chanh')) {
                return 35.0;
            }
            if (str_contains($nameLower, 'dứa') || str_contains($nameLower, 'thơm')) {
                return 500.0;
            }

            return 100.0;
        }

        if ($unit === 'củ') {
            if (str_contains($nameLower, 'tỏi')) {
                return 25.0;
            }
            if (str_contains($nameLower, 'hành tím') || str_contains($nameLower, 'hành khô')) {
                return 15.0;
            }
            if (str_contains($nameLower, 'gừng') || str_contains($nameLower, 'nghệ')) {
                return 30.0;
            }

            return 120.0;
        }

        if ($unit === 'chén' || $unit === 'bát') {
            if (str_contains($nameLower, 'nước') || str_contains($nameLower, 'sữa') || str_contains($nameLower, 'kem') || str_contains($nameLower, 'cơm')) {
                return 180.0;
            }

            return 120.0;
        }

        return match ($unit) {
            'tô' => 350.0,
            'cây' => str_contains($nameLower, 'sả') ? 20.0 : 25.0,
            'tép', 'nhánh', 'cọng', 'lá', 'ngọn' => 5.0,
            'bó', 'mớ' => 200.0,
            'lát', 'miếng', 'bìa', 'khúc', 'khoanh' => str_contains($nameLower, 'đậu hũ') ? 100.0 : 40.0,
            'gói', 'hộp', 'lon', 'bịch', 'vắt', 'ổ' => 100.0,
            default => 30.0,
        };
    }

    private function parseNumberToken(string $raw): float
    {
        $s = str_replace(',', '.', trim($raw));
        if (str_contains($s, '/')) {
            [$num, $den] = array_pad(explode('/', $s, 2), 2, '1');
            $d = (float) $den;

            return $d > 0 ? (float) $num / $d : 1.0;
        }

        return (float) $s;
    }

    private function parseMinuteString(mixed $raw): int
    {
        if ($raw === null || $raw === '') {
            return 0;
        }
        $s = mb_strtolower(trim((string) $raw));
        if (preg_match('/(\d+(?:[.,]\d+)?)\s*(?:giờ|tiếng|h)(?![\p{L}\p{N}])/iu', $s, $m)) {
            $hrs = (float) str_replace(',', '.', $m[1]);
            $extra = preg_match('/(\d+)\s*(?:phút|p)(?![\p{L}\p{N}])/iu', $s, $em) ? (int) $em[1] : 0;

            return (int) round($hrs * 60 + $extra);
        }
        if (preg_match('/(\d+)\s*(?:[-–~]|đến|tới)\s*(\d+)/iu', $s, $m)) {
            return (int) $m[2];
        }
        if (preg_match('/(\d+)/', $s, $m)) {
            return (int) $m[1];
        }

        return 0;
    }

    /**
     * @return array{0: int, 1: int}
     */
    private function classify(string $lowerName): array
    {
        foreach (self::FOOD_GROUPS as $group) {
            foreach ($group['keywords'] as $keyword) {
                if (str_contains($lowerName, $keyword)) {
                    if ($keyword === 'gà' && (str_contains($lowerName, 'trứng') || str_contains($lowerName, 'nấm'))) {
                        continue;
                    }

                    return [$group['calo'], $group['refuse']];
                }
            }
        }

        return [self::DEFAULT_CALO, self::DEFAULT_REFUSE];
    }
}
