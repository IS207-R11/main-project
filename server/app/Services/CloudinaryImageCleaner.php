<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

/**
 * Xóa ảnh đã tải lên Cloudinary (hoặc fallback storage/public) khi bài viết/bình luận/món bị xóa.
 */
class CloudinaryImageCleaner
{
    /**
     * Xóa danh sách URL ảnh (tự bỏ qua URL rỗng, trùng lặp hoặc ảnh từ nguồn ngoài).
     *
     * @param  iterable<int, ?string>  $urls
     */
    public function deleteUrls(iterable $urls): void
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
            $this->deleteUrl($url);
        }
    }

    public function deleteUrl(string $url): void
    {
        $publicId = $this->extractCloudinaryPublicId($url);
        if ($publicId !== null) {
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
        if (preg_match('#/storage/(foods/[^\s?\#]+)#i', $url, $m)) {
            try {
                Storage::disk('public')->delete($m[1]);
            } catch (\Throwable $e) {
                Log::warning('Không thể xóa ảnh cục bộ', ['path' => $m[1], 'error' => $e->getMessage()]);
            }
        }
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
