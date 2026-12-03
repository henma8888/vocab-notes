import type { Metadata, Viewport } from "next";
import { RegisterSW } from "@/components/register-sw";
import "./globals.css";

export const metadata: Metadata = {
  title: "詞卡筆記",
  description: "翻卡自測日語。複製詞語或讀音，去翻譯 App 聽讀音。",
  applicationName: "詞卡筆記",
  appleWebApp: {
    capable: true,
    title: "詞卡筆記",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#f6ebdd",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-Hant" className="h-full antialiased">
      <body className="min-h-full bg-[#e4d2bc]">
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
