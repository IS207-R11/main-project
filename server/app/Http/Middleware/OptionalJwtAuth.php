<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Services\JwtService;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Cho endpoint công khai có cá nhân hóa (lọc dị ứng, cờ yêu thích): nếu có token hợp lệ của
 * tài khoản đang hoạt động thì gắn người dùng vào request, ngược lại xử lý như khách.
 */
class OptionalJwtAuth
{
    public function __construct(private JwtService $jwtService) {}

    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->bearerToken();
        $payload = $token ? $this->jwtService->validateAccessToken($token) : null;
        $user = $payload ? User::find($payload['user_id']) : null;

        if ($user && $user->isActive()) {
            Auth::setUser($user);
            $request->setUserResolver(fn () => $user);
        } else {
            // Không để danh tính của request trước "dính" sang (worker chạy lâu, test).
            Auth::forgetUser();
            $request->setUserResolver(fn () => null);
        }

        return $next($request);
    }
}
