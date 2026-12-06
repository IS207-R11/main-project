# NỘI DUNG SLIDE VÀ LỜI THOẠI — AnGi (Project chính)

Tệp này là nội dung chi tiết của bộ slide `docs/AnGi-slides.pptx` (20 slide), viết theo dàn ý `docs/slides-outline.md` và số liệu trong `docs/main-project-report.md`. Nền chính màu trắng. Các slide kỹ thuật có dòng **Mã nguồn (dòng)** ở chân slide: tên file và số dòng. Phần ghi chú của từng slide liệt kê đường dẫn đầy đủ và mục tương ứng. Mỗi slide có phần **nội dung hiển thị** và **lời thoại** (cũng nằm trong phần ghi chú của từng slide trong file .pptx). Thời lượng gợi ý: 15–18 phút, trong đó demo 6–7 phút.

Phân công trình bày và kịch bản demo chi tiết: xem `docs/scripts.md`.

---

## Slide 1 — Tiêu đề

**Hiển thị:** AnGi · *Turning "What should I eat?" into "Let's eat!"* · Ứng dụng web gợi ý món ăn và cộng đồng chia sẻ công thức có kiểm duyệt · Nhóm 200 OK · GVHD: ThS. Tạ Việt Phương · TP. HCM, 2026 · Website và Project Hub.

**Lời thoại:** Chào thầy/cô và các bạn. Nhóm 200 OK xin trình bày AnGi: ứng dụng giúp người dùng quyết định ăn gì, và cộng đồng chia sẻ công thức có kiểm duyệt.

---

## Slide 2 — Bài toán & người dùng

**Hiển thị:**
- "Hôm nay ăn gì?" lặp lại mỗi ngày; phải tính khẩu vị, dị ứng, calo, thời gian, ngân sách.
- Trang công thức không cá nhân hóa; app đếm calo không giúp ra quyết định; cộng đồng công thức cần kiểm duyệt.
- Persona: **Lan** (sinh viên, 20 tuổi) · **Bảo** (văn phòng, 28 tuổi, dị ứng hải sản) · **Cô Mai** (nội trợ, 45 tuổi) · **Minh** (ADMIN).

**Lời thoại:** Ba nhóm người dùng chính: sinh viên cần chọn nhanh, người có dị ứng cần lọc an toàn, người nấu ăn cần chia sẻ. Quản trị viên là người vận hành cộng đồng trong thực tế.

*Nguồn:* báo cáo mục 1.1, 1.5.

---

## Slide 3 — Phạm vi

**Hiển thị:**
- *Khám phá & cá nhân hóa:* kho ~2.500 món, tìm có/không dấu, lọc; Gacha và Tinder; hồ sơ (yêu thích, không thích, dị ứng); nhật ký ăn uống và tổng calo.
- *Cộng đồng có kiểm duyệt:* công thức có ảnh từng bước; duyệt/từ chối kèm lý do; báo cáo → tự ẩn khi ≥ 3 người; bình luận và ảnh Cooksnap.
- *Quản trị:* người dùng, vai trò, trạng thái; món hệ thống, góp ý; dashboard; nhật ký kiểm toán.
- *Ngoài phạm vi:* thanh toán, đặt bàn, chat thời gian thực, bản đồ quán ăn.

**Lời thoại:** Phạm vi bám theo đề cương mục 3. Các mục ngoài phạm vi được nêu rõ. Vai trò gồm Khách, USER, ADMIN; MODERATOR có trong API nhưng không dùng trong vận hành.

*Nguồn:* báo cáo mục 3 (Đề cương), 2.2.

---

*Mã nguồn (dòng):* `Services/DishQueryService.php:86 · Api/MiniGameController.php:60 · Api/MeController.php:36 · Api/EatenDishController.php:77 · Api/UserController.php:168 · Api/AdminStatsController.php:40 · Services/AuditLogger.php:17 · Services/ModerationService.php:43`

## Slide 4 — Sơ đồ use case

