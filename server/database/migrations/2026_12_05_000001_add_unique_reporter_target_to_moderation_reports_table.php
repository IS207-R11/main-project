<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Mỗi người chỉ được báo cáo một nội dung một lần. Kiểm tra ở tầng ứng dụng không đủ khi
 * hai request đến cùng lúc, nên ràng buộc này được đặt ở cơ sở dữ liệu.
 */
return new class extends Migration
{
    private const INDEX = 'moderation_reports_reporter_target_unique';

    public function up(): void
    {
        if (! Schema::hasTable('moderation_reports') || Schema::hasIndex('moderation_reports', self::INDEX)) {
            return;
        }

        // Dọn báo cáo trùng có sẵn (giữ bản ghi sớm nhất của mỗi nhóm) để tạo được chỉ mục unique.
        $duplicateGroups = DB::table('moderation_reports')
            ->select('reporter_id', 'target_type', 'target_id', DB::raw('MIN(id) as keep_id'))
            ->groupBy('reporter_id', 'target_type', 'target_id')
            ->havingRaw('COUNT(*) > 1')
            ->get();

        foreach ($duplicateGroups as $group) {
            DB::table('moderation_reports')
                ->where('reporter_id', $group->reporter_id)
                ->where('target_type', $group->target_type)
                ->where('target_id', $group->target_id)
                ->where('id', '!=', $group->keep_id)
                ->delete();
        }

        Schema::table('moderation_reports', function (Blueprint $table) {
            // [Thuyết trình slide 7, 14] Ràng buộc unique: một người chỉ báo cáo một nội dung một lần, chặn ở CSDL
            $table->unique(['reporter_id', 'target_type', 'target_id'], self::INDEX);
        });
    }

    public function down(): void
    {
        if (Schema::hasTable('moderation_reports') && Schema::hasIndex('moderation_reports', self::INDEX)) {
            Schema::table('moderation_reports', function (Blueprint $table) {
                $table->dropUnique(self::INDEX);
            });
        }
    }
};
