<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Xuất danh mục món ăn hệ thống (nguyên liệu, món, định lượng) ra file seed nén.
 *
 * Lệnh chỉ ĐỌC từ CSDL hiện tại; file kết quả được CatalogSeeder dùng để dựng lại
 * dữ liệu trên một CSDL trống (máy dev, CI, môi trường chấm bài).
 */
#[Signature('angi:export-catalog {--path= : Đường dẫn file đầu ra (mặc định database/seeders/data/catalog.json.gz)}')]
#[Description('Xuất nutrition_ingredients, system_dishes, system_dish_ingredients ra file seed (chỉ đọc)')]
class ExportCatalog extends Command
{
    public function handle(): int
    {
        $path = (string) ($this->option('path') ?: database_path('seeders/data/catalog.json.gz'));

        $payload = [
            'exported_at' => now()->toIso8601String(),
            'nutrition_ingredients' => DB::table('nutrition_ingredients')
                ->orderBy('id')
                ->get(['id', 'name', 'calo_per_100g', 'refuse_rate'])
                ->all(),
            'system_dishes' => DB::table('system_dishes')
                ->orderBy('id')
                ->get(['id', 'title', 'slug', 'image_url', 'instructions', 'total_calo', 'source_url'])
                ->all(),
            'system_dish_ingredients' => DB::table('system_dish_ingredients')
                ->orderBy('dish_id')
                ->orderBy('ingredient_id')
                ->get(['dish_id', 'ingredient_id', 'quantity_display', 'weight_in_grams'])
                ->all(),
        ];

        $json = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);

        if (! is_dir(dirname($path))) {
            mkdir(dirname($path), 0755, true);
        }
        file_put_contents($path, gzencode($json, 9));

        $this->components->info(sprintf(
            'Đã xuất %d nguyên liệu, %d món, %d định lượng → %s',
            count($payload['nutrition_ingredients']),
            count($payload['system_dishes']),
            count($payload['system_dish_ingredients']),
            $path,
        ));

        return self::SUCCESS;
    }
}