**Hiển thị:** Hình 2.1 (sơ đồ use case) bên trái; bốn thẻ quyền bên phải:
- *Khách:* tìm kiếm, lọc món; Gacha, Tinder; xem bài viết công khai; đăng ký, đăng nhập.
- *USER:* hồ sơ, dị ứng, yêu thích; nhật ký ăn uống; gửi công thức; bình luận, Cooksnap; báo cáo vi phạm; góp ý.
- *MODERATOR (kế thừa USER):* duyệt/từ chối; xử lý báo cáo bằng bỏ qua hoặc xóa nội dung; ẩn, hiện lại, sửa, xóa bài; xem người dùng, góp ý; dashboard.
- *ADMIN (kế thừa MODERATOR):* khóa/mở/xóa tài khoản, đổi vai trò; quản lý món hệ thống; xử lý góp ý; xem nhật ký thao tác.

**Lời thoại:** Mũi tên tổng quát hóa cho thấy MODERATOR kế thừa mọi quyền của USER, ADMIN kế thừa mọi quyền của MODERATOR. MODERATOR không được khóa tài khoản. Vai trò này có trong API nhưng trên production chỉ có một tài khoản mẫu; trong vận hành thực tế ADMIN là người kiểm duyệt.

*Nguồn:* Hình 2.1, mục 2.2.

*Mã nguồn (dòng):* `routes/api.php:65, 100, 105, 120`

---

## Slide 5 — Kiến trúc

**Hiển thị:** Hình 2.2: Trình duyệt → Next.js 15 trên Vercel (chỉ giao diện) → Laravel 13 REST API trên Render/Docker (nghiệp vụ, JWT, phân quyền) → MySQL 8.4 trên Aiven (SSL) và Cloudinary (ảnh).
- Ranh giới FE/BE được ép bằng ESLint và bước kiểm tra kiến trúc trong CI.
- Danh tính người gọi lấy từ JWT; server bỏ qua `author_id`, `user_id` do client gửi.

**Lời thoại:** Trình duyệt tải giao diện từ Vercel rồi gọi thẳng API trên Render. CORS chỉ cho phép đúng origin của frontend. MySQL chỉ được truy cập từ Laravel.

*Nguồn:* Hình 2.2, mục 2.3.

*Mã nguồn (dòng):* `routes/api.php:65 · api/client.ts:54, 95 · client/eslint.config.js:28 · workflows/ci-client.yml:38 · config/cors.php:26 · Middleware/JwtAuth.php:21 · Api/CommunityPostController.php:129`

---

## Slide 6 — MVC + Service

**Hiển thị:** Middleware (jwt.auth, role, throttle) → Form Request (sai → 422) → Controller → **Service** (ModerationService: máy trạng thái, transaction, audit) → Model (Eloquent) → Resource (không lộ `password_hash`).
- Vì sao tách Service: luồng kiểm duyệt được gọi từ nhiều nơi; đặt quy tắc ở một chỗ.
- `PostStatus::canTransitionTo()` quyết định chuyển trạng thái; chuyển sai → 409.

**Lời thoại:** Đây là MVC của Laravel có thêm tầng Service. Controller mỏng; Service giữ nghiệp vụ dùng chung và phức tạp.

*Nguồn:* mục 2.7.

*Mã nguồn (dòng):* `Middleware/JwtAuth.php:21 · Requests/StoreCommunityPostRequest.php:11 · Models/CommunityPost.php:17 · Resources/CommunityPostResource.php:13 · Enums/PostStatus.php:21, 32`

---

## Slide 7 — ERD theo cơ sở dữ liệu thật

**Hiển thị:** Hình 2.3 (ERD, ảnh `docs/charts/erd-diag.png`) bên trái; 13 bảng nghiệp vụ, nhóm theo: Người dùng (5), Cộng đồng (4), Món ăn (3), Nhật ký (1). Số liệu production ngày 05/12/2026: 2.540 món; 8.327 dòng định lượng; 135 người dùng; 37 bài viết (32 công khai); 12 báo cáo; 10 dòng audit log.

