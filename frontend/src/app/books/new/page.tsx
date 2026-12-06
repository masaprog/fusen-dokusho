'use client'; // クライアント（ブラウザ）側で動作

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import BookForm from '@/components/BookForm';
import { type Genre } from '@/types/book';

// 本の登録ページ（/books/new）
export default function NewBookPage() {
  const router = useRouter();
  const [genres, setGenres] = useState<Genre[]>([]); // ジャンルの選択肢
  const [errorMessage, setErrorMessage] = useState(''); // 全体のエラー
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({}); // 項目ごとのエラー

  // 画面を開いたときに、ジャンルの一覧を取得する
  useEffect(() => {
    fetch('/api/genres')
      .then((res) => res.json())
      .then((data) => setGenres(data.genres ?? []))
      .catch(() => setErrorMessage('ジャンルの取得に失敗しました。'));
  }, []);

  // フォーム送信時のイベントハンドラ
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');
    setFieldErrors({});

    const formData = new FormData(e.currentTarget);
    const title = (formData.get('title') as string).trim();
    const author = (formData.get('author') as string).trim();
    const status = formData.get('status') as string;
    const genreValue = formData.get('genreId') as string;
    // 「選択しない」は空文字なので null、それ以外は数値にする
    const genreId = genreValue === '' ? null : Number(genreValue);

    // 画面でも先にチェックする（バックエンドでもチェックしている）
    if (!title) {
      setFieldErrors({ title: 'タイトルを入力してください' });
      return;
    }

    try {
      const res = await fetch('/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, author, status, genreId }),
      });

      if (res.ok) {
        // 成功：本の一覧へ移動して「登録しました」を表示する
        router.push('/books?created=1');
        router.refresh();
      } else {
        // 失敗：項目ごとのエラーがあれば入力欄の下に表示する
        const data = await res.json();
        setFieldErrors(data.fields ?? {});
        setErrorMessage(data.error || '登録に失敗しました。');
      }
    } catch {
      setErrorMessage('通信エラーが発生しました。');
    }
  };

  return (
    <main className="max-w-xl mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold mb-6">本の登録</h1>

      {errorMessage && (
        <p className="text-red-600 text-center mb-4">{errorMessage}</p>
      )}

      <BookForm
        onSubmit={handleSubmit}
        genres={genres}
        fieldErrors={fieldErrors}
        submitLabel="登録する"
        cancelHref="/books"
      />
    </main>
  );
}
