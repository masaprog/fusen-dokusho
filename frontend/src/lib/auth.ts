import { cookies } from 'next/headers';

// ログイン中のユーザーの型定義（バックエンドの /api/users/me が返すJSONと同じ形）
export type AuthUser = {
  userId: number;
  name: string;
  email: string;
  isAdmin: boolean;
};

// ログインの入館証（JWT）を入れているCookieの名前
// バックエンドの handler/auth.go の AuthTokenCookieName と同じ名前にする
export const AUTH_TOKEN = 'authToken';

// バックエンドのURL（サーバー側からバックエンドを呼ぶときに使う）
export const API_BASE_URL = process.env.API_BASE_URL || 'http://backend:8080';

// ログイン中のユーザー情報を取得する（ログインしていなければ null）
// ※ サーバー側（layout.tsx など）でだけ使える関数
export async function getAuthUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_TOKEN)?.value;
  if (!token) {
    return null; // Cookieがない ＝ ログインしていない
  }

  try {
    // Cookieをバックエンドに渡して、トークンが本物か確認してもらう
    const res = await fetch(`${API_BASE_URL}/api/users/me`, {
      headers: { Cookie: `${AUTH_TOKEN}=${token}` },
      cache: 'no-store', // 毎回最新の情報を取得する
    });

    if (!res.ok) {
      return null; // トークンが無効・期限切れ
    }

    return (await res.json()) as AuthUser;
  } catch (err) {
    console.error('ログイン情報の取得に失敗しました:', err);
    return null;
  }
}
