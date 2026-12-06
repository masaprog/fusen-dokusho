'use client'; // クライアント（ブラウザ）側で動作

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface DeleteBookButtonProps {
  bookId: number;
  title: string;
}

// 「削除」ボタンと、削除の確認ダイアログ
// 画面設計書：本の詳細画面の上に重ねて表示／「削除する」で削除して一覧へ／「キャンセル」で閉じる
export default function DeleteBookButton({ bookId, title }: DeleteBookButtonProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false); // ダイアログが開いているか
  const [isDeleting, setIsDeleting] = useState(false); // 削除中か（ボタンの連打を防ぐ）
  const [errorMessage, setErrorMessage] = useState('');

  // ダイアログが開いているときは、Esc キーで閉じられるようにする
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    // 閉じたら、キーの監視をやめる（後片付け）
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // 「削除する」を押したときの処理
  const handleDelete = async () => {
    setIsDeleting(true);
    setErrorMessage('');

    try {
      const res = await fetch(`/api/books/${bookId}`, { method: 'DELETE' });
      if (res.ok) {
        router.push('/books?deleted=1');
        router.refresh();
        return;
      }
      const data = await res.json();
      setErrorMessage(data.error || '削除に失敗しました。');
    } catch {
      setErrorMessage('通信エラーが発生しました。');
    }
    setIsDeleting(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="border border-red-400 text-red-600 hover:bg-red-50 px-4 py-2 rounded-sm"
      >
        削除
      </button>

      {isOpen && (
        // 画面全体を半透明の黒で覆い、その上にダイアログを表示する
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
        >
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-sm">
            <h2 id="delete-dialog-title" className="text-lg font-bold">
              この本を削除しますか？
            </h2>
            <p className="mt-3 text-sm text-gray-700">
              「{title}」を削除します。
              <br />
              登録したふせんもすべて削除されます。
              <br />
              元に戻すことはできません。
            </p>

            {errorMessage && <p className="mt-3 text-sm text-red-600">{errorMessage}</p>}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex-1 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white py-2 rounded-sm font-semibold"
              >
                {isDeleting ? '削除中...' : '削除する'}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={isDeleting}
                className="flex-1 border border-gray-300 hover:bg-gray-100 py-2 rounded-sm"
              >
                キャンセル
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
