import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/auth";
import FlashMessage from "@/components/FlashMessage";

// TOPページ（/）
// 画面設計書の「TOP（ログイン前）」に合わせた内容
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // ログイン中なら、本の一覧へ移動する
  const user = await getAuthUser();
  if (user) {
    redirect("/books");
  }

  // ログアウト直後なら、メッセージを出す（バックエンドが /?logged-out=1 に戻してくれる）
  const sp = await searchParams;
  const loggedOut = sp["logged-out"];

  // 3つの特徴
  const features = [
    { title: "① 本を登録", text: "タイトル・著者・ステータス" },
    { title: "② メモを残す", text: "本ごとに複数のメモを保存" },
    { title: "③ ステータスで管理", text: "読みたい／読書中／読了" },
  ];

  return (
    <main className="max-w-4xl mx-auto px-4 py-12">
      {loggedOut && <FlashMessage message="ログアウトしました。" />}

      <section className="text-center">
        <h1 className="text-3xl md:text-4xl font-bold text-amber-700">
          ふせん読書
        </h1>
        <p className="mt-4 text-lg">
          読んだ本の内容を、ふせんを貼るように気軽に残そう
        </p>
        <p className="mt-2 text-sm text-gray-600">
          本の登録とメモを数タップで。積読もステータスで一覧管理できる、シンプルな読書記録アプリです。
        </p>

        <div className="mt-8 flex justify-center gap-4">
          <Link
            href="/register"
            className="bg-amber-500 hover:bg-amber-600 text-white px-6 py-2 rounded-sm font-semibold"
          >
            新規登録
          </Link>
          <Link
            href="/login"
            className="border border-amber-500 text-amber-700 hover:bg-amber-50 px-6 py-2 rounded-sm font-semibold"
          >
            ログイン
          </Link>
        </div>
      </section>

      {/* スマホでは縦に1列、PC（md以上）では横に3列で並べる */}
      <section className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-4">
        {features.map((f) => (
          <div
            key={f.title}
            className="bg-yellow-100 border-l-4 border-amber-400 p-4 shadow-sm"
          >
            <h2 className="font-bold">{f.title}</h2>
            <p className="mt-1 text-sm text-gray-600">{f.text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
