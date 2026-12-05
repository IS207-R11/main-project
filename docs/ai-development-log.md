# AI DEVELOPMENT LOG — AnGi (Project chính)

Tài liệu đáp ứng sản phẩm nộp số 7 (Nhật ký sử dụng AI) của hướng dẫn đồ án. Theo hướng dẫn, nhật ký không ghi toàn bộ quá trình mà chỉ chọn **các tương tác tiêu biểu có ảnh hưởng đáng kể** đến thiết kế, cài đặt, sửa lỗi, kiểm thử hoặc quyết định kỹ thuật, kèm cách nhóm kiểm tra và xác minh kết quả.

- Nhật ký giai đoạn 1 (Mini project): Chương III–IV của `docs/mini-project-report.pdf` (Task 5, 6, 7, 8, 11 và phần so sánh Antigravity với Codex).
- Bảng dùng chung của nhóm: https://docs.google.com/spreadsheets/d/1_dhonxOWYwtZzrMul-CZLUVHF_ugS8mhjT0MyjV023Q (được nhắc trong issue [5] của mini-project).

> Các dòng có `⟨cần bổ sung⟩` là tương tác mà nhóm cần tự điền từ bảng dùng chung. Repo chỉ cho thấy công cụ AI đã được cấu hình, không cho thấy nội dung các lần prompt.

---

## 1. Công cụ AI đã sử dụng

| Công cụ | Dùng cho | Bằng chứng trong repo |
|---|---|---|
| Antigravity IDE (Gemini) | Sinh và chỉnh giao diện, cấu hình deploy, kiểm thử (giai đoạn 1 và 2) | Báo cáo mini project; `server/boost.json` (`"agents": ["antigravity"]`) |
| Codex | So sánh chất lượng giao diện ở task [11] | Nhánh `task/11/codex` của mini-project |
| DeepSeek | Hướng dẫn task [8] (trang Tài liệu) | Báo cáo mini project |
| GitHub Copilot (code review, custom agents) | Review PR tự động; các agent "impeccable" rà soát UI | PR #2 mini-project; `.github/agents/`, `.github/skills/impeccable` |
| Laravel Boost (guidelines + skills cho agent) | Ép agent viết theo quy ước Laravel, Pest, Pint | `server/AGENTS.md`, `server/.agents/skills/*` |
| shadcn/ui skill | Ép agent dùng đúng component của design system | `client/.agents/skills/shadcn` |
| Claude Code (Claude Opus) | Rà soát theo tiêu chí đồ án, sửa luồng nghiệp vụ, gia cố bảo mật, viết tài liệu | Commit `3232fa2` và các tệp trong `docs/` |

Nguyên tắc chung của nhóm (kế thừa giai đoạn 1): mỗi prompt có đủ 5 phần **Ngữ cảnh – Vấn đề – Quy tắc – Tài liệu tham khảo – Yêu cầu kiểm thử**. Mọi kết quả của AI phải qua kiểm thử tự động và kiểm tra thủ công trước khi hợp nhất.

---

## 2. Nhật ký tương tác tiêu biểu (giai đoạn 2)

