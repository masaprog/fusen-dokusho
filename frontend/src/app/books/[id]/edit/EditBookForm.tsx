'use client'; // クライアント（ブラウザ）側で動作

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import BookForm from '@/components/BookForm';
import { type Book, type Genre } from '@/types/book';

interface EditBookFormProps {
  book: Book; // 今の本の内容（入力欄の初期値になる）
  genres: Genre[]; // ジャンルの選択肢
}

// 本の編集フォーム（送信処理を担当する）
export default function EditBookForm({ book, genres }: EditBookFormProps) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');
    setFieldErrors({});

    const formData = new FormData(e.currentTarget);
    const title = (formData.get('title') as string).trim();
    const author = (formData.get('author') as string).trim();
    const status = formData.get('status') as string;
    const genreValue = formData.get('genreId') as string;
    const ratingValue = formData.get('rating') as string;

    // 空文字は null、それ以外は数値にする
    const genreId = genreValue === '' ? null : Number(genreValue);
    const rating = ratingValue === '' ? null : Number(ratingValue);

    if (!title) {
      setFieldErrors({ title: 'タイトルを入力してください' });
      return;
    }

    try {
      // PUT は「今のデータを、送った内容で置き換える」ときに使う
      const res = await fetch(`/api/books/${book.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, author, status, genreId, rating }),
      });

      if (res.ok) {
        // 成功：詳細画面へ戻って「更新しました」を表示する
        router.push(`/books/${book.id}?updated=1`);
        router.refresh();
      } else {
        const data = await res.json();
        setFieldErrors(data.fields ?? {});
        setErrorMessage(data.error || '更新に失敗しました。');
      }
    } catch {
      setErrorMessage('通信エラーが発生しました。');
    }
  };

  return (
    <>
      {errorMessage && (
        <p className="text-red-600 text-center mb-4">{errorMessage}</p>
      )}
      <BookForm
        onSubmit={handleSubmit}
        genres={genres}
        fieldErrors={fieldErrors}
        submitLabel="更新する"
        cancelHref={`/books/${book.id}`}
        showRating
        initialValues={{
          title: book.title,
          author: book.author ?? '',
          status: book.status,
          genreId: book.genreId,
          rating: book.rating,
        }}
      />
    </>
  );
}
