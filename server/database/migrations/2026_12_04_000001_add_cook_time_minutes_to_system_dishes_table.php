<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('system_dishes', 'cook_time_minutes')) {
            Schema::table('system_dishes', function (Blueprint $table) {
                $table->unsignedSmallInteger('cook_time_minutes')->nullable()->after('total_calo');
                $table->index('cook_time_minutes');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('system_dishes', 'cook_time_minutes')) {
            Schema::table('system_dishes', function (Blueprint $table) {
                $table->dropIndex(['cook_time_minutes']);
                $table->dropColumn('cook_time_minutes');
            });
        }
    }
};
