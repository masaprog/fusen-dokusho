import type { Metadata } from "next";
import "./globals.css";

// ブラウザのタブに表示されるタイトルなど
export const metadata: Metadata = {
  title: "ふせん読書",
  description: "読んだ本の内容を、ふせんを貼るように気軽に残そう",
};

// 全ページ共通の外枠
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
