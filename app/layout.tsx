import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "宣纸文字卡片设计器",
  description: "中式宣纸风格文字卡片设计工具",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
