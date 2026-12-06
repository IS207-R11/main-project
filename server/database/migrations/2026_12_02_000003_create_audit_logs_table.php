<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Schema\ColumnDefinition;
use Illuminate\Support\Facades\Schema;

/**
 * Nhật ký kiểm toán: ghi lại các thao tác nhạy cảm (duyệt/từ chối bài, xử lý báo cáo,
 * khóa tài khoản, đổi quyền, xóa món hệ thống...).
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('audit_logs')) {
            // [Thuyết trình slide 7] Bảng audit_logs: chỉ thêm, không sửa; actor_id NULL khi hệ thống tự làm
            Schema::create('audit_logs', function (Blueprint $table) {
                $table->increments('id');
                $this->userIdColumn($table, 'actor_id')->nullable();
                $table->string('action', 60);
                $table->string('target_type', 40);
                $table->unsignedInteger('target_id')->nullable();
                $table->json('meta')->nullable();
                $table->string('ip_address', 45)->nullable();
                $table->timestamp('created_at')->useCurrent();

                $table->index(['target_type', 'target_id']);
                $table->index('created_at');
                $table->foreign('actor_id')->references('id')->on('users')->onDelete('set null');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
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