| ID | Công cụ | Nhiệm vụ | Đầu vào (prompt, tệp) | Kết quả của AI | Quyết định của nhóm | Quy trình kiểm tra | Ghi chú |
|---|---|---|---|---|---|---|---|
| AI-12 | Antigravity IDE | [12] Dựng server, sửa lỗi CORS khi deploy Render | Lệnh curl tới `/api/` trên Render báo *Failed to fetch* (CORS) | Xác định nguyên nhân (Apache chuyển hướng dấu "/" sau proxy; thiếu route `/api` trong cấu hình CORS), đề xuất sửa cấu hình | Chấp nhận | Xóa cache, gọi lại API qua Swagger và curl | Đã ghi ở báo cáo mini project (task 11, phần Server); commit `78c3868` |
| AI-13 | Antigravity IDE | Chính sách mật khẩu mạnh ở FE và BE | "Bổ sung validate mật khẩu: ≥ 8 ký tự, có hoa, thường, số, ký tự đặc biệt" | Rule `Password::min(8)->letters()->mixedCase()->numbers()->symbols()` + `lib/validation.ts` | Chấp nhận | Tạo tài khoản qua Swagger và giao diện; test `sign up validates input`, `validation.test.ts` | Ghi trong báo cáo mini project (Chương III) |
| AI-14 | Antigravity IDE | [14] Viết test hệ thống | "Kiểm thử client bằng Vitest, server bằng PHPUnit; coverage ≥ 80%, tập trung tư duy sai của user" | Bộ test theo ma trận (Testing Matrix), có nhóm "tư duy sai của user" | Chấp nhận, bổ sung dần | Chạy `npm test`, `php artisan test`, xem log | Ghi trong báo cáo mini project (Chương III); tên test FE có tiền tố "Tư duy sai" là dấu vết của prompt này |
| AI-20 | ⟨cần bổ sung⟩ | Tái cấu trúc sang Laravel API, bỏ truy cập CSDL ở FE (`0d92b3e` *Refactor system*) | | | | | |
| AI-21 | ⟨cần bổ sung⟩ | Luồng admin duyệt món cộng đồng, đồng bộ ảnh, modal xác nhận shadcn (`75d14b8`) | | | | | |
| AI-22 | ⟨cần bổ sung⟩ | Sửa lỗ hổng bảo mật (`f43dc07` *Fix security issues*) | | | | | |
| AI-30 | Claude Code | Rà soát mức đáp ứng `report-requirement.md` | "Kiểm tra đồ án đã đạt tiêu chuẩn của report-requirement.md chưa, khoảng bao nhiêu %, còn vấn đề gì tiềm ẩn" + toàn bộ repo | Bảng đánh giá từng mục (code khoảng 80%), chạy test và phát hiện **2 test fail + Pint fail** (các commit đẩy thẳng lên `main` nên CI, vốn chỉ chạy trên PR, không bắt được), danh sách 12 vấn đề xếp theo mức độ | Chấp nhận phần lớn. Ưu tiên luồng duyệt bài và bảo mật trước; các hạn chế còn lại đưa vào báo cáo | Nhóm chạy lại `php artisan test`, `pint --test`, xác nhận cùng kết quả | Ngày 05/12/2026 |
| AI-31 | Claude Code | Sửa luồng nghiệp vụ chính | Kế hoạch đã duyệt; AI hỏi 2 câu: (1) từ chối nên xóa cứng hay xóa mềm, (2) lưu token kiểu nào | Bài của USER về PENDING; từ chối thành xóa mềm; ẩn/sửa bài chuyển vào `ModerationService` có audit | **Chọn xóa mềm** để tác giả thấy lý do (UI hồ sơ đã có chỗ hiển thị) | 2 test cũ pass; thêm 7 test mới; kiểm tra thủ công kịch bản M1–M14 | Commit `3232fa2` |
| AI-32 | Claude Code | Lưu và xoay vòng token | Câu hỏi: dùng cookie HttpOnly hay giữ trong bộ nhớ? | Phân tích: FE (Vercel) và BE (Render) khác domain, nên cookie HttpOnly thành cookie bên thứ ba, dễ bị Safari/Chrome chặn | **Chọn** giữ access token trong bộ nhớ + xoay vòng refresh token (ân hạn 60 giây); **từ chối** phương án cookie vì rủi ro người dùng bị đăng xuất liên tục | Test `refreshing rotates the refresh token…`; thủ công: F5 vẫn đăng nhập, localStorage không có `auth_token` | Chấp nhận rủi ro còn lại: refresh token vẫn ở localStorage |
| AI-33 | Claude Code | Vá lỗ hổng xóa ảnh của người khác | Phát hiện ở AI-30 | Thư mục ảnh theo người dùng `foods/u{id}`; `CloudinaryImageCleaner` chỉ xóa ảnh của chủ sở hữu | Chấp nhận | **Test mới phát hiện lỗi trong chính mã AI viết:** arrow function `fn` trong PHP bắt biến theo giá trị nên ảnh Cooksnap không được dọn. Đã sửa bằng `foreach` trước khi commit | Ví dụ điển hình cho "không tin kết quả AI khi chưa có test" |
| AI-34 | Claude Code | Chống báo cáo trùng khi gửi đồng thời; ẩn chi tiết lỗi upload | Phát hiện ở AI-30 | Migration unique (dọn bản trùng trước), bắt `UniqueConstraintViolationException`; upload chỉ ghi log và trả thông báo chung | Chấp nhận | Test `the database rejects a duplicate report…`; `migrate:fresh --seed` | |
| AI-35 | Claude Code | Viết tài liệu nộp | GitHub issues/PR/commit của 2 repo, `mini-project-report.pdf`, mã nguồn | Bản nháp báo cáo, minh chứng kiểm thử, AI log, kịch bản trình bày, README | Nhóm rà soát từng chương, điền các mục `⟨cần bổ sung⟩` | Đối chiếu số liệu với lệnh chạy thật (số test, số commit, URL) | AI tự đánh dấu những gì không xác minh được |

