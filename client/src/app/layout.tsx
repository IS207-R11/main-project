import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Lora } from "next/font/google";
import "@fortawesome/fontawesome-svg-core/styles.css";
import { config } from "@fortawesome/fontawesome-svg-core";
config.autoAddCss = false;

import "@/index.css";
import { AppProviders } from "@/components/providers/AppProviders";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  variable: "--font-sans",
  display: "swap",
  fallback: ["system-ui", "-apple-system", "sans-serif"],
  weight: ["400", "500", "600", "700"],
});

const lora = Lora({
  subsets: ["latin", "vietnamese"],
  variable: "--font-heading",
  display: "swap",
  fallback: ["Georgia", "serif"],
  weight: ["500", "600", "700"],
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF7F2" },
    { media: "(prefers-color-scheme: dark)", color: "#141210" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: {
    default: "Ăn gì? - Khám Phá & Gợi Ý Ẩm Thực Thông Minh",
    template: "%s | Ăn gì?",
  },
  description:
    "ĂN GÌ? bắt đầu từ một câu hỏi rất quen thuộc: “Hôm nay ăn gì?” Một câu hỏi nhỏ nhưng đôi khi lại khiến chúng ta mất rất nhiều thời gian để lựa chọn. ĂN GÌ? ra đời để biến những phút phân vân ấy thành một hành trình khám phá đầy thú vị.",
  keywords: [
    "Ăn gì",
    "hôm nay ăn gì",
    "gợi ý món ăn",
    "gacha ẩm thực",
    "thực đơn hàng ngày",
    "món ngon mỗi ngày",
  ],
  authors: [{ name: "Ăn gì? Team" }],
  creator: "Ăn gì?",
  publisher: "Ăn gì?",
  metadataBase: new URL("https://angi.vn"),
  alternates: {
    canonical: "/",
  },
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/logos/favicon.png", type: "image/png" },
    ],
    apple: [
      { url: "/logos/main-logo.png", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Ăn gì?",
  },
  openGraph: {
    title: "Ăn gì? - Khám Phá & Gợi Ý Ẩm Thực Thông Minh",
    description:
      "Biến câu hỏi 'Hôm nay ăn gì?' thành hành trình khám phá ẩm thực thú vị với trải nghiệm gacha mở thẻ bài món ăn độc đáo!",
    url: "https://angi.vn",
    siteName: "Ăn gì?",
    images: [
      {
        url: "/logos/main-logo.png",
        width: 800,
        height: 600,
        alt: "Logo Ăn gì?",
      },
    ],
    locale: "vi_VN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Ăn gì? - Khám Phá & Gợi Ý Ẩm Thực Thông Minh",
    description:
      "Trải nghiệm gacha mở thẻ bài gợi ý món ăn thông minh mỗi ngày.",
    images: ["/logos/main-logo.png"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Ăn gì?",
  applicationCategory: "LifestyleApplication",
  operatingSystem: "All",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "VND",
  },
  description:
    "Ứng dụng gợi ý món ăn ngẫu nhiên cá nhân hóa.",
  inLanguage: "vi",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${beVietnamPro.variable} ${lora.variable} font-sans`}
    >
      <head>
        {/* Instant theme determination script before render to avoid flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem('an_gi_theme_mode');
                  var isDark = false;
                  if (stored === 'dark') {
                    isDark = true;
                  } else if (stored === 'light') {
                    isDark = false;
                  } else {
                    isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  }
                  var theme = isDark ? 'dark' : 'light';
                  document.documentElement.setAttribute('data-theme', theme);
                  document.documentElement.setAttribute('data-time-theme', isDark ? 'night' : 'morning');
                  if (isDark) {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
        {/* Service worker registration for PWA */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').catch(function() {});
                });
              }
            `,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen min-h-dvh overflow-x-clip font-sans antialiased flex flex-col transition-colors duration-500">
        <AppProviders>
          <Navbar />
          <main id="main-content" className="relative z-10 flex-1 w-full min-w-0">
            {children}
          </main>
          <Footer />
        </AppProviders>
      </body>
    </html>
  );
}