**Lời thoại:** `moderation_reports` là quan hệ đa hình nên không có khóa ngoại cho `target_id`. Ràng buộc unique `(reporter_id, target_type, target_id)` chặn báo cáo trùng ngay ở CSDL, kể cả khi hai request đồng thời. Số liệu lấy từ production, không phải ước tính.

*Nguồn:* Hình 2.3, mục 2.5.

*Mã nguồn (dòng):* `migrations/2026_12_02_000003_create_audit_logs_table.php:18 · migrations/2026_10_19_000010_create_moderation_reports_table.php:13 · migrations/2026_12_05_000001_add_unique_reporter_target_to_moderation_reports_table.php:40`

---

## Slide 8 — Luồng nghiệp vụ chính

**Hiển thị:** Sáu bước chevron:
1. **Gửi** — USER gửi công thức → PENDING
2. **Duyệt** — ADMIN duyệt hoặc từ chối → PUBLISHED / DELETED (có lý do)
3. **Công khai** — hiện ở Cộng đồng; nhận bình luận, báo cáo
4. **Báo cáo** — ≥ 3 người khác nhau → HIDDEN (tự ẩn)
5. **Xử lý** — ADMIN: Bỏ qua · Xóa nội dung · Khóa tài khoản
6. **Nhật ký** — ghi trong cùng transaction

Quy tắc: trạng thái khai báo trong `PostStatus::allowedTransitions()`; bài PENDING không công khai, không nhận bình luận, không báo cáo được (404).

**Lời thoại:** Đây là phần nghiệp vụ trung tâm. Mỗi bước đều có một vai trò rõ ràng và được ghi nhật ký. Hai slide sau là activity diagram (Hình 2.4) và sơ đồ trạng thái (Hình 2.5, 2.6).

*Nguồn:* mục 2.6 (bước 1–7).

*Mã nguồn (dòng):* `Services/AuditLogger.php:17 · Api/CommunityPostController.php:129 · Services/ModerationService.php:115, 184, 245 · Api/ModerationController.php:46, 110, 224 · tao-mon/page.tsx:150 · community/ReportModal.tsx:48 · admin/ModerationManager.tsx:281`

---

## Slide 9 — Activity diagram luồng chính

**Hiển thị:** Hình 2.4 (activity diagram, ba làn USER · Hệ thống · ADMIN) bên trái; ba thẻ bên phải:
- *Ba điểm quyết định:* duyệt hay từ chối; ≥ 3 người báo cáo khác nhau?; bỏ qua, xóa nội dung hay khóa tài khoản.
- *Các nhánh kết thúc:* từ chối → DELETED, tác giả xem lý do; không ai báo cáo → bài tiếp tục công khai.
- *Chặn sai ngay trên luồng:* dữ liệu sai → 422, USER sửa lại; chuyển trạng thái sai → 409; mỗi bước ghi `audit_logs`.

**Lời thoại:** Nút tròn đặc là điểm bắt đầu, nút tròn có viền là điểm kết thúc, hình thoi là quyết định; chữ trong ngoặc vuông là điều kiện rẽ nhánh. Các hành động trong làn Hệ thống đều ghi nhật ký kiểm toán.

*Nguồn:* Hình 2.4, mục 2.6.

*Mã nguồn (dòng):* `Policies/CommunityPostPolicy.php:19 · Requests/StoreCommunityPostRequest.php:11 · Api/CommunityPostController.php:129 · Services/ModerationService.php:43, 52, 115, 184 · tao-mon/page.tsx:150 · community/ReportModal.tsx:48 · admin/ModerationManager.tsx:281`

---

## Slide 10 — Sơ đồ trạng thái

**Hiển thị:** Hình 2.5 (trạng thái bài viết, `PostStatus::allowedTransitions()`) và Hình 2.6 (trạng thái báo cáo vi phạm) đặt cạnh nhau.

