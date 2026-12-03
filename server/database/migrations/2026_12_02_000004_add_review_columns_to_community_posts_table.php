<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Schema\ColumnDefinition;
use Illuminate\Support\Facades\Schema;

/**
 * Bổ sung thông tin kiểm duyệt cho bài viết cộng đồng (luồng nghiệp vụ chính):
 * ai duyệt, lúc nào, lý do từ chối; và index phục vụ lọc theo trạng thái.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('community_posts', function (Blueprint $table) {
            if (! Schema::hasColumn('community_posts', 'reviewed_by')) {
                $this->userIdColumn($table, 'reviewed_by')->nullable()->after('status');
                $table->foreign('reviewed_by')->references('id')->on('users')->onDelete('set null');
            }
            if (! Schema::hasColumn('community_posts', 'reviewed_at')) {
                $table->timestamp('reviewed_at')->nullable()->after('reviewed_by');
            }
            if (! Schema::hasColumn('community_posts', 'reject_reason')) {
                $table->string('reject_reason', 500)->nullable()->after('reviewed_at');
            }
        });

        if (! $this->hasIndex('community_posts', 'community_posts_status_created_at_index')) {
            Schema::table('community_posts', function (Blueprint $table) {
                $table->index(['status', 'created_at']);
            });
        }

        if (! $this->hasIndex('moderation_reports', 'moderation_reports_target_type_target_id_index')) {
            Schema::table('moderation_reports', function (Blueprint $table) {
                $table->index(['target_type', 'target_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::table('moderation_reports', function (Blueprint $table) {
            $table->dropIndex(['target_type', 'target_id']);
        });
        Schema::table('community_posts', function (Blueprint $table) {
            $table->dropIndex(['status', 'created_at']);
            $table->dropForeign(['reviewed_by']);
            $table->dropColumn(['reviewed_by', 'reviewed_at', 'reject_reason']);
        });
    }

    private function hasIndex(string $table, string $index): bool
    {
        return collect(Schema::getIndexes($table))->contains(fn ($i) => $i['name'] === $index);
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
