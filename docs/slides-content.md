# NỘI DUNG SLIDE VÀ LỜI THOẠI — AnGi (Project chính)

Tệp này là nội dung chi tiết của bộ slide `docs/AnGi-slides.pptx` (17 slide), viết theo dàn ý `docs/slides-outline.md` và số liệu trong `docs/main-project-report.md`. Mỗi slide có phần **nội dung hiển thị** và **lời thoại** (cũng nằm trong phần ghi chú của từng slide trong file .pptx). Thời lượng gợi ý: 15–18 phút, trong đó demo 6–7 phút.

Phân công trình bày và kịch bản demo chi tiết: xem `docs/scripts.md`.

---

## Slide 1 — Tiêu đề

**Hiển thị:** AnGi · *Turning "What should I eat?" into "Let's eat!"* · Ứng dụng web gợi ý món ăn và cộng đồng chia sẻ công thức có kiểm duyệt · Nhóm 200 OK · GVHD: ThS. Tạ Việt Phương · TP. HCM, 2026 · Website và Project Hub.

**Lời thoại:** Chào thầy/cô và các bạn. Nhóm 200 OK xin trình bày AnGi: ứng dụng giúp người dùng quyết định ăn gì, và cộng đồng chia sẻ công thức có kiểm duyệt.

---

## Slide 2 — Từ mini project đến project chính

**Hiển thị:**
- *Giai đoạn 1 · Mini project (08/09 – 10/10/2026):* prototype Next.js 15, gacha, flashcard, Tinder; kho món dạng JSON tĩnh trong frontend; brand guideline, trang Tài liệu, virtual scroll.
- *Giai đoạn 2 · Project chính (21/09 – 06/12/2026):* ba tầng Next.js · Laravel 13 API · MySQL 8.4; frontend không truy cập CSDL; cộng đồng có kiểm duyệt, quản trị, nhật ký kiểm toán; 2.540 món trong CSDL, triển khai trực tuyến.

**Lời thoại:** Giai đoạn 1 chứng minh ý tưởng bằng giao diện và dữ liệu tĩnh. Giai đoạn 2 chuyển sang kiến trúc ba tầng, đưa toàn bộ nghiệp vụ vào backend, và bổ sung luồng kiểm duyệt cộng đồng — phần khó nhất của đề tài.

*Nguồn:* báo cáo mục 3.4, 1.4.

---

## Slide 3 — Bài toán & người dùng

**Hiển thị:**
- "Hôm nay ăn gì?" lặp lại mỗi ngày; phải tính khẩu vị, dị ứng, calo, thời gian, ngân sách.
- Trang công thức không cá nhân hóa; app đếm calo không giúp ra quyết định; cộng đồng công thức cần kiểm duyệt.
- Persona: **Lan** (sinh viên, 20 tuổi) · **Bảo** (văn phòng, 28 tuổi, dị ứng hải sản) · **Cô Mai** (nội trợ, 45 tuổi) · **Minh** (ADMIN).

**Lời thoại:** Ba nhóm người dùng chính: sinh viên cần chọn nhanh, người có dị ứng cần lọc an toàn, người nấu ăn cần chia sẻ. Quản trị viên là người vận hành cộng đồng trong thực tế.

*Nguồn:* báo cáo mục 1.1, 1.5.

---

## Slide 4 — Phạm vi

**Hiển thị:**
- *Khám phá & cá nhân hóa:* kho ~2.500 món, tìm có/không dấu, lọc; Gacha và Tinder; hồ sơ (yêu thích, không thích, dị ứng); nhật ký ăn uống và tổng calo.
- *Cộng đồng có kiểm duyệt:* công thức có ảnh từng bước; duyệt/từ chối kèm lý do; báo cáo → tự ẩn khi ≥ 3 người; bình luận và ảnh Cooksnap.
- *Quản trị:* người dùng, vai trò, trạng thái; món hệ thống, góp ý; dashboard; nhật ký kiểm toán.
- *Ngoài phạm vi:* thanh toán, đặt bàn, chat thời gian thực, bản đồ quán ăn.

**Lời thoại:** Phạm vi bám theo đề cương mục 3. Các mục ngoài phạm vi được nêu rõ. Vai trò gồm Khách, USER, ADMIN; MODERATOR có trong API nhưng không dùng trong vận hành.

