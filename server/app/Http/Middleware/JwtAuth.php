<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Services\JwtService;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Bắt buộc có access token hợp lệ của một tài khoản đang hoạt động.
 * Danh tính người gọi chỉ lấy từ token: `$request->user()`.
 */
class JwtAuth
{
    public function __construct(private JwtService $jwtService) {}

    // [Thuyết trình slide 5, 6, 11, 15] Xác thực JWT: token sai hoặc tài khoản bị khóa → 401
    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->bearerToken();
        if (! $token) {
            return $this->unauthorized('Bạn cần đăng nhập để thực hiện thao tác này.');
        }

        $payload = $this->jwtService->validateAccessToken($token);
        $user = $payload ? User::find($payload['user_id']) : null;
        if (! $user) {
            return $this->unauthorized('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.');
        }

        if (! $user->isActive()) {
            return $this->unauthorized('Tài khoản đã bị khóa hoặc vô hiệu hóa.');
        }

        Auth::setUser($user);
        $request->setUserResolver(fn () => $user);
        $request->attributes->set('jwt_payload', $payload);

        return $next($request);
    }

    private function unauthorized(string $message): Response
    {
        return response()->json(['status' => 'error', 'message' => $message], 401);
    }
}
