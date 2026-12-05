# AnGi

Hệ thống gợi ý và quản lý món ăn thông minh AnGi (Full-stack: Next.js Client & Laravel Backend RESTful API).

## Kiến trúc

```
Trình duyệt ──► Next.js (client/)  ──fetch + JWT──►  Laravel REST API (server/)  ──►  MySQL
                chỉ giao diện,                        xác thực, phân quyền,
                không truy cập CSDL                   nghiệp vụ, kiểm tra dữ liệu
```

- **Toàn bộ dữ liệu đi qua Laravel API** (`/api/...`). Frontend không còn route `src/app/api` và không truy cập CSDL trực tiếp. ESLint (`no-restricted-imports`) và CI client chặn việc import `mysql2`/`mysql`/`pg` hoặc tạo lại `src/app/api`.
- Danh tính người dùng **luôn lấy từ JWT** ở server. Server bỏ qua `user_id`/`author_id`/`reporter_id` do client gửi lên.
- Phân quyền: `USER`, `MODERATOR`, `ADMIN`.
  - Thiếu hoặc sai token → `401`.
  - Đủ token nhưng không đủ vai trò → `403`.
  - Thao tác trên tài khoản của người khác → `403`. Riêng nhật ký ăn uống của người khác và bài viết chưa công khai → `404`, để không tiết lộ dữ liệu đó có tồn tại.
- Luồng kiểm duyệt: bài của USER vào trạng thái `PENDING` → MODERATOR/ADMIN duyệt (`PUBLISHED`) hoặc từ chối (`DELETED`, có lý do, tác giả xem trong hồ sơ). Khi ≥ 3 người khác nhau báo cáo, bài tự chuyển `HIDDEN`. Bài của ADMIN/MODERATOR được xuất bản ngay.
- Access token chỉ giữ trong bộ nhớ trình duyệt. Refresh token được xoay vòng sau mỗi lần làm mới (token cũ còn hiệu lực 60 giây).
- Mọi thao tác kiểm duyệt và quản trị được ghi vào **nhật ký kiểm toán** (`audit_logs`). Có thể xem ở Admin → "Nhật ký".

```
client/                 Next.js 15 (App Router), React 19, TypeScript, Tailwind, Vitest
  src/api/              apiClient (tự refresh token) + endpoints + types khớp với Laravel
  src/app/              các trang (admin, cộng đồng, món ăn, nhật ký, hồ sơ, mini-games…)
server/                 Laravel 13, PHP 8.3, Pest 4, l5-swagger
  app/Http/Controllers/ controllers REST (có chú thích OpenAPI)
  database/migrations/  lược đồ CSDL
  database/seeders/     tài khoản demo + kho món (data/catalog.json.gz) + dữ liệu cộng đồng
  tests/Feature/        test luồng nghiệp vụ (chạy trên SQLite in-memory)
```

---

## 1. Cài đặt và khởi chạy Backend (Server)

### Yêu cầu môi trường

- **PHP** 8.3 trở lên và **Composer** 2.x.
- **PHP extensions**: `mbstring`, `openssl`, `pdo_mysql`, `pdo_sqlite`, `intl`, `curl`, `fileinfo`.

### Bước 1: Cấu hình biến môi trường

```sh
cd server
cp .env.example .env
php artisan key:generate
```

Các biến quan trọng trong `server/.env`:

| Biến | Ý nghĩa |
|---|---|
| `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | Kết nối MySQL |
| `MYSQL_ATTR_SSL_CA` | Đường dẫn chứng chỉ `ca.pem` khi dùng Cloud MySQL có SSL |
| `JWT_SECRET` | **Bắt buộc.** Khoá ký JWT. Sinh bằng `php -r "echo bin2hex(random_bytes(32));"` |
| `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL` | Thời hạn access token và refresh token, tính bằng giây (mặc định 3600 / 2592000) |
| `CORS_ALLOWED_ORIGINS` | Danh sách origin của frontend, phân tách bằng dấu phẩy, ví dụ `http://localhost:3000,https://angi.vercel.app` |
| `APP_DEBUG` | Đặt `false` trên môi trường production |

> Chạy thử nhanh không cần MySQL: đặt `DB_CONNECTION=sqlite`, xoá dòng `DB_DATABASE`, rồi tạo file trống `database/database.sqlite`.

### Bước 2: Cài đặt phụ thuộc, tạo bảng và dữ liệu mẫu

```sh
composer install
php artisan migrate --seed
```

Seeder sẽ tạo:

- **Các tài khoản demo** sau (chỉ dùng cho môi trường dev/demo; seeder từ chối chạy khi `APP_ENV=production`):

  | Vai trò | Email | Mật khẩu |
  |---|---|---|
  | ADMIN | `admin@angi.vn` | `Admin@123` |
  | MODERATOR | `mod@angi.vn` | `Mod@12345` |
  | USER | `user@angi.vn` | `User@12345` |

- **Kho món chuẩn vị**, gồm khoảng 2.500 món và các nguyên liệu dinh dưỡng, lấy từ `database/seeders/data/catalog.json.gz`. Có thể xuất lại từ một CSDL đang có dữ liệu bằng `php artisan angi:export-catalog`.
- **Dữ liệu cộng đồng mẫu**: các chủ đề và bài viết.

### Bước 3: Sinh tài liệu API Swagger

```sh
php artisan l5-swagger:generate
```

### Bước 4: Khởi chạy server

```sh
php artisan serve
```

- API: **`http://localhost:8000/api`**. Gọi `http://localhost:8000/api/` để kiểm tra server đang chạy (health check).
- Swagger UI: `http://localhost:8000/api/documentation`

### Bước 5: Kiểm thử tự động

Test chạy trên **SQLite in-memory**, đã cấu hình sẵn trong `phpunit.xml`, nên **không đụng tới CSDL thật**.

```sh
php artisan test --compact
vendor/bin/pint --test        # kiểm tra định dạng mã
```

---

## 2. Cài đặt và khởi chạy Frontend (Client)

### Yêu cầu môi trường

- **Node.js** 20 LTS trở lên, **npm** 9.x trở lên.

### Bước 1: Cài đặt phụ thuộc

```sh
cd client
npm install
```

### Bước 2: Cấu hình biến môi trường

Tạo file `client/.env.local`:

```sh
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

> Có sẵn mẫu `client/.env.example`. Nếu không đặt biến này, ứng dụng mặc định gọi `http://127.0.0.1:8000/api`. Khi triển khai frontend lên Vercel, đặt `NEXT_PUBLIC_API_URL` trong phần Environment Variables của Vercel. Ở backend, nhớ thêm domain frontend vào `CORS_ALLOWED_ORIGINS`.

### Bước 3: Khởi chạy ở môi trường phát triển

```sh
npm run dev
```

Ứng dụng chạy tại **`http://localhost:3000`**.

### Bước 4: Các lệnh kiểm tra và đóng gói

```sh
npm run typecheck   # kiểm tra kiểu TypeScript
npm run lint        # ESLint (gồm luật cấm truy cập CSDL từ FE)
npm run format      # Prettier
npm test            # Vitest
npm run build       # build production
npm run start       # chạy bản build
```

---

## 3. CI

GitHub Actions có hai workflow:

- `.github/workflows/ci-server.yml`:
  - chạy `composer install`;
  - kiểm tra định dạng bằng Pint;
  - chạy `migrate --seed` trên SQLite;
  - chạy Pest.
- `.github/workflows/ci-client.yml`:
  - kiểm tra kiến trúc, không cho phép `src/app/api` hay `mysql2`;
  - chạy lint, Vitest và build (`next build` kiểm tra kiểu TypeScript).
