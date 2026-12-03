<?php

namespace App\Http\Controllers\Api;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\FuzzySearchService;
use App\Services\JwtService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use OpenApi\Attributes as OA;

/**
 * Quản lý tài khoản. Quyền truy cập theo route: `owner:...` / `role:...` (xem routes/api.php).
 */
class UserController extends Controller
{
    private const SEARCH_COLUMNS = ['display_name', 'email'];

    public function __construct(
        private FuzzySearchService $fuzzySearch,
        private AuditLogger $audit,
        private JwtService $jwtService,
    ) {}

    #[OA\Get(
        path: '/users',
        summary: 'Danh sách người dùng có tìm kiếm, lọc, phân trang (ADMIN, MODERATOR)',
        security: [['bearerAuth' => []]],
        tags: ['Users'],
        parameters: [
            new OA\Parameter(name: 'search', in: 'query', schema: new OA\Schema(type: 'string')),
            new OA\Parameter(name: 'role', in: 'query', schema: new OA\Schema(type: 'string', enum: ['USER', 'MODERATOR', 'ADMIN'])),
            new OA\Parameter(name: 'status', in: 'query', schema: new OA\Schema(type: 'string', enum: ['ACTIVE', 'DISABLED', 'BANNED'])),
            new OA\Parameter(name: 'page', in: 'query', schema: new OA\Schema(type: 'integer')),
            new OA\Parameter(name: 'pageSize', in: 'query', schema: new OA\Schema(type: 'integer', maximum: 100)),
        ],
        responses: [new OA\Response(response: 200, description: '{data, total_records}')]
    )]
    public function index(Request $request): JsonResponse
    {
        $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'role' => ['nullable', Rule::enum(UserRole::class)],
            'status' => ['nullable', Rule::enum(UserStatus::class)],
            'page' => ['nullable', 'integer', 'min:1'],
            'pageSize' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $page = (int) $request->query('page', 1);
        $pageSize = (int) $request->query('pageSize', 10);
        $search = trim((string) $request->query('search', ''));

        $query = User::query()
            ->when($request->query('role'), fn ($q, $role) => $q->where('role', $role))
            ->when($request->query('status'), fn ($q, $status) => $q->where('status', $status));

        if ($search !== '') {
            $matches = $this->fuzzySearch->sortBySimilarity(
                $this->fuzzySearch->applyQueryFilter($query, $search, self::SEARCH_COLUMNS)->get(),
                $search,
                self::SEARCH_COLUMNS,
            );

            return response()->json([
                'data' => UserResource::collection($matches->forPage($page, $pageSize)->values()),
                'total_records' => $matches->count(),
            ]);
        }

        $total = (clone $query)->count();
        $users = $query->orderBy('id')->forPage($page, $pageSize)->get();

        return response()->json(['data' => UserResource::collection($users), 'total_records' => $total]);
    }

    #[OA\Get(
        path: '/users/{id}',
        summary: 'Thông tin người dùng (chủ tài khoản, ADMIN, MODERATOR)',
        security: [['bearerAuth' => []]],
        tags: ['Users'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: '{data: User}'),
            new OA\Response(response: 403, description: 'Không có quyền'),
            new OA\Response(response: 404, description: 'Không tìm thấy'),
        ]
    )]
    public function show(int $id): JsonResponse
    {
        return (new UserResource(User::findOrFail($id)))->response();
    }

    #[OA\Put(
        path: '/users/{id}',
        summary: 'Cập nhật hồ sơ (chủ tài khoản hoặc ADMIN). Không đổi được vai trò/trạng thái ở đây.',
        security: [['bearerAuth' => []]],
        tags: ['Users'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'Đã cập nhật'),
            new OA\Response(response: 422, description: 'Dữ liệu không hợp lệ'),
        ]
    )]
    public function update(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);

        if ($request->has('username') && ! $request->has('display_name')) {
            $request->merge(['display_name' => $request->input('username')]);
        }

        $validated = $request->validate([
            'display_name' => ['sometimes', 'string', 'min:3', 'max:100', Rule::unique('users', 'display_name')->ignore($user->id)],
            'email' => ['sometimes', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'avatar_url' => ['sometimes', 'nullable', 'url:http,https', 'max:500'],
        ], [
            'display_name.unique' => 'Tên hiển thị này đã được sử dụng.',
            'display_name.min' => 'Tên hiển thị phải có ít nhất 3 ký tự.',
            'email.email' => 'Địa chỉ email không đúng định dạng.',
            'email.unique' => 'Email này đã được sử dụng.',
            'avatar_url.url' => 'Ảnh đại diện phải là đường dẫn hợp lệ.',
        ]);

        $user->update($validated);

        return response()->json(['message' => 'Cập nhật hồ sơ thành công.', 'data' => new UserResource($user)]);
    }

    #[OA\Put(
        path: '/users/{id}/change-role',
        summary: 'Đổi vai trò (ADMIN, không áp dụng cho chính mình)',
        security: [['bearerAuth' => []]],
        tags: ['Users'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'integer'))],
        responses: [new OA\Response(response: 200, description: 'Đã đổi vai trò'), new OA\Response(response: 422, description: 'Không hợp lệ')]
    )]
    public function changeRole(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);
        $validated = $request->validate(['role' => ['required', Rule::enum(UserRole::class)]], [], ['role' => 'vai trò']);

        if ($user->id === $request->user()->id) {
            return response()->json(['status' => 'error', 'message' => 'Bạn không thể tự đổi vai trò của chính mình.'], 422);
        }

        $previous = $user->role->value;
        $user->update(['role' => $validated['role']]);
        $this->audit->log($request->user(), 'USER_ROLE_CHANGED', 'USER', $user->id, ['from' => $previous, 'to' => $validated['role']]);

        return response()->json(['message' => 'Đã cập nhật vai trò.', 'data' => new UserResource($user)]);
    }

    #[OA\Put(
        path: '/users/{id}/change-status',
        summary: 'Khóa/mở tài khoản (ADMIN; MODERATOR chỉ với tài khoản USER)',
        security: [['bearerAuth' => []]],
        tags: ['Users'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'integer'))],
        responses: [new OA\Response(response: 200, description: 'Đã đổi trạng thái'), new OA\Response(response: 403, description: 'Không đủ quyền')]
    )]
    public function changeStatus(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);
        /** @var User $actor */
        $actor = $request->user();
        $validated = $request->validate(['status' => ['required', Rule::enum(UserStatus::class)]], [], ['status' => 'trạng thái']);

        if ($user->id === $actor->id) {
            return response()->json(['status' => 'error', 'message' => 'Bạn không thể tự đổi trạng thái tài khoản của mình.'], 422);
        }
        if (! $actor->isAdmin() && $user->isStaff()) {
            return response()->json(['status' => 'error', 'message' => 'Kiểm duyệt viên không thể thay đổi tài khoản quản trị.'], 403);
        }

        $previous = $user->status->value;
        $user->update(['status' => $validated['status']]);
        if ($validated['status'] !== UserStatus::ACTIVE->value) {
            $this->jwtService->revokeAllRefreshTokens($user);
        }
        $this->audit->log($actor, 'USER_STATUS_CHANGED', 'USER', $user->id, ['from' => $previous, 'to' => $validated['status']]);

        return response()->json(['message' => 'Đã cập nhật trạng thái tài khoản.', 'data' => new UserResource($user)]);
    }

    #[OA\Delete(
        path: '/users/{id}',
        summary: 'Xóa tài khoản (chủ tài khoản hoặc ADMIN)',
        security: [['bearerAuth' => []]],
        tags: ['Users'],
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, schema: new OA\Schema(type: 'integer'))],
        responses: [new OA\Response(response: 200, description: 'Đã xóa')]
    )]
    public function destroy(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);
        /** @var User $actor */
        $actor = $request->user();

        if ($user->isAdmin() && User::where('role', UserRole::ADMIN->value)->count() <= 1) {
            return response()->json(['status' => 'error', 'message' => 'Không thể xóa quản trị viên cuối cùng.'], 422);
        }

        // Ghi log trước khi xóa: khi tự xóa tài khoản, actor_id phải còn tồn tại lúc ghi (FK sẽ tự set null sau).
        $this->audit->log($actor, 'USER_DELETED', 'USER', $id, ['email' => $user->email]);
        $this->jwtService->revokeAllRefreshTokens($user);
        $user->delete();

        return response()->json(['message' => 'Đã xóa tài khoản.']);
    }
}
