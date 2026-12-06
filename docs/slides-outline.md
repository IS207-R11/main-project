# DÀN Ý SLIDE TRÌNH BÀY — AnGi (Project chính)

Theo sản phẩm nộp số 2 của hướng dẫn, slide tập trung vào **bài toán, thiết kế, luồng nghiệp vụ, các quyết định kỹ thuật, demo và bài học rút ra**, không duyệt lần lượt từng màn hình. Dùng bảng màu brand guideline của giai đoạn 1 (`#0e1423` `#da4d2e` `#f2ac09` `#95e738`) và font đang dùng trên website (tiêu đề Lora, nội dung Be Vietnam Pro) để slide đồng bộ với sản phẩm.

Tổng cộng 21 slide cho 15–18 phút (bốn slide sơ đồ 10–13 lướt nhanh); phân công người trình bày xem `docs/scripts.md`.

| # | Tiêu đề | Nội dung chính | Hình/sơ đồ |
|---|---|---|---|
| 1 | AnGi — Turning "What should I eat?" into "Let's eat!" | Tên đề tài, nhóm 200 OK, GVHD, link website, repo, Project Hub | Logo |
| 2 | Từ mini project đến project chính | Giai đoạn 1: prototype Next.js, JSON tĩnh. Giai đoạn 2: ba tầng, Laravel + MySQL, cộng đồng có kiểm duyệt | Dòng thời gian 2 giai đoạn |
| 3 | Bài toán & người dùng | Nghịch lý lựa chọn; 3 persona (sinh viên, người dị ứng, người nội trợ) + MOD/ADMIN | Persona |
| 4 | Phạm vi | Khám phá & cá nhân hóa; cộng đồng có kiểm duyệt; quản trị. Ngoài phạm vi: thanh toán, đặt bàn, chat | |
| 5 | Sơ đồ use case | Bốn tác nhân; MODERATOR kế thừa USER, ADMIN kế thừa MODERATOR | Hình 2.1 (`docs/charts/UC-diag.png`) |
| 6 | Kiến trúc | Trình duyệt → Next.js (chỉ UI) → Laravel API → MySQL / Cloudinary; ranh giới FE/BE được ép buộc bằng ESLint và CI | Hình 2.2 |
| 7 | MVC + Service | Middleware → Form Request → Controller → Service → Model → Resource | Sơ đồ lớp rút gọn |
| 8 | ERD (theo CSDL thật) | 13 bảng nghiệp vụ; bài viết – báo cáo (đa hình) – nhật ký; món – nguyên liệu – dị ứng; quy mô dữ liệu thực tế | Hình 2.3 |
| 9 | **Luồng nghiệp vụ chính** | Gửi công thức → chờ duyệt → ADMIN duyệt/từ chối → công khai → báo cáo vi phạm → ADMIN xử lý → nhật ký thao tác | Chuỗi 6 bước (chevron) |
| 10 | Activity diagram | Luồng chính chia làn USER · Hệ thống · ADMIN; điểm quyết định và nhánh kết thúc | Hình 2.4 |
| 11 | Sơ đồ trạng thái | Trạng thái bài viết và báo cáo vi phạm | Hình 2.5, 2.6 |
| 12 | Sơ đồ tuần tự (1/2) | Gửi công thức và duyệt | Hình 2.7 |
| 13 | Sơ đồ tuần tự (2/2) | Báo cáo vi phạm, tự ẩn, khóa tài khoản | Hình 2.8 |
| 14 | **DEMO** | Theo kịch bản `docs/scripts.md` mục 3 | Chuyển sang trình duyệt |
| 15 | Quyết định kỹ thuật | JWT + Bearer (không CSRF); token trong bộ nhớ + xoay vòng; xóa mềm khi từ chối; unique ở CSDL; ảnh theo chủ sở hữu | Bảng 3.3 rút gọn |
| 16 | Bảo mật cơ bản | 9 nhóm kiểm soát của mục 3.7 và minh chứng | Bảng 4.5 rút gọn |
| 17 | Kiểm thử & chất lượng | 101 test BE + 82 test FE, ma trận H/K/B/P/S; kiểm tra trên production; nhật ký lỗi (G1–G5 giai đoạn 1; L1–L10 giai đoạn 2); bài học về CI chỉ chạy trên PR | Bảng kết quả test, ảnh lần deploy thành công |
| 18 | Triển khai & vận hành | Render (Docker) + Aiven + Cloudinary + Vercel; CI/CD; phương án dự phòng | Hình 4.1 |
| 19 | Quản lý dự án & AI | GitHub Projects, task `[n]`, nhánh `task/n`, PR; AI log: 1 lần từ chối, 1 lỗi AI bị test bắt | Ảnh board, bảng AI |
| 20 | Kết quả, hạn chế, bài học | Bảng mức đáp ứng; hạn chế trung thực; hướng phát triển | |
| 21 | Cảm ơn & Hỏi đáp | | |

Lưu ý khi làm slide:

- Mỗi slide một ý chính, chữ ≥ 24pt, ưu tiên sơ đồ hơn ảnh chụp màn hình.
- Sơ đồ dùng ảnh tĩnh trong `docs/charts` (cùng ảnh với báo cáo; nguồn vẽ lại xem `docs/charts/README.md`).
- Chuẩn bị slide dự phòng chứa ảnh hoặc video demo, phòng khi mạng hoặc dịch vụ gặp sự cố.
