import Link from "next/link";
import { serverFetch } from "@/lib/api";
import { STATUS_LABELS, STATUS_OPTIONS, type Book } from "@/types/book";
import StarRating from "@/components/StarRating";
import Pagination from "@/components/Pagination";

// バックエンドから返ってくるページ送りの情報
type PaginationInfo = {
  currentPage: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
};

// URL の ?status=... などを、文字列として取り出す（なければ空文字）
function getParam(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

// 本の一覧ページ（/books）
// 検索・絞り込み・ページ送りは、すべて URL のパラメータで表す
// 例：/books?status=reading&keyword=猫&page=2
export default async function BooksPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const status = getParam(sp.status);
  const keyword = getParam(sp.keyword);
  const page = getParam(sp.page) || "1";

  // 本の登録・削除の直後なら、完了メッセージを出す
  const message = sp.created
    ? "登録しました"
    : sp.deleted
      ? "削除しました"
      : null;

  // 今の条件を保ったまま、一部だけ変えたURLを作る関数
  // 例：ステータスのタブを押したら status だけ変えて、1ページ目に戻す
  const buildHref = (changes: { status?: string; page?: number }) => {
    const params = new URLSearchParams();
    const nextStatus = changes.status ?? status;
    if (nextStatus) params.set("status", nextStatus);
    if (keyword) params.set("keyword", keyword);
    const nextPage = changes.page ?? 1;
    if (nextPage > 1) params.set("page", String(nextPage));
    const query = params.toString();
    return query ? `/books?${query}` : "/books";
  };

  // バックエンドに送る検索条件
  const apiParams = new URLSearchParams({ page });
  if (status) apiParams.set("status", status);
  if (keyword) apiParams.set("keyword", keyword);

  const res = await serverFetch(`/api/books?${apiParams.toString()}`);
  if (!res.ok) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-8">
        <p className="text-red-600">
          本の一覧の取得に失敗しました。時間をおいて再度お試しください。
        </p>
        <Link
          href="/books"
          className="mt-4 inline-block text-amber-700 hover:underline"
        >
          本の一覧に戻る
        </Link>
      </main>
    );
  }
  const { books, pagination }: { books: Book[]; pagination: PaginationInfo } =
    await res.json();

  // 絞り込みや検索をしているか
  const isFiltered = status !== "" || keyword !== "";

  // ステータスのタブ（「すべて」＋3つのステータス）
  const tabs = [{ value: "", label: "すべて" }, ...STATUS_OPTIONS];

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      {message && (
        <p className="bg-green-100 text-green-800 p-3 text-center rounded mb-6">
          {message}
        </p>
      )}

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">本の一覧</h1>
        <Link
          href="/books/new"
          className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-sm font-semibold"
        >
          ＋ 本を追加
        </Link>
      </div>

      {/* 検索フォーム：GET で送ると、入力した内容が URL の ?keyword=... になる */}
      <form action="/books" method="get" className="flex gap-2 mb-4">
        {/* 選んでいるステータスを、検索しても保つ */}
        {status && <input type="hidden" name="status" value={status} />}
        <input
          type="search"
          name="keyword"
          defaultValue={keyword}
          placeholder="タイトル・著者名で検索"
          className="flex-1 min-w-0 border border-gray-300 px-3 py-2 rounded-sm focus:ring-2 focus:ring-amber-400 bg-white"
        />
        <button
          type="submit"
          className="shrink-0 bg-gray-700 hover:bg-gray-800 text-white px-4 py-2 rounded-sm"
        >
          検索
        </button>
      </form>

      {/* ステータスのタブ */}
      <div className="flex flex-wrap gap-2 mb-6">
        {tabs.map((tab) => {
          const isActive = status === tab.value;
          return (
            <Link
              key={tab.value || "all"}
              href={buildHref({ status: tab.value, page: 1 })}
              className={`px-4 py-1 rounded-full border text-sm ${
                isActive
                  ? "bg-amber-500 border-amber-500 text-white"
                  : "border-gray-300 hover:bg-amber-50"
              }`}
              aria-current={isActive ? "page" : undefined}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {/* 検索中なら、件数と「検索をやめる」リンクを出す */}
      {keyword && (
        <p className="text-sm text-gray-600 mb-4">
          「{keyword}」の検索結果：{pagination.totalItems}件
          <Link
            href={status ? `/books?status=${status}` : "/books"}
            className="ml-3 text-amber-700 hover:underline"
          >
            検索をやめる
          </Link>
        </p>
      )}

      {books.length === 0 ? (
        <p className="text-center text-gray-500 py-12">
          {isFiltered
            ? "該当する本がありません"
            : "まだ本が登録されていません。「＋ 本を追加」から登録しましょう。"}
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
                  {book.author ?? "著者未登録"}
                  <span className="mx-2 text-gray-300">|</span>
                  ジャンル：{book.genreName ?? "未設定"}
                  <span className="mx-2 text-gray-300">|</span>
                  ステータス：{STATUS_LABELS[book.status]}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Pagination
        currentPage={pagination.currentPage}
        totalPages={pagination.totalPages}
        hrefForPage={(p) => buildHref({ page: p })}
      />
    </main>
  );
}
