// 日時の表示をまとめたファイル
// バックエンドから届く日時は UTC（例：2026-12-13T06:48:00Z）なので、
// 画面に出すときは必ずここで日本時間に変換する
//
// timeZone を指定するのが大事：
// 指定しないと、そのプログラムが動いている場所の時刻になる
// （サーバーのコンテナは UTC、ブラウザは日本時間 → 表示がずれる原因になる）

const TIME_ZONE = "Asia/Tokyo";

// 「2026/12/13」の形にする
export function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: TIME_ZONE,
  });
}

// 「2026/12/13 15:48」の形にする（時刻まで出したいとき）
export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("ja-JP", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  });
}
