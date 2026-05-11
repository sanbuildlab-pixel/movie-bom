import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "한국 박스오피스 TOP 10",
  description: "KOBIS 공식 주간 박스오피스 순위 서비스",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
