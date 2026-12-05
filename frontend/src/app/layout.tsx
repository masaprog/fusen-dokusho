import type { Metadata } from 'next';
import './globals.css';
import Header from '@/components/Header';
import { getAuthUser } from '@/lib/auth';

// ブラウザのタブに表示されるタイトルなど
export const metadata: Metadata = {
  title: 'ふせん読書',
  description: '読んだ本の内容を、ふせんを貼るように気軽に残そう',
};

// 全ページ共通の外枠
// async にすると、ページを表示する前にログイン中のユーザーを取得できる
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getAuthUser();

  return (
    <html lang="ja">
      <body className="bg-gray-50 text-gray-800 min-h-screen">
        <Header user={user} />
        {children}
      </body>
    </html>
  );
}
