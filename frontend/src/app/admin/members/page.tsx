import Link from "next/link";
import { serverFetch } from "@/lib/api";
import { formatDate } from "@/lib/date";
import { type AdminMember } from "@/types/admin";
import FlashMessage from "@/components/FlashMessage";
import Pagination from "@/components/Pagination";
import DeleteMemberButton from "@/components/DeleteMemberButton";

type PaginationInfo = {
  currentPage: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
};

function getParam(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

// メンバー管理ページ（/admin/members）
export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const keyword = getParam(sp.keyword);
  const page = getParam(sp.page) || "1";
  const message = sp.deleted ? "削除しました" : null;

  // 検索ワードを保ったまま、ページだけ変えたURLを作る
  const hrefForPage = (p: number) => {
    const params = new URLSearchParams();
    if (keyword) params.set("keyword", keyword);
    if (p > 1) params.set("page", String(p));
    const query = params.toString();
    return query ? `/admin/members?${query}` : "/admin/members";
  };

  const apiParams = new URLSearchParams({ page });
  if (keyword) apiParams.set("keyword", keyword);

  const res = await serverFetch(`/api/admin/members?${apiParams.toString()}`);
  if (!res.ok) {
    return (
      <main className="max-w-5xl mx-auto px-4 py-8">
        <p className="text-red-600">
          メンバー一覧の取得に失敗しました。時間をおいて再度お試しください。
        </p>
      </main>
    );
  }
  const {
    members,
    pagination,
  }: { members: AdminMember[]; pagination: PaginationInfo } = await res.json();

  // 表のセルの共通スタイル
  const cellStyle = "px-4 py-3 border-b border-gray-200";

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      {message && <FlashMessage message={message} />}

      <Link href="/admin" className="text-sm text-gray-600 hover:underline">
        ← 管理メニューに戻る
      </Link>
      <h1 className="text-2xl font-bold mt-2 mb-6">メンバー一覧</h1>

      {/* 検索フォーム（GET で送ると ?keyword=... になる） */}
      <form action="/admin/members" method="get" className="flex gap-2 mb-6">
        <input
          type="search"
          name="keyword"
          defaultValue={keyword}
          placeholder="ユーザー名・メールアドレスで検索"
          className="flex-1 min-w-0 border border-gray-300 px-3 py-2 rounded-sm focus:ring-2 focus:ring-gray-500 bg-white"
        />
        <button
          type="submit"
          className="shrink-0 bg-gray-700 hover:bg-gray-800 text-white px-4 py-2 rounded-sm"
        >
          検索
        </button>
      </form>

      {keyword && (
        <p className="text-sm text-gray-600 mb-4">
          「{keyword}」の検索結果：{pagination.totalItems}件
          <Link
            href="/admin/members"
            className="ml-3 text-gray-800 hover:underline"
          >
            検索をクリア
          </Link>
        </p>
      )}

      {members.length === 0 ? (
        <p className="text-center text-gray-500 py-12">
          該当するメンバーがいません
        </p>
      ) : (
        // スマホでは表が横にはみ出すので、横にスクロールできるようにする
        <div className="overflow-x-auto bg-white shadow-sm rounded">
          <table className="min-w-full text-sm text-left">
            <thead className="bg-gray-100 text-gray-700">
              <tr>
                <th className={cellStyle}>ID</th>
                <th className={cellStyle}>ユーザー名</th>
                <th className={cellStyle}>メールアドレス</th>
                <th className={cellStyle}>本の数</th>
                <th className={cellStyle}>登録日</th>
                <th className={cellStyle}>操作</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="hover:bg-gray-50">
                  <td className={cellStyle}>{m.id}</td>
                  <td className={`${cellStyle} whitespace-nowrap`}>
                    {m.name}
                    {m.isAdmin && (
                      <span className="ml-2 px-2 py-0.5 bg-gray-700 text-white text-xs rounded">
                        管理者
                      </span>
                    )}
                  </td>
                  <td className={cellStyle}>{m.email}</td>
                  <td className={cellStyle}>{m.bookCount}冊</td>
                  <td className={`${cellStyle} whitespace-nowrap`}>
                    {formatDate(m.createdAt)}
                  </td>
                  <td className={cellStyle}>
                    {/* 管理者アカウントは削除できないので、ボタンを出さない */}
                    {m.isAdmin ? (
                      <span className="text-xs text-gray-400">―</span>
                    ) : (
                      <DeleteMemberButton
                        memberId={m.id}
                        name={m.name}
                        bookCount={m.bookCount}
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        currentPage={pagination.currentPage}
        totalPages={pagination.totalPages}
        hrefForPage={hrefForPage}
      />
    </main>
  );
}
