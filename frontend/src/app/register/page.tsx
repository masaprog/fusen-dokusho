"use client"; // クライアント（ブラウザ）側で動作

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import UserForm from "@/components/UserForm";

// 会員登録ページ（/register）
export default function RegisterPage() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState(""); // エラーメッセージ

  // フォーム送信時のイベントハンドラ
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); // ブラウザ標準の送信（ページの再読み込み）をキャンセル
    setErrorMessage(""); // 送信前にエラーをクリア

    // フォームの入力値を取り出す
    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    // 入力チェック（バックエンドでもチェックするが、先に画面で知らせる）
    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setErrorMessage("すべての項目を入力してください。");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("パスワードが一致しません。");
      return;
    }

    try {
      // 会員登録APIにPOSTリクエストを送信
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      if (res.ok) {
        // 登録成功：ログインページへ移動（クエリパラメータで成功を伝える）
        router.push("/login?registered=1");
      } else {
        // 登録失敗：バックエンドから返ってきたエラーを表示
        const data = await res.json();
        setErrorMessage(data.error || "登録に失敗しました。");
      }
    } catch {
      setErrorMessage("通信エラーが発生しました。");
    }
  };

  return (
    <main className="max-w-md mx-auto py-10 px-4">
      <h1 className="text-2xl font-bold text-center mb-6">会員登録</h1>

      {errorMessage && (
        <p className="text-red-600 text-center mb-4">{errorMessage}</p>
      )}

      <UserForm onSubmit={handleSubmit} withPassword submitLabel="登録する" />

      <p className="text-center mt-6 text-sm">
        すでにアカウントをお持ちの方は{" "}
        <Link href="/login" className="text-amber-600 hover:underline">
          ログイン
        </Link>
      </p>
    </main>
  );
}
