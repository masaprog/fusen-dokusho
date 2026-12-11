'use client'; // クライアント（ブラウザ）側で動作

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { type Memo } from '@/types/memo';

interface MemoSectionProps {
  bookId: number;
  memos: Memo[]; // サーバー側で取得したふせんの一覧（新しい順）
}

// ふせんの最大文字数（バックエンドの memoMaxLength と同じ）
const MAX_LENGTH = 1000;

// 日時を「2026/12/06」の形にする
// timeZone を指定しておくと、サーバーとブラウザで表示がずれない
function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Tokyo',
  });
}

// 本の詳細画面の「読書ふせん」の部分（入力欄と一覧）
export default function MemoSection({ bookId, memos }: MemoSectionProps) {
  const router = useRouter();
  const [content, setContent] = useState(''); // 入力中のふせんの内容
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false); // 送信中か（連打を防ぐ）

  // 「ふせんを追加」を押したときの処理
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');

    if (!content.trim()) {
      setErrorMessage('ふせんの内容を入力してください。');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/books/${bookId}/memos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });

      if (res.ok) {
        setContent(''); // 入力欄を空にする
        router.refresh(); // サーバー側でふせんの一覧を取得し直して、画面を更新する
      } else {
        const data = await res.json();
        setErrorMessage(data.error || 'ふせんの追加に失敗しました。');
      }
    } catch {
      setErrorMessage('通信エラーが発生しました。');
    }
    setIsSubmitting(false);
  };

  // 「削除」を押したときの処理
  const handleDelete = async (memoId: number) => {
    // ブラウザの確認ウィンドウを出す（キャンセルなら何もしない）
    if (!window.confirm('このふせんを削除しますか？')) return;

    setErrorMessage('');
    try {
      const res = await fetch(`/api/books/${bookId}/memos/${memoId}`, { method: 'DELETE' });
      if (res.ok) {
        router.refresh();
      } else {
        const data = await res.json();
        setErrorMessage(data.error || 'ふせんの削除に失敗しました。');
      }
    } catch {
      setErrorMessage('通信エラーが発生しました。');
    }
  };

  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">読書ふせん</h2>

      {/* 入力欄 */}
      <form onSubmit={handleSubmit} className="mt-4">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={MAX_LENGTH}
          rows={3}
          placeholder="ふせんを入力（例：第3章の要点、気づき）"
          className="w-full border border-gray-300 px-3 py-2 rounded-sm focus:ring-2 focus:ring-amber-400 bg-white"
        />
        <div className="mt-2 flex items-center justify-between">
          {/* 入力中の文字数を表示する */}
          <span className="text-xs text-gray-500">{content.length} / {MAX_LENGTH}</span>
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white px-4 py-2 rounded-sm font-semibold"
          >
            {isSubmitting ? '追加中...' : 'ふせんを追加'}
          </button>
        </div>
        {errorMessage && <p className="mt-2 text-sm text-red-600">{errorMessage}</p>}
      </form>

      {/* ふせんの一覧 */}
      {memos.length === 0 ? (
        <p className="mt-6 text-sm text-gray-500">
          まだふせんがありません。読んで気づいたことを、気軽に残してみましょう。
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {memos.map((memo) => (
            // 黄色い背景と左の線で、ふせんらしく見せる
            <li key={memo.id} className="bg-yellow-100 border-l-4 border-amber-400 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-gray-500">{formatDate(memo.createdAt)}</p>
                  {/* whitespace-pre-wrap：入力した改行をそのまま表示する */}
                  <p className="mt-1 whitespace-pre-wrap break-words">{memo.content}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(memo.id)}
                  className="shrink-0 text-sm text-red-600 hover:underline"
                >
                  削除
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