**Lời thoại:** Chỉ bài PENDING mới duyệt hoặc từ chối được; chuyển trạng thái không hợp lệ trả 409. Bỏ qua chỉ đóng một báo cáo; xóa nội dung hoặc khóa tài khoản đóng mọi báo cáo PENDING của cùng nội dung.

*Nguồn:* Hình 2.5, 2.6.

*Mã nguồn (dòng):* `Enums/PostStatus.php:21, 32 · Enums/ModerationReportStatus.php:7 · Services/ModerationService.php:245`

---

## Slide 11 — Sơ đồ tuần tự (1/2): gửi và duyệt

**Hiển thị:** Hình 2.7 (sơ đồ tuần tự gửi công thức và duyệt). Dòng chú thích: JWT sai → 401 · dữ liệu sai → 422 · USER gọi duyệt → 403 · chuyển trạng thái sai → 409.

**Lời thoại:** Mỗi lớp kiểm tra một việc và trả đúng mã HTTP. `author_id` luôn lấy từ token, không lấy từ dữ liệu client gửi.

*Nguồn:* Hình 2.7.

*Mã nguồn (dòng):* `Middleware/JwtAuth.php:21 · Middleware/CheckRole.php:16 · Requests/StoreCommunityPostRequest.php:11 · Api/CommunityPostController.php:129 · Services/ModerationService.php:43 · Api/ModerationController.php:224`

---

## Slide 12 — Sơ đồ tuần tự (2/2): báo cáo và xử lý

**Hiển thị:** Hình 2.8 (sơ đồ tuần tự báo cáo vi phạm, tự ẩn và khóa tài khoản). Dòng chú thích: đổi trạng thái và ghi nhật ký nằm trong một transaction, lỗi thì cả hai cùng bị hủy.

**Lời thoại:** Báo cáo bị giới hạn 20 lần/phút; quy tắc 404 · 422 · 409. Từ người báo cáo thứ ba trở đi bài tự ẩn. Khóa tài khoản thu hồi mọi refresh token, nên access token cũ bị từ chối ngay ở request kế tiếp.

*Nguồn:* Hình 2.8.

*Mã nguồn (dòng):* `Api/UserController.php:168 · Services/AuditLogger.php:17 · Services/ModerationService.php:115, 184 · Api/ModerationController.php:46, 110 · Requests/StoreModerationReportRequest.php:14 · Services/JwtService.php:138`

---

## Slide 13 — DEMO

**Hiển thị:** Luồng nghiệp vụ chính trên hệ thống thật:
1. USER gửi công thức → PENDING
2. Người ngoài mở bài → 404
3. ADMIN từ chối có lý do → USER thấy lý do trong hồ sơ
4. USER gửi bài thứ hai → ADMIN duyệt → lên Cộng đồng
5. Ba báo cáo → tự ẩn; khóa tác giả → token cũ mất hiệu lực
6. ADMIN mở Nhật ký → lọc theo hành động

Dự phòng: chạy local và video demo.

**Lời thoại (chuẩn bị trước):** Gọi trước API trên Render để nó thức dậy (gói miễn phí ngủ, request đầu chậm 30–60 giây). Mở sẵn ba cửa sổ ẩn danh: ADMIN, USER tác giả, khách. Tài khoản demo: xem báo cáo phụ lục A. Kịch bản đầy đủ 11 bước: `docs/scripts.md` mục 3.

---

## Slide 14 — Quyết định kỹ thuật

**Hiển thị (bảng rút gọn từ mục 3.3):**

| Quyết định | Lý do / đánh đổi |
|---|---|
| JWT Bearer thay session + cookie | FE và BE khác domain; không CSRF. Phải tự quản lý thu hồi token |
| Access token trong bộ nhớ, refresh xoay vòng | Giảm rủi ro XSS; ân hạn 60 giây tránh đăng xuất lẫn nhau giữa các tab |
| Máy trạng thái trong `PostStatus` + Service | Quy tắc ở một chỗ; chuyển sai trả 409; chạy trong transaction |
| Từ chối là xóa mềm | Tác giả biết lý do; ban quản trị giữ bằng chứng |
| Unique ở CSDL cho báo cáo | Kiểm tra ở ứng dụng không đủ khi request đồng thời |
| Tính calo ở server | Client không gửi được số liệu sai |
| Ảnh theo thư mục `u{id}` | Chỉ xóa được ảnh của đúng chủ sở hữu |