*Nguồn:* báo cáo mục 3 (Đề cương), 2.2.

---

## Slide 5 — Kiến trúc

**Hiển thị:** Trình duyệt → Next.js 15 trên Vercel (chỉ giao diện) → Laravel 13 REST API trên Render/Docker (nghiệp vụ, JWT, phân quyền) → MySQL 8.4 trên Aiven (SSL) và Cloudinary (ảnh).
- Ranh giới FE/BE được ép bằng ESLint và bước kiểm tra kiến trúc trong CI.
- Danh tính người gọi lấy từ JWT; server bỏ qua `author_id`, `user_id` do client gửi.

**Lời thoại:** Trình duyệt tải giao diện từ Vercel rồi gọi thẳng API trên Render. CORS chỉ cho phép đúng origin của frontend. MySQL chỉ được truy cập từ Laravel.

*Nguồn:* Hình 2.2, mục 2.3.

---

## Slide 6 — MVC + Service

**Hiển thị:** Middleware (jwt.auth, role, throttle) → Form Request (sai → 422) → Controller → **Service** (ModerationService: máy trạng thái, transaction, audit) → Model (Eloquent) → Resource (không lộ `password_hash`).
- Vì sao tách Service: luồng kiểm duyệt được gọi từ nhiều nơi; đặt quy tắc ở một chỗ.
- `PostStatus::canTransitionTo()` quyết định chuyển trạng thái; chuyển sai → 409.

**Lời thoại:** Đây là MVC của Laravel có thêm tầng Service. Controller mỏng; Service giữ nghiệp vụ dùng chung và phức tạp.

*Nguồn:* mục 2.7.

---

## Slide 7 — ERD theo cơ sở dữ liệu thật

**Hiển thị:** 13 bảng nghiệp vụ, nhóm theo: Người dùng (5), Cộng đồng (4), Món ăn (3), Nhật ký (1). Số liệu production ngày 05/12/2026: 2.540 món; 8.327 dòng định lượng; 135 người dùng; 37 bài viết (32 công khai); 12 báo cáo; 10 dòng audit log.

**Lời thoại:** `moderation_reports` là quan hệ đa hình nên không có khóa ngoại cho `target_id`. Ràng buộc unique `(reporter_id, target_type, target_id)` chặn báo cáo trùng ngay ở CSDL, kể cả khi hai request đồng thời. Số liệu lấy từ production, không phải ước tính.

*Nguồn:* Hình 2.3, mục 2.5.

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

**Lời thoại:** Đây là phần nghiệp vụ trung tâm. Mỗi bước đều có một vai trò rõ ràng và được ghi nhật ký. Hình 2.4–2.6 trong báo cáo có sơ đồ luồng, sơ đồ trạng thái bài và trạng thái báo cáo.

*Nguồn:* mục 2.6 (bước 1–7).

---

## Slide 9 — Một request đi qua hệ thống

**Hiển thị:**
- *Gửi và duyệt:* POST `/posts` → JWT (sai → 401) → Form Request (sai → 422) → INSERT PENDING + audit → POST `/approve` → role (USER → 403) → transaction: PUBLISHED, `post_count` +1, audit.
- *Báo cáo và tự ẩn:* POST `/reports` → throttle → kiểm tra quy tắc (404 · 422 · 409) → INSERT report, đếm người báo cáo khác nhau → ≥ 3 người: HIDDEN + audit → `auto_hidden: true`.

**Lời thoại:** Mỗi lớp kiểm tra một việc và trả đúng mã HTTP. Người gọi không bao giờ tự gửi `author_id`; danh tính luôn lấy từ token.

*Nguồn:* Hình 2.7, 2.8 (sequence diagram).

---

## Slide 10 — DEMO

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

## Slide 11 — Quyết định kỹ thuật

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

---

## Slide 12 — Bảo mật cơ bản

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

---

## Slide 13 — Kiểm thử & chất lượng

