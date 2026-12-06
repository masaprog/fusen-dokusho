import { notFound } from 'next/navigation';
import { serverFetch } from '@/lib/api';
import { type Book, type Genre } from '@/types/book';
import EditBookForm from './EditBookForm';

// 本の編集ページ（/books/[id]/edit）
// サーバー側で「今の本の内容」と「ジャンルの選択肢」を取得して、フォームに渡す
export default async function EditBookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // 2つの API を同時に呼ぶ（順番に待つより速い）
  const [bookRes, genresRes] = await Promise.all([
    serverFetch(`/api/books/${id}`),
    serverFetch('/api/genres'),
  ]);

  if (bookRes.status === 404 || bookRes.status === 400) {
    notFound();
  }
  if (!bookRes.ok || !genresRes.ok) {
    return (
      <main className="max-w-xl mx-auto px-4 py-8">
        <p className="text-red-600">データの取得に失敗しました。時間をおいて再度お試しください。</p>
      </main>
    );
  }

  const { book }: { book: Book } = await bookRes.json();
  const { genres }: { genres: Genre[] } = await genresRes.json();

  return (
    <main className="max-w-xl mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold mb-6">本の編集</h1>
      <EditBookForm book={book} genres={genres} />
    </main>
  );
}
