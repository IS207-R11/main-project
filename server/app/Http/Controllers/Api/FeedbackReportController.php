<?php

namespace App\Http\Controllers\Api;

use App\Enums\ReportStatus;
use App\Enums\ReportType;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreFeedbackReportRequest;
use App\Http\Resources\FeedbackReportResource;
use App\Models\FeedbackReport;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use OpenApi\Attributes as OA;

/**
 * Góp ý / báo lỗi hệ thống từ người dùng.
 */
class FeedbackReportController extends Controller
{
    public function __construct(private AuditLogger $audit) {}

    #[OA\Get(
        path: '/feedback-reports',
        summary: 'Danh sách góp ý (ADMIN, MODERATOR)',
        security: [['bearerAuth' => []]],
        tags: ['Feedback'],
        responses: [new OA\Response(response: 200, description: '{data, total_records}')]
    )]
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'status' => ['nullable', Rule::in(['ALL', ...array_column(ReportStatus::cases(), 'value')])],
            'type' => ['nullable', Rule::enum(ReportType::class)],
            'search' => ['nullable', 'string', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'pageSize' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $status = $request->query('status', 'ALL');
        $search = trim((string) $request->query('search', ''));

        $query = FeedbackReport::query()
            ->when($status !== 'ALL', fn ($q) => $q->where('status', $status))
            ->when($request->query('type'), fn ($q, $type) => $q->where('type', $type))
            ->when($search !== '', fn ($q) => $q->where(fn ($q) => $q->where('title', 'like', "%{$search}%")->orWhere('content', 'like', "%{$search}%")));

        $total = (clone $query)->count();
        $reports = $query->with(['author:id,display_name', 'resolver:id,display_name'])
            ->latest()
            ->forPage((int) $request->query('page', 1), (int) $request->query('pageSize', 10))
            ->get();

        return response()->json([
            'data' => FeedbackReportResource::collection($reports),
            'total_records' => $total,
        ]);
    }

    #[OA\Post(
        path: '/feedback-reports',
        summary: 'Gửi góp ý / báo lỗi hệ thống',
        security: [['bearerAuth' => []]],
        tags: ['Feedback'],
        responses: [
            new OA\Response(response: 201, description: 'Đã gửi'),
            new OA\Response(response: 422, description: 'Dữ liệu không hợp lệ'),
        ]
    )]
    public function store(StoreFeedbackReportRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $report = FeedbackReport::create([
            'author_id' => $request->user()->id,
            'type' => $validated['type'] ?? ReportType::ERROR->value,
            'status' => ReportStatus::PENDING,
            'title' => $validated['title'] ?? null,
            'content' => $validated['content'],
        ]);

        return response()->json([
            'message' => 'Cảm ơn bạn đã gửi góp ý!',
            'data' => new FeedbackReportResource($report->load('author:id,display_name')),
        ], 201);
    }

    #[OA\Put(
        path: '/feedback-reports/{id}/status',
        summary: 'Đổi trạng thái góp ý (ADMIN)',
        security: [['bearerAuth' => []]],
        tags: ['Feedback'],
        responses: [new OA\Response(response: 200, description: 'Đã cập nhật')]
    )]
    public function changeStatus(Request $request, FeedbackReport $feedbackReport): JsonResponse
    {
        $validated = $request->validate(
            ['status' => ['required', Rule::enum(ReportStatus::class)]],
            [],
            ['status' => 'trạng thái'],
        );
        $isResolved = $validated['status'] === ReportStatus::RESOLVED->value;

        $feedbackReport->update([
            'status' => $validated['status'],
            'resolved_by' => $isResolved ? $request->user()->id : null,
            'resolved_at' => $isResolved ? now() : null,
        ]);

        $this->audit->log($request->user(), 'FEEDBACK_STATUS_CHANGED', 'FEEDBACK_REPORT', $feedbackReport->id, ['status' => $validated['status']]);

        return response()->json([
            'message' => 'Đã cập nhật trạng thái góp ý.',
            'data' => new FeedbackReportResource($feedbackReport->load(['author:id,display_name', 'resolver:id,display_name'])),
        ]);
    }
}
