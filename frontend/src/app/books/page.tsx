import Link from 'next/link';
import { serverFetch } from '@/lib/api';
import { STATUS_LABELS, type Book } from '@/types/book';
import StarRating from '@/components/StarRating';

// 本の一覧ページ（/books）
// async のサーバーコンポーネント：サーバー側でデータを取得してから画面を作る
export default async function BooksPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;

  // 本の登録・削除の直後なら、完了メッセージを出す
  const message = sp.created ? '登録しました' : sp.deleted ? '削除しました' : null;

  // バックエンドから、ログイン中のユーザーの本を取得する
  const res = await serverFetch('/api/books');
  if (!res.ok) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-8">
        <p className="text-red-600">本の一覧の取得に失敗しました。時間をおいて再度お試しください。</p>
      </main>
    );
  }
  const { books }: { books: Book[] } = await res.json();

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      {message && (
        <p className="bg-green-100 text-green-800 p-3 text-center rounded mb-6">{message}</p>
      )}

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">本の一覧</h1>
        <Link href="/books/new" className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-sm font-semibold">
          ＋ 本を追加
        </Link>
      </div>

      {books.length === 0 ? (
        <p className="text-center text-gray-500 py-12">
          まだ本が登録されていません。「＋ 本を追加」から登録しましょう。
        </p>
      ) : (
        <ul className="space-y-3">
          {books.map((book) => (
            <li key={book.id}>
              {/* ふせんをイメージした、左に黄色い線のあるカード */}
              <Link
                href={`/books/${book.id}`}
                className="block bg-white border-l-4 border-amber-400 shadow-sm hover:shadow-md p-4 rounded-r"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-lg break-words">{book.title}</p>
                  {book.rating !== null && <StarRating rating={book.rating} />}
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  {book.author ?? '著者未登録'}
                  <span className="mx-2 text-gray-300">|</span>
                  ジャンル：{book.genreName ?? '未設定'}
                  <span className="mx-2 text-gray-300">|</span>
                  ステータス：{STATUS_LABELS[book.status]}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
