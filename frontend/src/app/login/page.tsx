"use client"; // クライアント（ブラウザ）側で動作
import FlashMessage from "@/components/FlashMessage";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

// 入力欄の共通スタイル
const inputStyle =
  "w-full border border-gray-300 px-3 py-2 rounded-sm focus:ring-2 focus:ring-amber-400";
// ラベルの共通スタイル
const labelStyle = "block font-bold mb-1";

// ログインフォーム本体
function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams(); // URLの ?registered=1 などを読む
  const [errorMessage, setErrorMessage] = useState(""); // エラーメッセージ

  // 会員登録の直後なら、完了メッセージを出す
  const registered = searchParams.get("registered");

  // middleware から送られてきた「ログイン後に戻るページ」
  // 「/」で始まり「//」で始まらないものだけ使う（外部サイトに飛ばされる攻撃を防ぐため）
  const redirectParam = searchParams.get("redirect");
  const redirectTo =
    redirectParam &&
    redirectParam.startsWith("/") &&
    !redirectParam.startsWith("//")
      ? redirectParam
      : "/books";

  // フォーム送信時のイベントハンドラ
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
      // ログインAPIにPOSTリクエストを送信
      // 成功すると、バックエンドがJWTをCookieに入れて返してくれる
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        // 元のページ（なければ本の一覧）へ移動する
        router.push(redirectTo);
        router.refresh(); // ヘッダーのログイン状態を画面に反映するため再読み込み
      } else {
        setErrorMessage(data.error || "ログインに失敗しました。");
      }
    } catch {
      setErrorMessage("通信エラーが発生しました。");
    }
  };

  return (
    <>
      {registered && (
        <FlashMessage message="会員登録が完了しました。ログインしてください。" />
      )}
      {errorMessage && (
        <p className="text-red-600 text-center mb-4">{errorMessage}</p>
      )}

      <form
        onSubmit={handleSubmit}
        className="w-full space-y-6 p-8 bg-white shadow-lg rounded-xl"
      >
        <div>
          <label className={labelStyle} htmlFor="email">
            メールアドレス
          </label>
          <input
            type="email"
            id="email"
            name="email"
            required
            placeholder="例）taro@example.com"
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
          className="w-full bg-amber-500 hover:bg-amber-600 text-white py-2 rounded-sm font-semibold"
        >
          ログイン
        </button>
      </form>

      <p className="text-center mt-6 text-sm">
        アカウントをお持ちでない方は{" "}
        <Link href="/register" className="text-amber-600 hover:underline">
          新規登録
        </Link>
      </p>
    </>
  );
}

// ログインページ（/login）
// useSearchParams を使う部分は Suspense で囲む必要がある（囲まないと npm run build が失敗する）
export default function LoginPage() {
  return (
    <main className="max-w-md mx-auto py-10 px-4">
      <h1 className="text-2xl font-bold text-center mb-6">ログイン</h1>
      <Suspense fallback={<p className="text-center">読み込み中...</p>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
