"use client"; // クライアント（ブラウザ）側で動作

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

// 入力欄の共通スタイル
const inputStyle =
  "w-full border border-gray-300 px-3 py-2 rounded-sm focus:ring-2 focus:ring-gray-500";
// ラベルの共通スタイル
const labelStyle = "block font-bold mb-1";

// 管理者ログインフォーム本体
function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [errorMessage, setErrorMessage] = useState("");

  // proxy から送られてきた「ログイン後に戻るページ」（/admin で始まるものだけ使う）
  const redirectParam = searchParams.get("redirect");
  const redirectTo =
    redirectParam && redirectParam.startsWith("/admin")
      ? redirectParam
      : "/admin";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage("");

    const formData = new FormData(e.currentTarget);
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    if (!email.trim() || !password) {
      setErrorMessage("メールアドレスとパスワードを入力してください。");
      return;
    }

    try {
      // 一般ユーザー用（/api/auth/login）とは別の、管理者専用のログインAPI
      const res = await fetch("/api/auth/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (res.ok) {
        router.push(redirectTo);
        router.refresh();
      } else {
        // 管理者でない場合は「管理者権限がありません」が返ってくる
        const data = await res.json();
        setErrorMessage(data.error || "ログインに失敗しました。");
      }
    } catch {
      setErrorMessage("通信エラーが発生しました。");
    }
  };

  return (
    <>
      {errorMessage && (
        <p className="text-red-600 text-center mb-4">{errorMessage}</p>
      )}

      <form
        onSubmit={handleSubmit}
        className="w-full space-y-6 p-8 bg-white shadow-lg rounded-xl border-t-4 border-gray-700"
      >
        <div>
          <label className={labelStyle} htmlFor="email">
            管理者メールアドレス
          </label>
          <input
            type="email"
            id="email"
            name="email"
            required
            placeholder="例）admin@example.com"
            className={inputStyle}
          />
        </div>

        <div>
          <label className={labelStyle} htmlFor="password">
            パスワード
          </label>
          <input
            type="password"
            id="password"
            name="password"
            required
            placeholder="パスワードを入力"
            className={inputStyle}
          />
        </div>

        <button
          type="submit"
          className="w-full bg-gray-700 hover:bg-gray-800 text-white py-2 rounded-sm font-semibold"
        >
          管理者ログイン
        </button>
      </form>
    </>
  );
}

// 管理者ログインページ（/admin/login）
// 一般ユーザーのログイン画面と見分けやすいよう、色をグレーにしている
export default function AdminLoginPage() {
  return (
    <main className="max-w-md mx-auto py-10 px-4">
      <h1 className="text-2xl font-bold text-center mb-6">
        ふせん読書　管理画面
      </h1>
      <Suspense fallback={<p className="text-center">読み込み中...</p>}>
        <AdminLoginForm />
      </Suspense>
    </main>
  );
}
