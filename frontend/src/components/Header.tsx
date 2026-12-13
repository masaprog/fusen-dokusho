import Link from "next/link";
import { type AuthUser } from "@/lib/auth";

// ヘッダーに渡すデータ（props）の型定義
interface HeaderProps {
  user: AuthUser | null; // ログインしていなければ null
}

// メニューのリンクの共通スタイル
const linkStyle = "hover:text-amber-600";

// 全ページ共通のヘッダー
export default function Header({ user }: HeaderProps) {
  return (
    <header className="bg-amber-50 border-b border-amber-200">
      <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* アプリ名：ログイン中は本の一覧、ログイン前はTOPへ */}
        <Link
          href={user ? "/books" : "/"}
          className="text-xl font-bold text-amber-700"
        >
          ふせん読書
        </Link>

        <nav className="flex items-center gap-4 text-sm">
          {user ? (
            <>
              {/* 管理者のときだけ「管理画面」へのリンクを出す */}
              {user.isAdmin && (
                <>
                  <Link href="/admin" className={`${linkStyle} font-semibold`}>
                    管理画面
                  </Link>
                  <span className="text-gray-300">|</span>
                </>
              )}
              <Link href="/books" className={linkStyle}>
                本の一覧
              </Link>
              <span className="text-gray-300">|</span>
              <Link href="/account" className={linkStyle}>
                アカウント
              </Link>
              <span className="text-gray-300">|</span>
              {/* ログアウトはフォームでPOSTする（バックエンドがCookieを消してTOPへ戻してくれる） */}
              <form method="POST" action="/api/auth/logout">
                <button type="submit" className={`${linkStyle} cursor-pointer`}>
                  ログアウト
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={linkStyle}>
                ログイン
              </Link>
              <Link
                href="/register"
                className="bg-amber-500 hover:bg-amber-600 text-white px-3 py-1 rounded-sm"
              >
                新規登録
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
