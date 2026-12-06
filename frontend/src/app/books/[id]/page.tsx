import Link from 'next/link';
import { notFound } from 'next/navigation';
import { serverFetch } from '@/lib/api';
import { STATUS_LABELS, type Book } from '@/types/book';
import StarRating from '@/components/StarRating';
import DeleteBookButton from '@/components/DeleteBookButton';

// 本の詳細ページ（/books/[id]）
// [id] の部分には、URL の数字（/books/3 なら "3"）が入る
export default async function BookDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const sp = await searchParams;

  // バックエンドから本の詳細を取得する
  const res = await serverFetch(`/api/books/${id}`);

  // 本がない・他人の本・IDが不正 → 404 ページを表示する
  if (res.status === 404 || res.status === 400) {
    notFound();
  }
  if (!res.ok) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-8">
        <p className="text-red-600">本の取得に失敗しました。時間をおいて再度お試しください。</p>
      </main>
    );
  }
  const { book }: { book: Book } = await res.json();

  // 編集の直後なら、完了メッセージを出す
  const message = sp.updated ? '更新しました' : null;

  return (
    <main className="max-w-3xl mx-auto px-4 py-8">
      {message && (
        <p className="bg-green-100 text-green-800 p-3 text-center rounded mb-6">{message}</p>
      )}

      <Link href="/books" className="text-sm text-amber-700 hover:underline">
        ← 本の一覧に戻る
      </Link>

      <section className="mt-4 bg-white border-l-4 border-amber-400 shadow-sm rounded-r p-6">
        <h1 className="text-2xl font-bold break-words">{book.title}</h1>

        {/* dl（説明リスト）：「項目名」と「値」の組み合わせを表すタグ */}
        <dl className="mt-4 grid grid-cols-[6rem_1fr] gap-y-2 text-sm">
          <dt className="text-gray-500">著者</dt>
          <dd>{book.author ?? '著者未登録'}</dd>
          <dt className="text-gray-500">ジャンル</dt>
          <dd>{book.genreName ?? '未設定'}</dd>
          <dt className="text-gray-500">ステータス</dt>
          <dd>{STATUS_LABELS[book.status]}</dd>
          <dt className="text-gray-500">評価</dt>
          <dd><StarRating rating={book.rating} /></dd>
        </dl>

        <div className="mt-6 flex gap-3">
          <Link
            href={`/books/${book.id}/edit`}
            className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-sm font-semibold"
          >
            編集
          </Link>
          <DeleteBookButton bookId={book.id} title={book.title} />
        </div>
      </section>

      {/* TODO: 次のステップで、ふせん（メモ）の追加・一覧・削除を作る */}
      <section className="mt-8">
        <h2 className="text-xl font-bold">読書ふせん</h2>
        <p className="mt-2 text-gray-500 text-sm">（準備中）ここにふせんが表示されます。</p>
      </section>
    </main>
  );
}
