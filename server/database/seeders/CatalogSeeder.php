<?php

namespace Database\Seeders;

use App\Services\AllergyMatcher;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Nạp danh mục món ăn hệ thống từ database/seeders/data/catalog.json.gz
 * (tạo bằng `php artisan angi:export-catalog`). Bỏ qua nếu bảng đã có dữ liệu.
 */
class CatalogSeeder extends Seeder
{
    private const CHUNK = 200;

    public function run(): void
    {
        $path = database_path('seeders/data/catalog.json.gz');

        if (! is_file($path)) {
            $this->command?->warn("Không tìm thấy {$path}; bỏ qua seed danh mục món ăn.");

            return;
        }

        if (DB::table('system_dishes')->exists()) {
            $this->command?->info('Bảng system_dishes đã có dữ liệu; bỏ qua seed danh mục.');

            return;
        }

        $catalog = json_decode((string) gzdecode((string) file_get_contents($path)), true, flags: JSON_THROW_ON_ERROR);
        $now = now();

        DB::transaction(function () use ($catalog, $now): void {
            $this->insertChunked('nutrition_ingredients', $catalog['nutrition_ingredients'], fn (array $row) => $row + ['created_at' => $now]);
            AllergyMatcher::seedExtraIngredients();
            $this->insertChunked('system_dishes', $catalog['system_dishes'], fn (array $row) => $row + [
                'favourite_count' => 0,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
            $this->insertChunked('system_dish_ingredients', $catalog['system_dish_ingredients'], fn (array $row) => $row);
        });

        $this->command?->info(sprintf(
            'Đã nạp %d nguyên liệu và %d món ăn.',
            count($catalog['nutrition_ingredients']),
            count($catalog['system_dishes']),
        ));
    }

    /**
     * @param  list<array<string, mixed>>  $rows
     * @param  callable(array<string, mixed>): array<string, mixed>  $map
     */
    private function insertChunked(string $table, array $rows, callable $map): void
    {
        foreach (array_chunk($rows, self::CHUNK) as $chunk) {
            DB::table($table)->insert(array_map($map, $chunk));
        }
    }
}
