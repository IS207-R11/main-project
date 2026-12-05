import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";

export const metadata: Metadata = {
  title: "Quy Định Đóng Góp | Ăn gì?",
  description: "Quy định về đóng góp công thức và ảnh thành phẩm vào Cộng đồng Bếp Việt.",
};

const RULES = [
  {
    num: "01",
    title: "Tiêu chuẩn tên món & nội dung công thức",
    bullets: [
      "Viết đúng chính tả tiếng Việt có dấu rõ ràng (ví dụ: “Phở bò tái nạm”, “Sườn xào chua ngọt”).",
      "Liệt kê rõ nguyên liệu kèm định lượng và các bước nấu cụ thể để thành viên khác dễ thực hiện theo.",
      "Không chèn nội dung quảng cáo, đường dẫn rác hoặc từ ngữ phản cảm.",
    ],
  },
  {
    num: "02",
    title: "Yêu cầu về hình ảnh tải lên",
    bullets: [
      "Ưu tiên ảnh chụp món ăn thật, rõ nét, sáng sủa và sạch sẽ.",
      "Hỗ trợ định dạng JPEG, PNG, WEBP, GIF, AVIF với dung lượng tối đa 5MB mỗi ảnh.",
      "Không tải lên hình ảnh phản cảm, bạo lực hoặc vi phạm bản quyền.",
    ],
  },
  {
    num: "03",
    title: "Cơ chế xuất bản & hậu kiểm cộng đồng",
    body: "Mọi công thức mới đăng lên Cộng đồng Bếp Việt sẽ được xuất bản ngay lập tức để mọi người cùng xem và chia sẻ ảnh thành phẩm. Nếu bài viết nhận báo cáo vi phạm tiêu chuẩn cộng đồng, hệ thống sẽ tự động tạm ẩn để quản trị viên xem xét, chỉnh sửa hoặc xóa bỏ.",
  },
  {
    num: "04",
    title: "Chế tài xử lý vi phạm",
    body: "Các tài khoản cố tình spam, đăng nội dung độc hại hoặc tái phạm nhiều lần sẽ bị xóa bài viết vi phạm và có thể bị khóa tài khoản theo quyết định của Ban quản trị.",
    highlight: true,
  },
];

export default function ContributionRulesPage() {
  return (
    <div className="container mx-auto max-w-3xl px-4 sm:px-6 py-10 pb-20 space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <FontAwesomeIcon icon={faArrowLeft} className="text-[11px]" />
        <span>Quay lại trang chủ</span>
      </Link>

      <header className="space-y-3 pb-6 border-b border-border">
        <p className="text-xs font-semibold text-primary">Hướng dẫn Cộng đồng Bếp Việt</p>
        <h1 className="font-heading text-2xl sm:text-4xl font-semibold text-foreground tracking-tight leading-tight">
          Quy định <span className="text-primary">đóng góp công thức</span>
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl">
          Nhằm xây dựng kho công thức phong phú, chuẩn xác và văn minh, thành viên khi chia sẻ món ăn vui lòng tuân thủ các quy chuẩn dưới đây.
        </p>
      </header>

      <div className="bg-card rounded-2xl border border-border divide-y divide-border">
        {RULES.map((rule) => (
          <section
            key={rule.num}
            className={`p-5 sm:p-7 flex flex-col sm:flex-row gap-3 sm:gap-6 ${
              rule.highlight ? "border-l-4 border-l-amber-500" : ""
            }`}
          >
            <span className="font-heading text-xl font-semibold text-primary/80 tabular-nums shrink-0 sm:w-10">
              {rule.num}
            </span>
            <div className="space-y-2.5 flex-1">
              <h2 className="font-heading text-lg font-semibold text-foreground">{rule.title}</h2>
              {rule.body && (
                <p className="text-sm text-muted-foreground leading-relaxed">{rule.body}</p>
              )}
              {rule.bullets && (
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground leading-relaxed">
                  {rule.bullets.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
