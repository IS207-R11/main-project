import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";

export const metadata: Metadata = {
  title: "Điều Khoản Sử Dụng | Ăn gì?",
  description: "Điều khoản sử dụng dịch vụ và nền tảng gợi ý ẩm thực Ăn gì?.",
};

const SECTIONS = [
  {
    num: "01",
    title: "Mối quan hệ giữa bạn và Ăn gì?",
    body: "Các điều khoản này định hình mối quan hệ giữa bạn và nền tảng Ăn gì?. Chúng tôi cung cấp kho công thức chuẩn vị Việt, công cụ gợi ý bữa ăn (Tinder & Gacha), lọc nguyên liệu dị ứng và nhật ký ăn uống. Khi sử dụng dịch vụ, bạn cam kết sử dụng đúng mục đích và có trách nhiệm.",
  },
  {
    num: "02",
    title: "Tôn trọng cộng đồng & hành vi bị cấm",
    body: "Bạn không được sử dụng nền tảng để quấy rối, đăng tải nội dung sai lệch/độc hại, vi phạm quyền sở hữu trí tuệ hoặc can thiệp trái phép vào hệ thống kỹ thuật của Ăn gì? (bao gồm spam API hoặc khai thác lỗ hổng).",
  },
  {
    num: "03",
    title: "Nội dung do người dùng đóng góp",
    body: "Bạn giữ quyền tác giả đối với công thức, mô tả và hình ảnh bạn tải lên. Khi đăng vào Cộng đồng Bếp Việt, bạn đồng ý cho phép Ăn gì? hiển thị và lưu trữ nội dung đó để phục vụ thành viên khác tham khảo.",
  },
  {
    num: "04",
    title: "Giới hạn trách nhiệm",
    body: "Các chỉ số calo, dinh dưỡng và gợi ý món ăn được tính toán dựa trên dữ liệu tham khảo chuẩn hóa nhằm hỗ trợ bữa cơm hằng ngày, không thay thế tư vấn y tế chuyên sâu.",
  },
];

export default function TermsOfServicePage() {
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
        <p className="text-xs font-semibold text-primary">Pháp lý & Quy định</p>
        <h1 className="font-heading text-2xl sm:text-4xl font-semibold text-foreground tracking-tight leading-tight">
          Điều khoản <span className="text-primary">sử dụng</span>
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl">
          Chào mừng bạn đến với Ăn gì?. Bằng việc truy cập hoặc sử dụng ứng dụng, bạn đồng ý tuân thủ các nguyên tắc dưới đây.
        </p>
      </header>

      <div className="bg-card rounded-2xl border border-border divide-y divide-border">
        {SECTIONS.map((sec) => (
          <section key={sec.num} className="p-5 sm:p-7 flex flex-col sm:flex-row gap-3 sm:gap-6">
            <span className="font-heading text-xl font-semibold text-primary/80 tabular-nums shrink-0 sm:w-10">
              {sec.num}
            </span>
            <div className="space-y-2 flex-1">
              <h2 className="font-heading text-lg font-semibold text-foreground">{sec.title}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{sec.body}</p>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
