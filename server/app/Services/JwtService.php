<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Phát hành và kiểm tra JWT (HS256) cho access token; refresh token là chuỗi ngẫu nhiên lưu trong Cache.
 *
 * Khóa ký lấy từ biến môi trường JWT_SECRET (config `services.jwt.secret`). Nếu chưa cấu hình,
 * dùng APP_KEY. Không bao giờ hard-code khóa trong mã nguồn.
 */
class JwtService
{
    /** Số giây token cũ còn dùng được sau khi đã xoay vòng. */
    public const ROTATION_GRACE_SECONDS = 60;

    private string $secretKey;

    private int $accessTokenTtl;

    private int $refreshTokenTtl;

    public function __construct()
    {
        $secret = (string) (config('services.jwt.secret') ?: config('app.key'));
        if ($secret === '') {
            throw new RuntimeException('JWT_SECRET (hoặc APP_KEY) chưa được cấu hình.');
        }

        $this->secretKey = $secret;
        $this->accessTokenTtl = (int) config('services.jwt.access_ttl', 3600);
        // [Thuyết trình slide 14] Refresh token lưu trong bảng cache, TTL 30 ngày
        $this->refreshTokenTtl = (int) config('services.jwt.refresh_ttl', 2592000);
    }

    public function generateAccessToken(User $user): string
    {
        $issuedAt = time();
        $expiredAt = $issuedAt + $this->accessTokenTtl;

        $payload = [
            'user_id' => $user->id,
            'user_role' => $user->role->value,
            'expired_at' => $expiredAt,
            'exp' => $expiredAt,
            'iat' => $issuedAt,
        ];

        return $this->encode(['typ' => 'JWT', 'alg' => 'HS256'], $payload);
    }

    public function generateRefreshToken(User $user): string
    {
        $refreshToken = Str::random(64);

        Cache::put($this->tokenKey($refreshToken), $user->id, $this->refreshTokenTtl);

        // Bỏ các token đã hết hạn/thu hồi khỏi danh sách để danh sách không phình ra sau mỗi lần xoay vòng.
        $tokens = array_values(array_filter(
            Cache::get($this->userKey($user->id), []),
            fn (string $token) => Cache::has($this->tokenKey($token)),
        ));
        $tokens[] = $refreshToken;
        Cache::put($this->userKey($user->id), $tokens, $this->refreshTokenTtl);

        return $refreshToken;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function validateAccessToken(string $token): ?array
    {
        $parts = explode('.', $token);
        if (count($parts) !== 3) {
            return null;
        }

        [$headerB64, $payloadB64, $signatureB64] = $parts;

        $header = json_decode($this->base64UrlDecode($headerB64), true);
        if (! is_array($header) || ($header['alg'] ?? null) !== 'HS256') {
            return null;
        }

        $expectedSig = $this->base64UrlEncode(hash_hmac('sha256', $headerB64.'.'.$payloadB64, $this->secretKey, true));
        if (! hash_equals($expectedSig, $signatureB64)) {
            return null;
        }

        $payload = json_decode($this->base64UrlDecode($payloadB64), true);
        if (! is_array($payload) || ! isset($payload['user_id'])) {
            return null;
        }

        if (($payload['exp'] ?? 0) < time()) {
            return null;
        }

        return $payload;
    }

    public function validateRefreshToken(string $refreshToken): ?User
    {
        $userId = Cache::get($this->tokenKey($refreshToken));

        return $userId ? User::find($userId) : null;
    }

    /**
     * Xoay vòng refresh token: cấp token mới và chỉ giữ token cũ thêm một khoảng ân hạn ngắn.
     * Ân hạn giúp các tab cùng gửi refresh một lúc không đăng xuất lẫn nhau, trong khi token cũ
     * bị lộ sẽ nhanh chóng vô dụng.
     */
    public function rotateRefreshToken(string $oldRefreshToken, User $user): string
    {
        $userId = Cache::get($this->tokenKey($oldRefreshToken));
        if ((int) $userId === $user->id) {
            Cache::put($this->tokenKey($oldRefreshToken), $user->id, self::ROTATION_GRACE_SECONDS);
        }

        return $this->generateRefreshToken($user);
    }

    public function revokeRefreshToken(string $refreshToken): void
    {
        Cache::forget($this->tokenKey($refreshToken));
    }

    /**
     * Thu hồi mọi refresh token của người dùng (khi bị khóa, đổi mật khẩu...).
     */
    // [Thuyết trình slide 12, 14] Thu hồi mọi refresh token của người dùng (khóa, xóa, đổi mật khẩu)
    public function revokeAllRefreshTokens(User $user): void
    {
        foreach (Cache::get($this->userKey($user->id), []) as $token) {
            Cache::forget($this->tokenKey($token));
        }
        Cache::forget($this->userKey($user->id));
    }

    private function tokenKey(string $refreshToken): string
    {
        return 'refresh_token:'.$refreshToken;
    }

    private function userKey(int $userId): string
    {
        return 'user_refresh_tokens:'.$userId;
    }

    /**
     * @param  array<string, mixed>  $header
     * @param  array<string, mixed>  $payload
     */
    private function encode(array $header, array $payload): string
    {
        $headerEncoded = $this->base64UrlEncode((string) json_encode($header));
        $payloadEncoded = $this->base64UrlEncode((string) json_encode($payload));
        $signature = hash_hmac('sha256', $headerEncoded.'.'.$payloadEncoded, $this->secretKey, true);

        return $headerEncoded.'.'.$payloadEncoded.'.'.$this->base64UrlEncode($signature);
    }

    private function base64UrlEncode(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private function base64UrlDecode(string $data): string
    {
        $remainder = strlen($data) % 4;
        if ($remainder) {
            $data .= str_repeat('=', 4 - $remainder);
        }

        return (string) base64_decode(strtr($data, '-_', '+/'));
    }
}