**Lời thoại:** Các quyết định đều có đánh đổi. Với D2, nhóm đã cân nhắc cookie HttpOnly và từ chối vì hai domain khác nhau khiến cookie bị coi là bên thứ ba.

*Mã nguồn (dòng):* `api/client.ts:54 · Enums/PostStatus.php:21 · Services/JwtService.php:37, 138 · Services/NutritionCalculator.php:14 · Services/CloudinaryImageCleaner.php:21 · migrations/2026_12_05_000001_add_unique_reporter_target_to_moderation_reports_table.php:40`

---

## Slide 15 — Bảo mật cơ bản

**Hiển thị (mười nhóm kiểm soát, bảng 4.5):**
- **Xác thực:** bcrypt 12 vòng; mật khẩu mạnh; giới hạn đăng nhập.
- **Phân quyền:** middleware role/owner + Policy; kiểm tra lại trạng thái tài khoản mỗi request.
- **Dữ liệu đầu vào:** Form Request; MIME và kích thước ảnh; chặn SVG.
- **SQL Injection:** Eloquent và binding; `whereRaw` chỉ dùng `?`.
- **XSS:** React escape; access token không nằm trong localStorage.
- **CSRF:** Bearer header, không dựa cookie; CORS theo origin.
- **Bí mật:** `.env` không commit; secret nằm trong GitHub Secrets.
- **Lỗi an toàn:** `APP_DEBUG=false` → thông báo chung; lỗi upload chỉ ghi log.
- **Lưu vết:** `audit_logs` cho duyệt, ẩn, khóa, đổi vai trò, xóa.
- **Chống lạm dụng:** throttle cho đăng nhập, đăng bài, báo cáo, upload.

**Lời thoại:** Mỗi nhóm có ít nhất một file code hoặc test để kiểm chứng, ví dụ `AuthTest`, `UserManagementTest`, `UploadImageTest`, `PostImageCleanupTest`.

*Mã nguồn (dòng):* `Api/MeController.php:36 · Services/AuditLogger.php:17 · routes/api.php:69 · api/client.ts:54, 95 · config/cors.php:26 · Middleware/JwtAuth.php:21 · Middleware/CheckRole.php:16 · Policies/CommunityPostPolicy.php:19 · Api/UploadController.php:63 · Api/AuthController.php:66`

---

## Slide 16 — Kiểm thử & chất lượng

**Hiển thị:**
- **101** test backend pass (390 assertion, Pest) · **82** test frontend pass (16 tệp, Vitest) · **0** lỗi ESLint (36 cảnh báo) · **12** test case tiêu biểu (TC-01 đến TC-12).
- Lỗi tiêu biểu đã sửa: **L1** bài mới PUBLISHED bỏ qua duyệt; **L5** xóa được ảnh của người khác; **L7** báo cáo trùng khi gửi đồng thời.
- Bài học: CI chỉ chạy trên Pull Request. Commit đẩy thẳng lên `main` không được kiểm tra, nên L1 lọt qua. Biện pháp: bật bảo vệ nhánh `main`.

**Lời thoại:** Số liệu chạy ngày 05/12/2026 trên nhánh `main`. Ma trận test và nhật ký lỗi G1–G5, L1–L10 nằm ở `docs/test-evidence.md`. Nếu có thời gian, chiếu ảnh lần deploy CI thành công.

*Ghi chú:* outline đề xuất thêm ảnh lần deploy thành công; hiện chưa có ảnh trong repo, cần bổ sung trước khi trình bày.

