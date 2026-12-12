import Link from 'next/link';

interface PaginationProps {
  currentPage: number; // 今のページ
  totalPages: number; // 全部で何ページあるか
  hrefForPage: (page: number) => string; // そのページのURLを作る関数
}

// ページ送り（＜ 前へ　1　2　3　次へ ＞）
export default function Pagination({ currentPage, totalPages, hrefForPage }: PaginationProps) {
  // 1ページしかなければ、何も表示しない
  if (totalPages <= 1) return null;

  // [1, 2, 3, ...] というページ番号の配列を作る
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  const baseStyle = 'px-3 py-1 rounded-sm border';
  const disabledStyle = `${baseStyle} border-gray-200 text-gray-300`;

  return (
    <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="ページ送り">
      {currentPage > 1 ? (
        <Link href={hrefForPage(currentPage - 1)} className={`${baseStyle} border-gray-300 hover:bg-amber-50`}>
          ＜ 前へ
        </Link>
      ) : (
        <span className={disabledStyle}>＜ 前へ</span>
      )}

      {pages.map((p) =>
        p === currentPage ? (
          // 今のページは、色をつけてリンクにしない
          <span key={p} className={`${baseStyle} border-amber-500 bg-amber-500 text-white`} aria-current="page">
            {p}
          </span>
        ) : (
          <Link key={p} href={hrefForPage(p)} className={`${baseStyle} border-gray-300 hover:bg-amber-50`}>
            {p}
          </Link>
        ),
      )}

      {currentPage < totalPages ? (
        <Link href={hrefForPage(currentPage + 1)} className={`${baseStyle} border-gray-300 hover:bg-amber-50`}>
          次へ ＞
        </Link>
      ) : (
        <span className={disabledStyle}>次へ ＞</span>
      )}
    </nav>
  );
}
