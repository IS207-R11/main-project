<?php

namespace App\Http\Controllers\Api;

use App\Enums\ModerationReportStatus;
use App\Enums\PostStatus;
use App\Enums\ReportStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\AuditLogResource;
use App\Models\AuditLog;
use App\Models\CommunityPost;
use App\Models\FeedbackReport;
use App\Models\ModerationReport;
use App\Models\SystemDish;
use App\Models\User;
use App\Models\UserEatenDish;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use OpenApi\Attributes as OA;

/**
 * Bảng điều khiển cho ADMIN/MODERATOR: tình hình kiểm duyệt, nội dung và người dùng.
 */
class AdminStatsController extends Controller
{
    #[OA\Get(
        path: '/admin/stats',
        summary: 'Số liệu tổng quan và chuỗi thời gian cho dashboard (ADMIN, MODERATOR)',
        security: [['bearerAuth' => []]],
        tags: ['Admin'],
        parameters: [new OA\Parameter(name: 'days', in: 'query', schema: new OA\Schema(type: 'integer', minimum: 7, maximum: 90))],
        responses: [
            new OA\Response(response: 200, description: '{status, data}'),
            new OA\Response(response: 403, description: 'Không đủ quyền'),
        ]
    )]
    // [Thuyết trình slide 3] Dashboard thống kê theo ngày cho staff
    public function index(Request $request): JsonResponse
    {
        $request->validate(['days' => ['nullable', 'integer', 'min:7', 'max:90']], [], ['days' => 'số ngày']);
        $days = (int) $request->query('days', 14);
        $since = CarbonImmutable::now()->startOfDay()->subDays($days - 1);

        $postsByStatus = CommunityPost::query()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        $reviews = AuditLog::query()
            ->whereIn('action', ['POST_APPROVED', 'POST_REJECTED'])
            ->where('created_at', '>=', $since)
            ->get(['action', 'created_at']);

        return response()->json([
            'status' => 'success',
            'data' => [
                'totals' => [
                    'users' => User::count(),
                    'new_users' => User::where('created_at', '>=', $since)->count(),
                    'banned_users' => User::where('status', 'BANNED')->count(),
                    'system_dishes' => SystemDish::count(),
                    'eaten_logs' => UserEatenDish::where('eaten_at', '>=', $since)->count(),
                    'pending_posts' => (int) ($postsByStatus[PostStatus::PENDING->value] ?? 0),
                    'pending_reports' => ModerationReport::where('status', ModerationReportStatus::PENDING->value)->count(),
                    'pending_feedback' => FeedbackReport::where('status', ReportStatus::PENDING->value)->count(),
                ],
                'posts_by_status' => collect(PostStatus::cases())->map(fn (PostStatus $status) => [
                    'status' => $status->value,
                    'total' => (int) ($postsByStatus[$status->value] ?? 0),
                ]),
                'reports_by_reason' => ModerationReport::query()
                    ->selectRaw('reason, COUNT(*) as total')
                    ->groupBy('reason')
                    ->orderByDesc('total')
                    ->limit(6)
                    ->get()
                    ->map(fn ($row) => ['reason' => $row->reason, 'total' => (int) $row->total]),
                'daily' => $this->dailySeries($since, $days, [
                    'posts_submitted' => CommunityPost::where('created_at', '>=', $since)->pluck('created_at'),
                    'reports' => ModerationReport::where('created_at', '>=', $since)->pluck('created_at'),
                    'approved' => $reviews->where('action', 'POST_APPROVED')->pluck('created_at'),
                    'rejected' => $reviews->where('action', 'POST_REJECTED')->pluck('created_at'),
                    'new_users' => User::where('created_at', '>=', $since)->pluck('created_at'),
                ]),
                'top_dishes' => SystemDish::query()
                    ->orderByDesc('favourite_count')
                    ->limit(5)
                    ->get(['id', 'title', 'slug', 'favourite_count'])
                    ->map(fn (SystemDish $dish) => [
                        'id' => $dish->id,
                        'title' => $dish->title,
                        'slug' => $dish->slug,
                        'favourite_count' => (int) $dish->favourite_count,
                    ]),
                'recent_actions' => AuditLogResource::collection(
                    AuditLog::with('actor:id,display_name')->latest('created_at')->limit(10)->get()
                ),
            ],
        ]);
    }

    #[OA\Get(
        path: '/admin/audit-logs',
        summary: 'Nhật ký kiểm toán (ADMIN)',
        security: [['bearerAuth' => []]],
        tags: ['Admin'],
        responses: [new OA\Response(response: 200, description: '{data, total_records}')]
    )]
    public function auditLogs(Request $request): JsonResponse
    {
        $request->validate([
            'action' => ['nullable', 'string', 'max:60'],
            'page' => ['nullable', 'integer', 'min:1'],
            'pageSize' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = AuditLog::query()->when($request->query('action'), fn ($q, $action) => $q->where('action', $action));
        $total = (clone $query)->count();
        $logs = $query->with('actor:id,display_name')
            ->latest('created_at')
            ->orderByDesc('id')
            ->forPage((int) $request->query('page', 1), (int) $request->query('pageSize', 20))
            ->get();

        return response()->json(['data' => AuditLogResource::collection($logs), 'total_records' => $total]);
    }

    /**
     * Gom số lượng theo ngày trong PHP để không phụ thuộc hàm ngày tháng của từng hệ CSDL.
     *
     * @param  array<string, Collection<int, mixed>>  $seriesTimestamps
     * @return list<array<string, int|string>>
     */
    private function dailySeries(CarbonImmutable $since, int $days, array $seriesTimestamps): array
    {
        $countsBySeries = [];
        foreach ($seriesTimestamps as $name => $timestamps) {
            $countsBySeries[$name] = $timestamps
                ->filter()
                ->countBy(fn ($timestamp) => CarbonImmutable::parse($timestamp)->toDateString());
        }

        $rows = [];
        for ($offset = 0; $offset < $days; $offset++) {
            $date = $since->addDays($offset)->toDateString();
            $row = ['date' => $date];
            foreach ($countsBySeries as $name => $counts) {
                $row[$name] = (int) ($counts[$date] ?? 0);
            }
            $rows[] = $row;
        }

        return $rows;
    }
}
