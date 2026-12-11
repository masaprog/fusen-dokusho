'use client'; // クライアント（ブラウザ）側で動作

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import UserForm from '@/components/UserForm';

interface AccountEditFormProps {
  initialValues: { name: string; email: string };
}

// アカウント編集フォーム（会員登録で作った UserForm を使い回す）
export default function AccountEditForm({ initialValues }: AccountEditFormProps) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');

    const formData = new FormData(e.currentTarget);
    const name = (formData.get('name') as string).trim();
    const email = (formData.get('email') as string).trim();

    if (!name || !email) {
      setErrorMessage('ユーザー名とメールアドレスを入力してください。');
      return;
    }

    try {
      // 会員情報の編集API（go-samurai-store から持ってきた UpdateUserHandler）
      const res = await fetch('/api/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email }),
      });

      if (res.ok) {
        // 成功：アカウント画面へ戻って「更新しました」を表示する
        router.push('/account?updated=1');
        router.refresh();
      } else {
        // 例：メールアドレスが他の会員と重複している
        const data = await res.json();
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
      {/* withPassword を指定しないので、パスワードの入力欄は出ない */}
      <UserForm onSubmit={handleSubmit} initialValues={initialValues} submitLabel="更新する" />
      <p className="text-center mt-4">
        <Link href="/account" className="text-sm text-gray-600 hover:underline">キャンセル</Link>
      </p>
    </>
  );
}
