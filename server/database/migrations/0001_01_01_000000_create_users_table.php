<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Bảng hỗ trợ của Laravel (reset mật khẩu, session).
 *
 * Bảng `users` của ứng dụng được tạo ở migration 2026_10_19_000002 (email, password_hash,
 * display_name, role, status). Migration mặc định của Laravel trước đây tạo `users` với cột
 * `name/password` khiến migration sau bị bỏ qua, nên phần đó đã được gỡ khỏi file này.
 * Mọi bảng đều có guard `hasTable` để có thể chạy `php artisan migrate` trên CSDL đã tồn tại.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('password_reset_tokens')) {
            Schema::create('password_reset_tokens', function (Blueprint $table) {
                $table->string('email')->primary();
                $table->string('token');
                $table->timestamp('created_at')->nullable();
            });
        }

        if (! Schema::hasTable('sessions')) {
            Schema::create('sessions', function (Blueprint $table) {
                $table->string('id')->primary();
                $table->foreignId('user_id')->nullable()->index();
                $table->string('ip_address', 45)->nullable();
                $table->text('user_agent')->nullable();
                $table->longText('payload');
                $table->integer('last_activity')->index();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('sessions');
    }
};