*Mã nguồn (dòng):* `Feature/CommunityModerationTest.php:63, 114, 227 · Feature/AuthTest.php:11 · lib/validation.test.ts:6 · workflows/ci-server.yml:59`

---

## Slide 17 — Triển khai & vận hành

**Hiển thị:** Hình 4.1 (triển khai và CI/CD), kèm:
- Pull Request → CI (Pint, Pest, lint, build).
- Push lên `main` → Vercel (frontend) và Render (API, Docker).
- API → Aiven MySQL 8.4 (SSL) và Cloudinary (ảnh).
- Lưu ý: migration chạy thủ công `php artisan migrate --force`; Render gói miễn phí ngủ; đã áp dụng 19/19 migration trên production.
- Dự phòng: gọi API trước buổi báo cáo; nếu lỗi mạng, chạy local và chiếu video demo.

**Lời thoại:** Frontend tự deploy khi push. Backend build Docker trên Render. Entrypoint không tự chạy migration, nên sau mỗi bản có migration phải chạy lệnh migrate thủ công. Sơ đồ là Hình 4.1 của báo cáo.

*Mã nguồn (dòng):* `workflows/ci-client.yml:38 · workflows/ci-server.yml:59 · workflows/deploy-client.yml:2 · server/docker-entrypoint.sh:22 · server/Dockerfile:2`

---

## Slide 18 — Quản lý dự án & AI

**Hiển thị:**
- *Quản lý dự án:* GitHub Projects, 17 task `[n]`; quy trình nhánh `task/n` → commit → PR → review → hợp nhất. Bốn thành viên đóng góp như nhau (25% mỗi người); Bảo và Quân lập trình chính; Minh Anh và Giáng Trân giữ BA và kiểm thử.
- *AI có kiểm chứng:* công cụ gồm Antigravity (Gemini), Codex, DeepSeek, Copilot, Claude Code. Từ chối 1 đề xuất (AI-32): AI gợi ý cookie HttpOnly, nhóm chọn token trong bộ nhớ. Test bắt 1 lỗi AI (L6): arrow function trong PHP bắt biến theo giá trị.

**Lời thoại:** Số commit phản ánh cách phân vai, không phản ánh tỉ lệ đóng góp; công việc BA và kiểm thử nằm trên issue và tài liệu. Nhật ký đầy đủ: `docs/ai-development-log.md`.

*Mã nguồn (dòng):* `docs/project-board.md · docs/ai-development-log.md · docs/test-evidence.md`

---

## Slide 19 — Kết quả, hạn chế, bài học

**Hiển thị:**
- *Mức đáp ứng:* công nghệ (PHP/Laravel, MySQL, MVC), xác thực và ba vai trò, luồng nghiệp vụ có audit, bảo mật cơ bản, kiểm thử tự động và thủ công, triển khai online với CI/CD — đều **Đạt**.
- *Hạn chế:* chưa sửa được món hệ thống, tác giả chưa tự sửa bài; refresh token còn trong localStorage; quy trình PR chưa đều.
- *Hướng phát triển:* tác giả sửa bài và kháng nghị; gợi ý theo lịch sử ăn uống; chung domain để dùng cookie HttpOnly.
- *Bài học:* ràng buộc quan trọng nên đặt ở CSDL; AI tăng tốc nhưng phải được test; dịch vụ miễn phí cần phương án dự phòng.

**Lời thoại:** Đối chiếu với tiêu chí của hướng dẫn: các yêu cầu về công nghệ, kiến trúc, xác thực, kiểm thử và triển khai đều đạt. Hạn chế được nêu rõ vì giảng viên sẽ hỏi.

---

## Slide 20 — Cảm ơn & Hỏi đáp

**Hiển thị:** Cảm ơn thầy/cô và các bạn! · Hỏi & đáp · Website, Project Hub · Nhóm 200 OK.

**Lời thoại:** Kết thúc. Mở phần hỏi đáp. Các câu hỏi thường gặp: `docs/scripts.md` mục 4 và phần 2 cho từng thành viên.