---

## 3. Trường hợp đầu ra AI được đánh giá có chủ đích

### Trường hợp A: chấp nhận có điều chỉnh — luồng duyệt bài (AI-31)

- **Đầu ra ban đầu:** AI đề xuất hai phương án khi quản trị viên từ chối bài: giữ xóa cứng như mã hiện tại, hoặc xóa mềm.
- **Đánh giá của nhóm:** xóa cứng làm mất lý do từ chối. Trang hồ sơ đã có chỗ hiển thị "Lý do" cho bài `DELETED` nhưng không bao giờ có dữ liệu. Ngoài ra, trạng thái `DELETED` trong máy trạng thái chưa bao giờ thật sự được lưu.
- **Quyết định:** chọn xóa mềm. Bài bị tác giả tự xóa vẫn xóa vĩnh viễn để tôn trọng quyền xóa dữ liệu.

### Trường hợp B: từ chối đề xuất — cookie HttpOnly (AI-32)

- Cookie HttpOnly an toàn hơn trước XSS, nhưng với kiến trúc hai domain (Vercel và Render) thì có rủi ro vận hành lớn. Nhóm từ chối và chọn phương án trung gian, ghi rõ rủi ro còn lại trong báo cáo (Chương 6.4).

### Trường hợp C: phát hiện lỗi trong mã AI sinh ra (AI-33)

- AI viết `->each(fn ($c) => $this->addCommentPhotos($imagesByOwner, $c))`. Trong PHP, arrow function bắt biến theo **giá trị**, nên mảng truyền tham chiếu không được cập nhật.
- Test `deleting a post only removes images uploaded by their owners` fail với thông báo *Found unexpected file … cooksnap.jpg*. Mã được sửa và test pass trước khi commit.
- **Bài học:** với mã do AI sinh, test phải kiểm tra đúng hành vi mong muốn (ảnh nào phải còn, ảnh nào phải mất), không chỉ kiểm tra "không lỗi".

---

## 4. Quy trình kiểm soát AI

1. **Prompt có cấu trúc** (5 thành phần) và có tệp quy ước cho agent (`AGENTS.md`, skills), để AI theo đúng chuẩn Laravel/shadcn của dự án.
2. **Không hợp nhất mã AI khi chưa chạy:** `php artisan test`, `vendor/bin/pint --test` (BE); `npm run lint`, `npm test`, `npm run build` (FE). CI chạy lại trên GitHub.
3. **Kiểm tra thủ công** trên trình duyệt, Swagger hoặc curl với các tài khoản thuộc từng vai trò.
4. **Quyết định thiết kế thuộc về nhóm:** khi có nhiều phương án, AI phải trình bày đánh đổi để nhóm chọn (ví dụ AI-31, AI-32).
5. **Bảo mật bí mật:** không đưa API key hoặc mật khẩu thật vào prompt, tài liệu hay mã (quy tắc từ task [8] giai đoạn 1).
6. **Thành viên phải giải thích được** phần mã có AI hỗ trợ mà mình khai báo (xem câu hỏi ôn tập trong `docs/scripts.md`).
