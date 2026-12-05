import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHouse } from "@fortawesome/free-solid-svg-icons";

export default function NotFound() {
  return (
    <div className="container mx-auto flex min-h-[65vh] flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-xs font-semibold text-primary">Lỗi 404</p>
      <h1 className="font-heading mt-2 text-6xl sm:text-8xl font-semibold text-foreground tracking-tight tabular-nums">
        404
      </h1>
      <p className="font-heading mt-4 text-xl sm:text-2xl font-semibold text-foreground">
        Không tìm thấy trang yêu cầu
      </p>
      <p className="mt-2 text-sm text-muted-foreground max-w-sm leading-relaxed">
        Trang bạn đang tìm kiếm không tồn tại hoặc đã được di chuyển sang địa chỉ khác.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 h-10 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
      >
        <FontAwesomeIcon icon={faHouse} className="text-xs" />
        <span>Trở về trang chủ</span>
      </Link>
    </div>
  );
}
