import { serverFetch } from "@/lib/api";
import AccountEditForm from "./AccountEditForm";

// アカウント編集ページ（/account/edit）
// サーバー側で今のユーザー名・メールアドレスを取得して、フォームの初期値にする
export default async function AccountEditPage() {
  const res = await serverFetch("/api/account");
  if (!res.ok) {
    return (
      <main className="max-w-md mx-auto px-4 py-8">
        <p className="text-red-600">
          アカウント情報の取得に失敗しました。時間をおいて再度お試しください。
        </p>
      </main>
    );
  }
  const { account }: { account: { name: string; email: string } } =
    await res.json();

  return (
    <main className="max-w-md mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold text-center mb-6">アカウント編集</h1>
      <AccountEditForm
        initialValues={{ name: account.name, email: account.email }}
      />
    </main>
  );
}
