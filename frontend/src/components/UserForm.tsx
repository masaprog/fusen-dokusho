"use client"; // クライアント（ブラウザ）側で動作

import React from "react";

// ユーザーフォームコンポーネントに渡すデータ（props）の型定義
interface UserFormProps {
  // フォーム送信時に実行されるイベントハンドラ
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  // 入力項目に設定する初期値（アカウント編集画面で使う）
  initialValues?: {
    name: string;
    email: string;
  };
  submitLabel: string; // フォーム送信ボタンの表示名
  withPassword?: boolean; // パスワード入力欄を含めるかどうか
}

// 入力欄の共通スタイル
const inputStyle =
  "w-full border border-gray-300 px-3 py-2 rounded-sm focus:ring-2 focus:ring-amber-400";
// ラベルの共通スタイル
const labelStyle = "block font-bold mb-1";
// 「必須」バッジの共通スタイル
const badgeStyle =
  "ml-2 px-2 py-0.5 bg-red-500 text-white text-xs font-semibold rounded-md";

// 会員登録・アカウント編集で使い回すフォーム
export default function UserForm({
  onSubmit,
  initialValues = { name: "", email: "" },
  submitLabel,
  withPassword = false,
}: UserFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="w-full space-y-6 p-8 bg-white shadow-lg rounded-xl"
    >
      <div>
        <label className={labelStyle} htmlFor="name">
          ユーザー名<span className={badgeStyle}>必須</span>
        </label>
        <input
          type="text"
          id="name"
          name="name"
          required
          maxLength={20}
          placeholder="例）taro（20文字以内）"
          defaultValue={initialValues.name}
          className={inputStyle}
        />
      </div>

      <div>
        <label className={labelStyle} htmlFor="email">
          メールアドレス<span className={badgeStyle}>必須</span>
        </label>
        <input
          type="email"
          id="email"
          name="email"
          required
          placeholder="例）taro@example.com"
          defaultValue={initialValues.email}
          className={inputStyle}
        />
      </div>

      {withPassword && (
        <>
          <div>
            <label className={labelStyle} htmlFor="password">
              パスワード<span className={badgeStyle}>必須</span>
            </label>
            <input
              type="password"
              id="password"
              name="password"
              required
              minLength={8}
              maxLength={20}
              placeholder="8〜20文字"
              className={inputStyle}
            />
          </div>

          <div>
            <label className={labelStyle} htmlFor="confirmPassword">
              パスワード確認<span className={badgeStyle}>必須</span>
            </label>
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              required
              minLength={8}
              maxLength={20}
              placeholder="もう一度入力してください"
              className={inputStyle}
            />
          </div>
        </>
      )}

      <button
        type="submit"
        className="w-full mt-2 bg-amber-500 hover:bg-amber-600 text-white py-2 rounded-sm font-semibold"
      >
        {submitLabel}
      </button>
    </form>
  );
}
