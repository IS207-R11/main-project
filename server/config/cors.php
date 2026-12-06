<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Here you may configure your settings for cross-origin resource sharing
    | or "CORS". This determines what cross-origin operations may execute
    | in web browsers. You are free to adjust these settings as needed.
    |
    | To learn more: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
    |
    */

    'paths' => ['api', 'api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    // Danh sách domain FE được phép gọi API, phân tách bằng dấu phẩy.
    // Production: đặt CORS_ALLOWED_ORIGINS=https://<domain-frontend>. Mặc định '*' cho môi trường dev.
    // Bỏ khoảng trắng và dấu "/" cuối: header Origin của trình duyệt không bao giờ có "/" ở cuối.
    // [Thuyết trình slide 5, 15] CORS chỉ cho phép origin của frontend
    'allowed_origins' => array_values(array_filter(array_map(
        fn (string $origin) => rtrim(trim($origin), '/'),
        explode(',', (string) env('CORS_ALLOWED_ORIGINS', '*'))
    ))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => false,

];
