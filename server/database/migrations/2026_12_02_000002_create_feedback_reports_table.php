<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Schema\ColumnDefinition;
use Illuminate\Support\Facades\Schema;

/**
 * Góp ý / báo lỗi hệ thống do người dùng gửi (form "Báo lỗi" ở chân trang).
 * Thay thế bảng REPORTS của mô hình dữ liệu cũ (không còn tồn tại).
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('feedback_reports')) {
            Schema::create('feedback_reports', function (Blueprint $table) {
                $table->increments('id');
                $this->userIdColumn($table, 'author_id');
                $table->string('type', 20)->default('ERROR')->comment('COMMENT, ERROR');
                $table->string('status', 20)->default('PENDING')->comment('PENDING, RESOLVED');
                $table->string('title', 255)->nullable();
                $table->text('content');
                $this->userIdColumn($table, 'resolved_by')->nullable();
                $table->timestamp('resolved_at')->nullable();
                $table->timestamps();

                $table->index(['status', 'created_at']);
                $table->foreign('author_id')->references('id')->on('users')->onDelete('cascade');
                $table->foreign('resolved_by')->references('id')->on('users')->onDelete('set null');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('feedback_reports');
    }

    /**
     * Kiểu cột khóa ngoại phải khớp tuyệt đối với `users.id`: CSDL production dùng INT có dấu,
     * migration trong repo dùng INT UNSIGNED.
     */
    private function userIdColumn(Blueprint $table, string $name): ColumnDefinition
    {
        $type = collect(Schema::getColumns('users'))->firstWhere('name', 'id')['type'] ?? '';

        return str_contains(strtolower($type), 'unsigned')
            ? $table->unsignedInteger($name)
            : $table->integer($name);
    }
};
