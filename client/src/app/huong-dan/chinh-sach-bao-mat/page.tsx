import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";

export const metadata: Metadata = {
  title: "Chính Sách Bảo Mật | Ăn gì?",
  description: "Chính sách bảo mật dữ liệu và bảo vệ quyền riêng tư người dùng tại Ăn gì?.",
};

const SECTIONS = [
  {
    num: "01",
    title: "Thông tin chúng tôi thu thập",
    body: "Khi bạn tạo tài khoản, chúng tôi chỉ thu thập các thông tin cơ bản gồm tên đăng nhập, địa chỉ email, mật khẩu đã mã hóa một chiều cùng các tùy chọn cá nhân hóa như nguyên liệu dị ứng, món yêu thích và nhật ký bữa ăn mà bạn chủ động lưu.",
  },
  {
    num: "02",
    title: "Mục đích sử dụng dữ liệu",
    bullets: [
      "Xác thực phiên đăng nhập an toàn thông qua chuẩn JWT (JSON Web Token).",
      "Cá nhân hóa trải nghiệm gợi ý bữa ăn (tự động loại trừ món gây dị ứng, lưu món yêu thích và lịch sử ăn uống).",
      "Tính toán tổng năng lượng và dinh dưỡng cho riêng cá nhân bạn xem.",
      "Tuyệt đối không chia sẻ hoặc bán dữ liệu cá nhân của người dùng cho bên thứ ba.",
    ],
  },
  {
    num: "03",
    title: "Quyền kiểm soát dữ liệu của bạn",
    body: "Bạn có toàn quyền chỉnh sửa thông tin cá nhân, cập nhật mật khẩu, quản lý danh sách dị ứng, xóa lịch sử nhật ký hoặc yêu cầu xóa hoàn toàn tài khoản bất kỳ lúc nào trong trang Hồ sơ cá nhân.",
  },
  {
    num: "04",
    title: "Bảo mật kết nối và lưu trữ",
    body: "Mọi kết nối giữa trình duyệt của bạn và máy chủ Ăn gì? đều được bảo vệ qua giao thức HTTPS với mật khẩu băm an toàn, đồng thời tự động thu hồi phiên đăng nhập khi bạn đổi mật khẩu.",
  },
];

export default function PrivacyPolicyPage() {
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
        <p className="text-xs font-semibold text-primary">Quyền riêng tư & Bảo mật</p>
        <h1 className="font-heading text-2xl sm:text-4xl font-semibold text-foreground tracking-tight leading-tight">
          Chính sách <span className="text-primary">bảo mật thông tin</span>
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl">
          Chúng tôi coi trọng việc bảo vệ dữ liệu cá nhân của bạn. Tài liệu này giải thích rõ cách Ăn gì? thu thập, sử dụng và bảo vệ thông tin người dùng.
        </p>
      </header>

      <div className="bg-card rounded-2xl border border-border divide-y divide-border">
        {SECTIONS.map((sec) => (
          <section key={sec.num} className="p-5 sm:p-7 flex flex-col sm:flex-row gap-3 sm:gap-6">
            <span className="font-heading text-xl font-semibold text-primary/80 tabular-nums shrink-0 sm:w-10">
              {sec.num}
            </span>
            <div className="space-y-2.5 flex-1">
              <h2 className="font-heading text-lg font-semibold text-foreground">{sec.title}</h2>
              {sec.body && (
                <p className="text-sm text-muted-foreground leading-relaxed">{sec.body}</p>
              )}
              {sec.bullets && (
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground leading-relaxed">
                  {sec.bullets.map((item, idx) => (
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
