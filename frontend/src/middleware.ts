import { type NextRequest, NextResponse } from 'next/server';
import { AUTH_TOKEN, API_BASE_URL, type AuthUser } from '@/lib/auth';

// ページを表示する「前」に実行されるチェック（玄関の鍵）
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 管理者ログイン画面は、ログインしていなくても開けるようにする
  // （ここもチェックすると、ログインするための画面に入れなくなってしまう）
  if (pathname === '/admin/login') {
    return NextResponse.next();
  }

  const isAdminPage = pathname.startsWith('/admin');

  // Cookieから入館証（JWT）を取り出す
  const token = request.cookies.get(AUTH_TOKEN)?.value;
  if (!token) {
    return redirectToLogin(request, isAdminPage);
  }

  try {
    // 入館証が本物か、バックエンドに確認してもらう
    const res = await fetch(`${API_BASE_URL}/api/users/me`, {
      headers: { Cookie: `${AUTH_TOKEN}=${token}` },
    });

    // 偽物・期限切れなら、Cookieを消してログイン画面へ
    if (!res.ok) {
      const response = redirectToLogin(request, isAdminPage);
      response.cookies.delete({ name: AUTH_TOKEN, path: '/' });
      return response;
    }

    // 管理者ページなのに、管理者でなければ管理者ログイン画面へ
    const user = (await res.json()) as AuthUser;
    if (isAdminPage && !user.isAdmin) {
      return redirectToLogin(request, true);
    }

    // すべてのチェックに合格：ページを表示する
    return NextResponse.next();
  } catch (err) {
    console.error('ログインチェックでエラーが発生しました:', err);
    return redirectToLogin(request, isAdminPage);
  }
}

// ログイン画面へ移動させる
// ログイン後に元のページへ戻れるように、?redirect=元のページ をつける
function redirectToLogin(request: NextRequest, isAdminPage: boolean) {
  const loginPath = isAdminPage ? '/admin/login' : '/login';
  const loginUrl = new URL(loginPath, request.url);
  loginUrl.searchParams.set('redirect', request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(loginUrl);
}

// このチェックを実行するページ（ログインが必要なページ）
// :path* は「その下のページ全部」という意味
export const config = {
  matcher: ['/books/:path*', '/account/:path*', '/admin/:path*'],
};
