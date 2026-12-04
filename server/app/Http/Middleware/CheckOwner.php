<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Chỉ chủ sở hữu tài nguyên (tham số route `{id}`/`{userId}`) hoặc các vai trò được liệt kê
 * (ví dụ `owner:ADMIN,MODERATOR`) mới được đi tiếp. Dùng sau `jwt.auth`.
 */
class CheckOwner
{
    public function handle(Request $request, Closure $next, string ...$bypassRoles): Response
    {
        $user = $request->user();
        if (! $user) {
            return response()->json(['status' => 'error', 'message' => 'Bạn cần đăng nhập để thực hiện thao tác này.'], 401);
        }

        if (in_array($user->role->value, $bypassRoles, true)) {
            return $next($request);
        }

        $targetUserId = $request->route('userId') ?? $request->route('id');
        if ($targetUserId !== null && (int) $targetUserId === $user->id) {
            return $next($request);
        }

        return response()->json(['status' => 'error', 'message' => 'Bạn không có quyền truy cập tài nguyên này.'], 403);
    }
}
