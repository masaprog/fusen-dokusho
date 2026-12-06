import { cookies } from 'next/headers';
import { AUTH_TOKEN, API_BASE_URL } from '@/lib/auth';

// サーバー側（async の page.tsx など）からバックエンドのAPIを呼ぶための関数
// ブラウザのCookie（ログインの入館証）を、バックエンドにそのまま渡す
// ※ ブラウザ側（'use client' のコンポーネント）では使えない。そちらは fetch('/api/...') を使う
export async function serverFetch(path: string): Promise<Response> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_TOKEN)?.value;

  return fetch(`${API_BASE_URL}${path}`, {
    headers: token ? { Cookie: `${AUTH_TOKEN}=${token}` } : {},
    cache: 'no-store', // 毎回最新のデータを取得する
  });
}
