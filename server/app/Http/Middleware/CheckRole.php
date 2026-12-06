<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Giới hạn route theo vai trò, ví dụ `role:ADMIN,MODERATOR`. Dùng sau `jwt.auth`.
 * 401: chưa xác thực. 403: đã xác thực nhưng không đủ quyền.
 */
class CheckRole
{
    // [Thuyết trình slide 11, 15] Phân quyền theo vai trò: không đủ quyền → 403
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['status' => 'error', 'message' => 'Bạn cần đăng nhập để thực hiện thao tác này.'], 401);
        }

        if (! in_array($user->role->value, $roles, true)) {
            return response()->json(['status' => 'error', 'message' => 'Bạn không có quyền thực hiện thao tác này.'], 403);
        }

        return $next($request);
    }
}