**Hiển thị:**
- **101** test backend pass (390 assertion, Pest) · **82** test frontend pass (16 tệp, Vitest) · **0** lỗi ESLint (36 cảnh báo) · **12** test case tiêu biểu (TC-01 đến TC-12).
- Lỗi tiêu biểu đã sửa: **L1** bài mới PUBLISHED bỏ qua duyệt; **L5** xóa được ảnh của người khác; **L7** báo cáo trùng khi gửi đồng thời.
- Bài học: CI chỉ chạy trên Pull Request. Commit đẩy thẳng lên `main` không được kiểm tra, nên L1 lọt qua. Biện pháp: bật bảo vệ nhánh `main`.

**Lời thoại:** Số liệu chạy ngày 05/12/2026 trên nhánh `main`. Ma trận test và nhật ký lỗi G1–G5, L1–L10 nằm ở `docs/test-evidence.md`. Nếu có thời gian, chiếu ảnh lần deploy CI thành công.

*Ghi chú:* outline đề xuất thêm ảnh lần deploy thành công; hiện chưa có ảnh trong repo, cần bổ sung trước khi trình bày.

---

## Slide 14 — Triển khai & vận hành

**Hiển thị:**
- Pull Request → CI (Pint, Pest, lint, build).
- Push lên `main` → Vercel (frontend) và Render (API, Docker).
- API → Aiven MySQL 8.4 (SSL) và Cloudinary (ảnh).
- Lưu ý: migration chạy thủ công `php artisan migrate --force`; Render gói miễn phí ngủ; đã áp dụng 19/19 migration trên production.
- Dự phòng: gọi API trước buổi báo cáo; nếu lỗi mạng, chạy local và chiếu video demo.

**Lời thoại:** Frontend tự deploy khi push. Backend build Docker trên Render. Entrypoint không tự chạy migration, nên sau mỗi bản có migration phải chạy lệnh migrate thủ công. Đây là Hình 4.1 của báo cáo.

---

## Slide 15 — Quản lý dự án & AI

**Hiển thị:**
- *Quản lý dự án:* GitHub Projects, 17 task `[n]`; quy trình nhánh `task/n` → commit → PR → review → hợp nhất. Bốn thành viên đóng góp như nhau (25% mỗi người); Bảo và Quân lập trình chính; Minh Anh và Giáng Trân giữ BA và kiểm thử.
- *AI có kiểm chứng:* công cụ gồm Antigravity (Gemini), Codex, DeepSeek, Copilot, Claude Code. Từ chối 1 đề xuất (AI-32): AI gợi ý cookie HttpOnly, nhóm chọn token trong bộ nhớ. Test bắt 1 lỗi AI (L6): arrow function trong PHP bắt biến theo giá trị.

**Lời thoại:** Số commit phản ánh cách phân vai, không phản ánh tỉ lệ đóng góp; công việc BA và kiểm thử nằm trên issue và tài liệu. Nhật ký đầy đủ: `docs/ai-development-log.md`.

---

## Slide 16 — Kết quả, hạn chế, bài học

**Hiển thị:**
- *Mức đáp ứng:* công nghệ (PHP/Laravel, MySQL, MVC), xác thực và ba vai trò, luồng nghiệp vụ có audit, bảo mật cơ bản, kiểm thử tự động và thủ công, triển khai online với CI/CD — đều **Đạt**.
- *Hạn chế:* chưa sửa được món hệ thống, tác giả chưa tự sửa bài; refresh token còn trong localStorage; quy trình PR chưa đều.
- *Hướng phát triển:* tác giả sửa bài và kháng nghị; gợi ý theo lịch sử ăn uống; chung domain để dùng cookie HttpOnly.
- *Bài học:* ràng buộc quan trọng nên đặt ở CSDL; AI tăng tốc nhưng phải được test; dịch vụ miễn phí cần phương án dự phòng.

**Lời thoại:** Đối chiếu với tiêu chí của hướng dẫn: các yêu cầu về công nghệ, kiến trúc, xác thực, kiểm thử và triển khai đều đạt. Hạn chế được nêu rõ vì giảng viên sẽ hỏi.

---

## Slide 17 — Cảm ơn & Hỏi đáp

**Hiển thị:** Cảm ơn thầy/cô và các bạn! · Hỏi & đáp · Website, Project Hub · Nhóm 200 OK.

**Lời thoại:** Kết thúc. Mở phần hỏi đáp. Các câu hỏi thường gặp: `docs/scripts.md` mục 4 và phần 2 cho từng thành viên.
