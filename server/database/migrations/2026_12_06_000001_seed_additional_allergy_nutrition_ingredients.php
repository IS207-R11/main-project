<?php

use App\Services\AllergyMatcher;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (app()->runningUnitTests() || ! Schema::hasTable('nutrition_ingredients')) {
            return;
        }

        // Chỉ chèn bổ sung khi bảng đã có dữ liệu gốc (tránh đụng ID 1..32 trước khi CatalogSeeder chạy ở local)
        if (! DB::table('nutrition_ingredients')->exists()) {
            return;
        }

        AllergyMatcher::seedExtraIngredients();
    }

    public function down(): void
    {
        if (app()->runningUnitTests() || ! Schema::hasTable('nutrition_ingredients')) {
            return;
        }

        $names = array_column(AllergyMatcher::EXTRA_INGREDIENTS, 'name');
        DB::table('nutrition_ingredients')->whereIn('name', $names)->delete();
    }
};
