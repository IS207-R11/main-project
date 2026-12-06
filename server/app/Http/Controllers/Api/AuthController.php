<?php

namespace App\Http\Controllers\Api;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\JwtService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use OpenApi\Attributes as OA;
use Symfony\Component\HttpFoundation\Cookie as SymfonyCookie;

class AuthController extends Controller
{
    private const REFRESH_COOKIE = 'refreshToken';

    public function __construct(
        private JwtService $jwtService,
        private AuditLogger $audit,
    ) {}

    #[OA\Post(
        path: '/auth/signin',
        summary: 'Đăng nhập bằng email (hoặc tên hiển thị) và mật khẩu',
        tags: ['Authentication'],
        requestBody: new OA\RequestBody(
            required: true,
            content: new OA\JsonContent(
                required: ['username', 'password'],
                properties: [
                    new OA\Property(property: 'username', description: 'Email hoặc tên hiển thị', type: 'string', example: 'admin@angi.vn'),
                    new OA\Property(property: 'password', type: 'string', format: 'password', example: 'Admin@123'),
                ]
            )
        ),
        responses: [
            new OA\Response(response: 200, description: '{access_token, refresh_token, token_type, user}'),
            new OA\Response(response: 401, description: 'Sai thông tin đăng nhập hoặc tài khoản bị khóa'),
            new OA\Response(response: 422, description: 'Thiếu dữ liệu'),
            new OA\Response(response: 429, description: 'Đăng nhập sai quá nhiều lần'),
        ]
    )]
    public function signin(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'username' => ['required_without:email', 'nullable', 'string', 'max:255'],
            'email' => ['nullable', 'string', 'max:255'],
            'password' => ['required', 'string'],
        ], [
            'username.required_without' => 'Vui lòng nhập email hoặc tên đăng nhập.',
            'password.required' => 'Mật khẩu là bắt buộc.',
        ]);

        $login = trim((string) ($validated['email'] ?? $validated['username']));
        $user = User::where('email', $login)->first()
            ?? User::where('display_name', $login)->first();

        // [Thuyết trình slide 15] Đăng nhập: so khớp mật khẩu bằng bcrypt
        if (! $user || ! Hash::check($validated['password'], $user->password_hash)) {
            return response()->json(['status' => 'error', 'message' => 'Email/tên đăng nhập hoặc mật khẩu không đúng.'], 401);
        }

        if (! $user->isActive()) {
            return response()->json(['status' => 'error', 'message' => 'Tài khoản đã bị khóa hoặc vô hiệu hóa.'], 401);
        }

        return $this->issueTokens($user);
    }

    #[OA\Post(
        path: '/auth/signup',
        summary: 'Đăng ký tài khoản mới',
        tags: ['Authentication'],
        requestBody: new OA\RequestBody(
            required: true,
            content: new OA\JsonContent(
                required: ['username', 'email', 'password'],
                properties: [
                    new OA\Property(property: 'username', description: 'Tên hiển thị', type: 'string', example: 'bep_nha_lan'),
                    new OA\Property(property: 'email', type: 'string', format: 'email', example: 'lan@example.com'),
                    new OA\Property(property: 'password', type: 'string', format: 'password', example: 'Secret123!'),
                ]
            )
        ),
        responses: [
            new OA\Response(response: 201, description: 'Đã tạo tài khoản'),
            new OA\Response(response: 422, description: 'Dữ liệu không hợp lệ'),
        ]
    )]
    public function signup(Request $request): JsonResponse
    {
        $request->merge(['display_name' => trim((string) $request->input('display_name', $request->input('username')))]);

        $validated = $request->validate([
            'display_name' => ['required', 'string', 'min:3', 'max:100', 'unique:users,display_name'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', Password::min(8)->letters()->mixedCase()->numbers()->symbols()],
        ], [
            'display_name.required' => 'Tên đăng nhập là bắt buộc.',
            'display_name.min' => 'Tên đăng nhập phải có ít nhất 3 ký tự.',
            'display_name.unique' => 'Tên đăng nhập này đã được sử dụng.',
            'email.required' => 'Email là bắt buộc.',
            'email.email' => 'Địa chỉ email không đúng định dạng.',
            'email.unique' => 'Email này đã được sử dụng.',
            'password.required' => 'Mật khẩu là bắt buộc.',
            'password.min' => 'Mật khẩu phải có ít nhất 8 ký tự.',
            'password.letters' => 'Mật khẩu phải chứa chữ cái.',
            'password.mixed' => 'Mật khẩu phải có cả chữ hoa và chữ thường.',
            'password.numbers' => 'Mật khẩu phải chứa chữ số.',
            'password.symbols' => 'Mật khẩu phải chứa ký tự đặc biệt.',
        ]);

        $user = User::create([
            'display_name' => $validated['display_name'],
            'email' => $validated['email'],
            'password_hash' => Hash::make($validated['password']),
            'role' => UserRole::USER,
            'status' => UserStatus::ACTIVE,
        ]);

        return $this->issueTokens($user, 201, 'Đăng ký tài khoản thành công.');
    }

    #[OA\Post(
        path: '/auth/signout',
        summary: 'Đăng xuất: thu hồi refresh token',
        tags: ['Authentication'],
        responses: [new OA\Response(response: 200, description: 'Đã đăng xuất')]
    )]
    public function signout(Request $request): JsonResponse
    {
        $refreshToken = $request->input('refreshToken') ?? $request->input('refresh_token') ?? $request->cookie(self::REFRESH_COOKIE);
        if (is_string($refreshToken) && $refreshToken !== '') {
            $this->jwtService->revokeRefreshToken($refreshToken);
        }

        return response()->json(['message' => 'Đăng xuất thành công.'])->withCookie(Cookie::forget(self::REFRESH_COOKIE));
    }

    #[OA\Post(
        path: '/auth/refresh-token',
        summary: 'Cấp access token mới từ refresh token',
        tags: ['Authentication'],
        responses: [
            new OA\Response(response: 200, description: '{access_token, refresh_token (mới, token cũ hết hạn sau 60 giây), token_type}'),
            new OA\Response(response: 401, description: 'Refresh token không hợp lệ'),
        ]
    )]
    public function refreshToken(Request $request): JsonResponse
    {
        $refreshToken = $request->input('refreshToken') ?? $request->input('refresh_token') ?? $request->cookie(self::REFRESH_COOKIE);
        $user = is_string($refreshToken) && $refreshToken !== ''
            ? $this->jwtService->validateRefreshToken($refreshToken)
            : null;

        if (! $user || ! $user->isActive()) {
            return response()->json(['status' => 'error', 'message' => 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.'], 401);
        }

        // Xoay vòng: mỗi lần làm mới đều cấp refresh token mới, token cũ chỉ còn ân hạn ngắn.
        $newRefreshToken = $this->jwtService->rotateRefreshToken($refreshToken, $user);

        return response()->json([
            'access_token' => $this->jwtService->generateAccessToken($user),
            'refresh_token' => $newRefreshToken,
            'token_type' => 'Bearer',
        ])->withCookie($this->refreshCookie($newRefreshToken));
    }

    #[OA\Post(
        path: '/auth/change-password/{userID}',
        summary: 'Đổi mật khẩu (chủ tài khoản cần mật khẩu cũ; ADMIN đặt lại không cần)',
        security: [['bearerAuth' => []]],
        tags: ['Authentication'],
        parameters: [new OA\Parameter(name: 'userID', in: 'path', required: true, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'Đã đổi mật khẩu'),
            new OA\Response(response: 403, description: 'Không phải chủ tài khoản hoặc ADMIN'),
            new OA\Response(response: 422, description: 'Mật khẩu không hợp lệ / mật khẩu cũ sai'),
        ]
    )]
    public function changePassword(Request $request, User $user): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $isOwner = $actor->id === $user->id;
        if (! $isOwner && ! $actor->isAdmin()) {
            return response()->json(['status' => 'error', 'message' => 'Bạn không có quyền đổi mật khẩu tài khoản này.'], 403);
        }

        $validated = $request->validate([
            'oldPassword' => [$isOwner ? 'required' : 'nullable', 'string'],
            'newPassword' => ['required', 'string', Password::min(8)->letters()->mixedCase()->numbers()->symbols()],
        ], [
            'oldPassword.required' => 'Vui lòng nhập mật khẩu hiện tại.',
            'newPassword.required' => 'Vui lòng nhập mật khẩu mới.',
            'newPassword.min' => 'Mật khẩu mới phải có ít nhất 8 ký tự.',
            'newPassword.mixed' => 'Mật khẩu mới phải có cả chữ hoa và chữ thường.',
            'newPassword.numbers' => 'Mật khẩu mới phải chứa chữ số.',
            'newPassword.symbols' => 'Mật khẩu mới phải chứa ký tự đặc biệt.',
            'newPassword.letters' => 'Mật khẩu mới phải chứa chữ cái.',
        ]);

        if ($isOwner && ! Hash::check($validated['oldPassword'], $user->password_hash)) {
            return response()->json([
                'message' => 'Mật khẩu hiện tại không đúng.',
                'errors' => ['oldPassword' => ['Mật khẩu hiện tại không đúng.']],
            ], 422);
        }

        $user->update(['password_hash' => Hash::make($validated['newPassword'])]);
        $this->jwtService->revokeAllRefreshTokens($user);

        if (! $isOwner) {
            $this->audit->log($actor, 'USER_PASSWORD_RESET', 'USER', $user->id);
        }

        return response()->json(['message' => 'Đổi mật khẩu thành công.']);
    }

    private function issueTokens(User $user, int $status = 200, ?string $message = null): JsonResponse
    {
        $refreshToken = $this->jwtService->generateRefreshToken($user);
        $cookie = $this->refreshCookie($refreshToken);

        return response()->json(array_filter([
            'message' => $message,
            'access_token' => $this->jwtService->generateAccessToken($user),
            'refresh_token' => $refreshToken,
            'token_type' => 'Bearer',
            'user' => new UserResource($user),
        ], fn ($value) => $value !== null), $status)->withCookie($cookie);
    }

    private function refreshCookie(string $refreshToken): SymfonyCookie
    {
        return cookie(
            self::REFRESH_COOKIE,
            $refreshToken,
            intdiv((int) config('services.jwt.refresh_ttl', 2592000), 60),
            '/',
            null,
            app()->isProduction(),
            true,
            false,
            SymfonyCookie::SAMESITE_LAX,
        );
    }
}
