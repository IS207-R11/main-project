# AnGi — Ứng dụng web gợi ý món ăn và cộng đồng chia sẻ công thức có kiểm duyệt

Đồ án môn **Phát triển ứng dụng Web (IS207.R11)**, Trường ĐH Công nghệ Thông tin – ĐHQG-HCM. GVHD: ThS. Tạ Việt Phương. Nhóm **200 OK**.

| Thành viên | MSSV | Vai trò chính | Đóng góp | GitHub |
|---|---|---|---|---|
| Cao Thái Bảo | 24520145 | Nhóm trưởng; lập trình chính (backend, DevOps) | 25% | [helitoo](https://github.com/helitoo) |
| Võ Minh Quân | 24521459 | Lập trình chính (frontend, full-stack) | 25% | [MinhQuan805](https://github.com/MinhQuan805) |
| Vũ Lê Minh Anh | 24520137 | BA (phân tích nghiệp vụ) và kiểm thử chính | 25% | [minhanhvu-sys](https://github.com/minhanhvu-sys) |
| Bùi Phan Giáng Trân | 24521808 | BA (phân tích nghiệp vụ) và kiểm thử chính | 25% | [akophailaga](https://github.com/akophailaga) |

Bốn thành viên đóng góp như nhau và tham gia đầy đủ ở mọi giai đoạn (phân tích, thiết kế, phát triển, kiểm thử, báo cáo). Phân công chi tiết theo 17 task trên [GitHub Projects](https://github.com/orgs/IS207-R11/projects/1), tóm tắt ở [docs/project-board.md](docs/project-board.md).

## Liên kết

| | |
|---|---|
| **Website (frontend)** | https://is207r11-main-project.vercel.app |
| **API (backend)** | https://is207r11-main-project.onrender.com/api — gói miễn phí của Render tạm ngủ khi không có truy cập, request đầu có thể mất 30–60 giây |
| **Swagger UI** | https://is207r11-main-project.onrender.com/api/documentation |
| **Project Hub** | https://github.com/IS207-R11 |
| **Quản lý dự án** | https://github.com/orgs/IS207-R11/projects/1 |
| Mini project (giai đoạn 1) | https://github.com/IS207-R11/mini-project |
| **Tài liệu nộp** (báo cáo, minh chứng kiểm thử, AI log…) | [docs/](docs/README.md) |

### Tài khoản demo

Các tài khoản này dùng được **trên bản triển khai** https://is207r11-main-project.vercel.app (đã tạo trên CSDL production) và ở **local** sau khi chạy `php artisan migrate --seed`. Seeder từ chối chạy khi `APP_ENV=production`, nên trên production các tài khoản được tạo riêng, không nạp lại dữ liệu mẫu. Để thử bước tự ẩn bài (≥ 3 người báo cáo), tạo thêm USER bằng chức năng Đăng ký.

| Vai trò | Email | Mật khẩu | Dùng để thử |
|---|---|---|---|
| ADMIN | `admin@angi.vn` | `Admin@123` | Quản lý người dùng, món hệ thống, góp ý, nhật ký kiểm toán, khóa tác giả qua báo cáo |
| MODERATOR | `mod@angi.vn` | `Mod@12345` | Kiểm duyệt viên: duyệt bài, xử lý báo cáo (trừ khóa tài khoản), xem danh sách người dùng, góp ý và thống kê |
| USER | `user@angi.vn` | `User@12345` | Dị ứng, yêu thích, nhật ký ăn uống, đăng công thức, báo cáo |

## Chức năng chính

- **Khám phá món ăn:** khoảng 2.500 món chuẩn hóa; tìm kiếm có/không dấu; lọc theo buổi, chế độ ăn, thời gian nấu, mức calo; phân trang; trang chi tiết có dinh dưỡng.
- **Cá nhân hóa:** khai báo dị ứng; yêu thích và không thích món (món không phù hợp bị loại ở mọi danh sách và mini-game); nhật ký ăn uống với tổng calo.
- **Mini-game:** Gacha mở gói thẻ và Tinder vuốt món.
- **Cộng đồng có kiểm duyệt (luồng nghiệp vụ chính):** đăng công thức kèm ảnh từng bước, bình luận kèm ảnh nấu thử, báo cáo vi phạm.
- **Quản trị:** người dùng (vai trò, khóa/mở), món hệ thống, góp ý, dashboard thống kê, nhật ký kiểm toán.

### Luồng nghiệp vụ chính: kiểm duyệt công thức cộng đồng

1. **USER gửi công thức** (`/cong-dong/tao-mon`) → bài ở trạng thái `PENDING`.
2. **Chờ duyệt:** chỉ tác giả và quản trị viên xem được; người khác nhận `404`.
3. **ADMIN duyệt hoặc từ chối** (`/admin` → Kiểm duyệt → Món chờ duyệt). Duyệt → `PUBLISHED`; từ chối → `DELETED` kèm lý do, tác giả xem trong Hồ sơ.
4. **Bài được duyệt mới công khai:** hiện ở trang Cộng đồng, nhận bình luận và báo cáo.
5. **Báo cáo vi phạm:** mỗi người báo cáo một lần; khi ≥ 3 người khác nhau báo cáo, bài tự chuyển `HIDDEN`.
6. **ADMIN xử lý** (Kiểm duyệt → Báo cáo vi phạm): Bỏ qua / Xóa nội dung / Khóa tài khoản tác giả.
7. **Nhật ký thao tác:** mọi bước được ghi vào `audit_logs`, xem ở `/admin` → Nhật ký.

Chuyển trạng thái không hợp lệ trả `409`. Thao tác kiểm duyệt chạy trong transaction cùng với việc ghi nhật ký. Chi tiết và sơ đồ: [báo cáo, mục 2.6](docs/main-project-report.md).

## Kiến trúc

```
Trình duyệt ──► Next.js (client/)  ──fetch + JWT──►  Laravel REST API (server/)  ──►  MySQL
                chỉ giao diện,                        xác thực, phân quyền,              │
                không truy cập CSDL                   nghiệp vụ, kiểm tra dữ liệu ───►  Cloudinary (ảnh)
```

- **Backend PHP xử lý toàn bộ nghiệp vụ.** Node.js chỉ dùng để build và chạy giao diện Next.js. Frontend không có route `src/app/api` và không truy cập CSDL; ESLint (`no-restricted-imports`) và CI client chặn import `mysql2`/`mysql`/`pg` hoặc tạo lại `src/app/api`.
- **Mô hình MVC + Service:** Middleware → Form Request (validate) → Controller → Service (nghiệp vụ) → Model (Eloquent) → Resource (JSON).
- **Danh tính luôn lấy từ JWT** ở server. Server bỏ qua `user_id`/`author_id`/`reporter_id` do client gửi.
- **Phân quyền** `USER` / `MODERATOR` / `ADMIN`:
  - thiếu hoặc sai token → `401`;
  - đủ token nhưng không đủ vai trò → `403`;
  - thao tác trên tài khoản của người khác → `403`;
  - nhật ký ăn uống của người khác và bài chưa công khai → `404` (không tiết lộ sự tồn tại).
- **Token:** access token chỉ giữ trong bộ nhớ trình duyệt; refresh token được xoay vòng sau mỗi lần làm mới (token cũ còn hiệu lực 60 giây).

## Cấu trúc thư mục

```
client/                   Next.js 15 (App Router), React 19, TypeScript, Tailwind 4, shadcn/ui, Vitest
  src/api/                apiClient (đính kèm JWT, tự làm mới token) + endpoints + types khớp với Laravel
  src/app/                trang: admin, cong-dong, mon-an, nhat-ky, profile, mini-games, tinder, tai-nguyen, huong-dan
  src/components/         component theo module (admin, auth, community, food, gacha, tinder, layout, ui)
  src/context/, src/lib/  trạng thái dùng chung, tiện ích (có test)
server/                   Laravel 13, PHP 8.3, Pest 4, l5-swagger
  app/Http/Controllers/Api  controller REST (có chú thích OpenAPI)
  app/Http/Middleware     JwtAuth, OptionalJwtAuth, CheckRole, CheckOwner
  app/Http/Requests       kiểm tra dữ liệu phía server
  app/Services            nghiệp vụ: ModerationService, JwtService, DishQueryService, AuditLogger…
  app/Enums, Policies, Models
  database/migrations     lược đồ CSDL
  database/seeders        tài khoản demo, kho món (data/catalog.json.gz), dữ liệu cộng đồng
  tests/Feature           test luồng nghiệp vụ (SQLite in-memory)
  Dockerfile              image triển khai trên Render
docs/                     báo cáo, minh chứng kiểm thử, AI log, kịch bản trình bày, tài liệu giai đoạn 1
.github/workflows/        ci-server.yml, ci-client.yml, deploy-client.yml
```

---

## 1. Cài đặt và khởi chạy Backend (`server/`)

### Yêu cầu môi trường

- **PHP** 8.3 trở lên và **Composer** 2.x.
- **PHP extensions:** `mbstring`, `openssl`, `pdo_mysql`, `pdo_sqlite`, `intl`, `curl`, `fileinfo`.
- **MySQL** 8.x (hoặc dùng SQLite để chạy thử nhanh, xem ghi chú bên dưới).

### Bước 1: Cấu hình biến môi trường

```sh
cd server
cp .env.example .env
php artisan key:generate
```

Các biến quan trọng trong `server/.env`:

| Biến | Ý nghĩa |
|---|---|
| `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | Kết nối MySQL (tạo trước CSDL rỗng, ví dụ `angi`) |
| `MYSQL_ATTR_SSL_CA` | Đường dẫn chứng chỉ `ca.pem` khi dùng Cloud MySQL có SSL |
| `JWT_SECRET` | **Bắt buộc.** Khóa ký JWT. Sinh bằng `php -r "echo bin2hex(random_bytes(32));"` |
| `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL` | Thời hạn access token và refresh token, tính bằng giây (mặc định 3600 / 2592000) |
| `CORS_ALLOWED_ORIGINS` | Origin của frontend, phân tách bằng dấu phẩy, ví dụ `http://localhost:3000,https://is207r11-main-project.vercel.app` |
| `CLOUDINARY_URL` (hoặc `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_KEY`, `CLOUDINARY_SECRET`) | Lưu ảnh tải lên. Nếu để trống, ảnh được lưu tạm vào `storage/app/public` (cần `php artisan storage:link`) |
| `APP_ENV`, `APP_DEBUG` | Production: `APP_ENV=production`, `APP_DEBUG=false` (không lộ stack trace hay SQL) |

> **Chạy thử nhanh không cần MySQL:** đặt `DB_CONNECTION=sqlite`, xóa dòng `DB_DATABASE`, rồi tạo file trống `database/database.sqlite`.

### Bước 2: Cài phụ thuộc, tạo bảng và dữ liệu mẫu

```sh
composer install
php artisan migrate --seed
php artisan storage:link
```

Seeder tạo:

- các **tài khoản demo** ở bảng phía trên;
- **kho món chuẩn vị**: khoảng 2.500 món và các nguyên liệu dinh dưỡng, từ `database/seeders/data/catalog.json.gz` (xuất lại từ một CSDL đã có dữ liệu bằng `php artisan angi:export-catalog`);
- **dữ liệu cộng đồng mẫu**: chủ đề và bài viết.

Đặt lại toàn bộ dữ liệu: `php artisan migrate:fresh --seed`.

### Bước 3: Sinh tài liệu API (Swagger)

```sh
php artisan l5-swagger:generate
```

### Bước 4: Khởi chạy server

```sh
php artisan serve
```

- API: **`http://localhost:8000/api`**. Gọi `http://localhost:8000/api/` để kiểm tra server đang chạy.
- Swagger UI: `http://localhost:8000/api/documentation`.

### Bước 5: Kiểm thử tự động

Test chạy trên **SQLite in-memory** (cấu hình trong `phpunit.xml`), không đụng tới CSDL thật.

```sh
php artisan test --compact     # 101 test
vendor/bin/pint --test         # kiểm tra định dạng mã
```

---

## 2. Cài đặt và khởi chạy Frontend (`client/`)

### Yêu cầu môi trường

- **Node.js** 20 LTS trở lên, **npm** 9.x trở lên.

### Bước 1: Cài phụ thuộc

```sh
cd client
npm install
```

### Bước 2: Cấu hình biến môi trường

Tạo file `client/.env.local` (có mẫu `client/.env.example`):

```sh
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

Nếu không đặt biến này, ứng dụng mặc định gọi `http://127.0.0.1:8000/api`.

### Bước 3: Khởi chạy ở môi trường phát triển

```sh
npm run dev
```

Ứng dụng chạy tại **`http://localhost:3000`**.

### Bước 4: Kiểm tra và đóng gói

```sh
npm run typecheck   # kiểm tra kiểu TypeScript
npm run lint        # ESLint (gồm luật cấm truy cập CSDL từ FE)
npm run format      # Prettier
npm test            # Vitest (82 test)
npm run build       # build production
npm run start       # chạy bản build
```

---

## 3. Triển khai

| Thành phần | Nền tảng | Cách triển khai |
|---|---|---|
| Backend | Render (Docker) | Build từ `server/Dockerfile` (php:8.3-apache). Entrypoint sinh Swagger và cache config/route/view. **Không tự chạy migration**: sau mỗi lần deploy có migration mới, chạy `php artisan migrate --force` trong Render Shell |
| CSDL | Aiven MySQL (SSL) | Đặt `DB_*` và `MYSQL_ATTR_SSL_CA=storage/certs/ca.pem` |
| Ảnh | Cloudinary | Đặt `CLOUDINARY_URL`. Ảnh được lưu theo thư mục người dùng `foods/u{id}/` |
| Frontend | Vercel | Workflow `deploy-client.yml` tự deploy khi `client/**` thay đổi trên `main` (cần secrets `ANGI_VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`). Đặt `NEXT_PUBLIC_API_URL` trong Environment Variables của Vercel |

Sau khi đổi domain frontend, nhớ cập nhật `CORS_ALLOWED_ORIGINS` ở backend.

**Phương án demo dự phòng:** chạy local theo mục 1–2 (có thể dùng SQLite) ⟨và video demo: cần bổ sung liên kết⟩.

## 4. CI/CD

GitHub Actions:

- `ci-server.yml` (chạy trên Pull Request có thay đổi `server/**`): `composer install` → `migrate --seed` trên SQLite → Pint → Pest.
- `ci-client.yml` (chạy trên Pull Request có thay đổi `client/**`): kiểm tra kiến trúc (không có `src/app/api`, không import driver CSDL) → lint → Vitest → build.
- `deploy-client.yml` (chạy khi push lên `main` có thay đổi `client/**`): build và deploy frontend lên Vercel (production).

Vì CI chỉ chạy trên Pull Request, hãy đưa thay đổi qua PR, hoặc chạy các lệnh kiểm tra ở mục 1–2 trước khi đẩy thẳng lên `main`.

## 5. Nguồn dữ liệu và ghi công

- Dữ liệu món ăn được chuẩn hóa từ **Món Ngon Mỗi Ngày** (Ajinomoto Việt Nam, https://www.monngonmoingay.com) và bảng thành phần dinh dưỡng của **Viện Dinh dưỡng Quốc gia**, chỉ dùng cho mục đích học tập.
- Giao diện dùng [shadcn/ui](https://ui.shadcn.com), Font Awesome và font Be Vietnam Pro, Lora (Google Fonts, giấy phép OFL).
- Nhóm có sử dụng công cụ AI hỗ trợ phát triển; chi tiết và cách kiểm chứng trong [docs/ai-development-log.md](docs/ai-development-log.md).
