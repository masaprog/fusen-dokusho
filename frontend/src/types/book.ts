// 読書ステータス（バックエンド・DBと同じ値）
export type BookStatus = 'want_to_read' | 'reading' | 'finished';

// ステータスの選択肢（画面に出す日本語の名前とセット）
export const STATUS_OPTIONS: { value: BookStatus; label: string }[] = [
  { value: 'want_to_read', label: '読みたい' },
  { value: 'reading', label: '読書中' },
  { value: 'finished', label: '読了' },
];

// ステータスの値 → 日本語の名前
export const STATUS_LABELS: Record<BookStatus, string> = {
  want_to_read: '読みたい',
  reading: '読書中',
  finished: '読了',
};

// 本のデータ（バックエンドの BookResponse と同じ形）
// 「| null」は、値がないこと（DBのNULL）があるという意味
export type Book = {
  id: number;
  title: string;
  author: string | null;
  status: BookStatus;
  rating: number | null;
  genreId: number | null;
  genreName: string | null;
  createdAt: string;
  updatedAt: string;
};

// ジャンルのデータ（バックエンドの GenreResponse と同じ形）
export type Genre = {
  id: number;
  name: string;
};
