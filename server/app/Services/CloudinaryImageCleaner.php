<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

/**
 * Xóa ảnh đã tải lên Cloudinary (hoặc fallback storage/public) khi bài viết/bình luận/món bị xóa.
 *
 * Ảnh do người dùng tải lên nằm trong thư mục riêng `foods/u{userId}/` (xem {@see self::userFolder()}).
 * Khi biết chủ sở hữu, chỉ xóa ảnh trong thư mục của người đó: người dùng không thể dán URL ảnh
 * của người khác vào bài mình rồi xóa bài để xóa luôn ảnh của họ.
 */
class CloudinaryImageCleaner
{
    public const ROOT_FOLDER = 'foods';

    /** Thư mục tải ảnh lên của một người dùng, ví dụ `foods/u12`. */
    // [Thuyết trình slide 14] Ảnh lưu theo thư mục của chủ sở hữu; chỉ xóa được ảnh của đúng chủ
    public static function userFolder(int $userId): string
    {
        return self::ROOT_FOLDER.'/u'.$userId;
    }

    /**
     * Xóa danh sách URL ảnh (tự bỏ qua URL rỗng, trùng lặp, ảnh từ nguồn ngoài hoặc không thuộc chủ sở hữu).
     *
     * @param  iterable<int, ?string>  $urls
     * @param  int|null  $ownerId  Chủ sở hữu ảnh; null = mọi ảnh trong thư mục `foods/` (chỉ dùng cho thao tác của ADMIN).
     */
    public function deleteUrls(iterable $urls, ?int $ownerId = null): void
    {
        $unique = [];
        foreach ($urls as $url) {
            if (! is_string($url)) {
                continue;
            }
            $trimmed = trim($url);
            if ($trimmed !== '') {
                $unique[$trimmed] = true;
            }
        }

        foreach (array_keys($unique) as $url) {
            $this->deleteUrl($url, $ownerId);
        }
    }

    public function deleteUrl(string $url, ?int $ownerId = null): void
    {
        $publicId = $this->extractCloudinaryPublicId($url);
        if ($publicId !== null) {
            if (! $this->isDeletable($publicId, $ownerId)) {
                return;
            }

            try {
                cloudinary()->uploadApi()->destroy($publicId, [
                    'resource_type' => 'image',
                    'invalidate' => true,
                ]);
            } catch (\Throwable $e) {
                Log::warning('Không thể xóa ảnh trên Cloudinary', [
                    'public_id' => $publicId,
                    'url' => $url,
                    'error' => $e->getMessage(),
                ]);
            }

            return;
        }

        // Hỗ trợ xóa ảnh fallback lưu ở disk public (/storage/foods/...)
        if (preg_match('#/storage/(foods/[^\s?\#]+)#i', $url, $m) && $this->isDeletable($m[1], $ownerId)) {
            try {
                Storage::disk('public')->delete($m[1]);
            } catch (\Throwable $e) {
                Log::warning('Không thể xóa ảnh cục bộ', ['path' => $m[1], 'error' => $e->getMessage()]);
            }
        }
    }

    /**
     * Ảnh chỉ được xóa khi nằm trong thư mục của chủ sở hữu (hoặc trong `foods/` khi không chỉ định chủ).
     */
    public function isDeletable(string $path, ?int $ownerId): bool
    {
        if (str_contains($path, '..')) {
            return false;
        }

        $prefix = ($ownerId === null ? self::ROOT_FOLDER : self::userFolder($ownerId)).'/';

        return str_starts_with($path, $prefix);
    }

    /**
     * Trích xuất `public_id` từ URL Cloudinary:
     * VD: https://res.cloudinary.com/<cloud>/image/upload/v1700000000/foods/abc123.jpg -> foods/abc123
     */
    public function extractCloudinaryPublicId(string $url): ?string
    {
        $host = parse_url($url, PHP_URL_HOST);
        if (! is_string($host) || ! str_contains(strtolower($host), 'res.cloudinary.com')) {
            return null;
        }

        $path = parse_url($url, PHP_URL_PATH);
        if (! is_string($path) || ! str_contains($path, '/upload/')) {
            return null;
        }

        $afterUpload = substr($path, strpos($path, '/upload/') + strlen('/upload/'));
        $segments = array_values(array_filter(explode('/', $afterUpload), fn ($s) => $s !== ''));
        if ($segments === []) {
            return null;
        }

        // Bỏ qua các transformation segment (VD: w_800,c_fill) và version segment (VD: v1700000000)
        while ($segments !== [] && (preg_match('/^v\d+$/', $segments[0]) || str_contains($segments[0], ','))) {
            array_shift($segments);
        }
        if ($segments === []) {
            return null;
        }

        $joined = implode('/', $segments);
        $withoutExt = preg_replace('/\.[a-zA-Z0-9]+$/', '', $joined);

        return is_string($withoutExt) && $withoutExt !== '' ? urldecode($withoutExt) : null;
    }
}
