import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { ResourcesExplorer } from "@/components/resources/ResourcesExplorer";

export const metadata: Metadata = {
  title: "Kho Tàng Món Ăn | Ăn gì?",
  description:
    "Khám phá danh mục thẻ bài ẩm thực phong phú với đầy đủ hình ảnh, nguyên liệu và thông số",
};

export default function ResourcesPage() {
  return (
    <div className="min-h-[calc(100vh-4rem)] pb-20 transition-colors duration-300 overflow-x-clip">
      {/* Editorial Page Header */}
      <section className="border-b border-border bg-card/75 backdrop-blur-sm py-10 px-4 sm:px-6">
        <div className="container mx-auto max-w-6xl space-y-2.5">
          <p className="text-xs font-semibold text-primary">Thư viện món ăn chuẩn vị</p>
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold tracking-tight text-foreground">
            Kho tàng <span className="text-primary">món ăn</span>
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl leading-relaxed">
            Tìm kiếm theo tên món, nguyên liệu hoặc mục tiêu dinh dưỡng. Mọi món chứa thành phần bạn dị ứng đều được tự động lọc bỏ.
          </p>
        </div>
      </section>

      <div className="container mx-auto max-w-6xl px-4 sm:px-6 pt-8">
        <Suspense
          fallback={
            <div className="space-y-6 min-h-[calc(100vh-14rem)]">
              <Skeleton className="h-28 w-full rounded-xl" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="w-full h-80 rounded-xl" />
                ))}
              </div>
            </div>
          }
        >
          <ResourcesExplorer />
        </Suspense>
      </div>
    </div>
  );
}
