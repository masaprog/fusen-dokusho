'use client'; // クライアント（ブラウザ）側で動作

import Link from 'next/link';
import { STATUS_OPTIONS, type BookStatus, type Genre } from '@/types/book';

// 本のフォームに渡すデータ（props）の型定義
interface BookFormProps {
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void; // 送信時の処理
  genres: Genre[]; // ジャンルの選択肢
  submitLabel: string; // 送信ボタンの表示名
  cancelHref: string; // キャンセルしたときの戻り先
  fieldErrors?: Record<string, string>; // 項目ごとのエラー（例：{ title: 'タイトルを入力してください' }）
  // 入力欄の初期値（本の編集画面で使う）
  initialValues?: {
    title: string;
    author: string;
    status: BookStatus;
    genreId: number | null;
  };
}

// 入力欄の共通スタイル
const inputStyle = 'w-full border border-gray-300 px-3 py-2 rounded-sm focus:ring-2 focus:ring-amber-400 bg-white';
// ラベルの共通スタイル
const labelStyle = 'block font-bold mb-1';
// 「必須」「任意」バッジの共通スタイル
const requiredBadge = 'ml-2 px-2 py-0.5 bg-red-500 text-white text-xs font-semibold rounded-md';
const optionalBadge = 'ml-2 px-2 py-0.5 bg-gray-400 text-white text-xs font-semibold rounded-md';

// 項目の下に赤字でエラーを出す部品
function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-red-600 text-sm mt-1">{message}</p>;
}

// 本の登録・編集で使い回すフォーム
export default function BookForm({
  onSubmit,
  genres,
  submitLabel,
  cancelHref,
  fieldErrors = {},
  initialValues = { title: '', author: '', status: 'want_to_read', genreId: null },
}: BookFormProps) {
  return (
    <form onSubmit={onSubmit} className="w-full space-y-6 p-6 md:p-8 bg-white shadow-lg rounded-xl">
      <div>
        <label className={labelStyle} htmlFor="title">
          タイトル<span className={requiredBadge}>必須</span>
        </label>
        <input
          type="text" id="title" name="title" maxLength={255}
          placeholder="本のタイトルを入力（255文字以内）"
          defaultValue={initialValues.title} className={inputStyle}
        />
        <FieldError message={fieldErrors.title} />
      </div>

      <div>
        <label className={labelStyle} htmlFor="author">
          著者<span className={optionalBadge}>任意</span>
        </label>
        <input
          type="text" id="author" name="author" maxLength={255}
          placeholder="著者名を入力（255文字以内）"
          defaultValue={initialValues.author} className={inputStyle}
        />
        <FieldError message={fieldErrors.author} />
      </div>

      <div>
        <label className={labelStyle} htmlFor="status">
          ステータス<span className={optionalBadge}>任意</span>
        </label>
        <select id="status" name="status" defaultValue={initialValues.status} className={inputStyle}>
          {STATUS_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <FieldError message={fieldErrors.status} />
      </div>

      <div>
        <label className={labelStyle} htmlFor="genreId">
          ジャンル<span className={optionalBadge}>任意</span>
        </label>
        <select
          id="genreId" name="genreId"
          defaultValue={initialValues.genreId ?? ''} className={inputStyle}
        >
          <option value="">選択しない</option>
          {genres.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>
        <FieldError message={fieldErrors.genreId} />
      </div>

      <div className="flex gap-4">
        <button type="submit" className="flex-1 bg-amber-500 hover:bg-amber-600 text-white py-2 rounded-sm font-semibold">
          {submitLabel}
        </button>
        <Link href={cancelHref} className="flex-1 text-center border border-gray-300 hover:bg-gray-100 py-2 rounded-sm">
          キャンセル
        </Link>
      </div>
    </form>
  );
}
