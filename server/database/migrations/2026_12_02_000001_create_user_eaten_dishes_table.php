<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Nhật ký ăn uống của người dùng (trang "Nhật ký").
 * Bảng đã tồn tại trên CSDL production nhưng chưa có migration trong repo.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('user_eaten_dishes')) {
            Schema::create('user_eaten_dishes', function (Blueprint $table) {
                $table->increments('id');
                $table->unsignedInteger('user_id');
                $table->unsignedInteger('dish_id');
                $table->dateTime('eaten_at')->useCurrent();
                $table->string('meal_session', 20)->nullable()->default('LUNCH')->comment('BREAKFAST, LUNCH, DINNER, SNACK');
                $table->string('note', 500)->nullable();

                $table->index(['user_id', 'eaten_at'], 'idx_user_eaten');
                $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
                $table->foreign('dish_id')->references('id')->on('system_dishes')->onDelete('cascade');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('user_eaten_dishes');
    }
};
