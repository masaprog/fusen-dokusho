import Link from "next/link";
import { serverFetch } from "@/lib/api";
import FlashMessage from "@/components/FlashMessage";

// アカウント情報の型（バックエンドの AccountResponse と同じ形）
type Account = {
  name: string;
  email: string;
  createdAt: string;
};

// 日時を「2026/12/11」の形にする
function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Tokyo",
  });
}

// アカウントページ（/account）
export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const message = sp.updated ? "更新しました" : null;

  const res = await serverFetch("/api/account");
  if (!res.ok) {
    return (
      <main className="max-w-xl mx-auto px-4 py-8">
        <p className="text-red-600">
          アカウント情報の取得に失敗しました。時間をおいて再度お試しください。
        </p>
      </main>
    );
  }
  const { account }: { account: Account } = await res.json();

  return (
    <main className="max-w-xl mx-auto px-4 py-8">
      {message && <FlashMessage message={message} />}

      <h1 className="text-2xl font-bold mb-6">アカウント</h1>

      <section className="bg-white shadow-sm rounded-xl p-6">
        <dl className="grid grid-cols-[8rem_1fr] gap-y-3 text-sm">
          <dt className="text-gray-500">ユーザー名</dt>
          <dd className="break-words">{account.name}</dd>
          <dt className="text-gray-500">メールアドレス</dt>
          <dd className="break-all">{account.email}</dd>
          <dt className="text-gray-500">登録日</dt>
          <dd>{formatDate(account.createdAt)}</dd>
        </dl>

        <div className="mt-6">
          <Link
            href="/account/edit"
            className="inline-block bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-sm font-semibold"
          >
            アカウント情報を編集
          </Link>
        </div>
      </section>
    </main>
  );
}
