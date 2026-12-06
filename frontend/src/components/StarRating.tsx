// 評価（★1〜5）を表示する部品（表示専用）
// 例：3 → ★★★☆☆（塗りつぶし3つ、薄い色2つ）
export default function StarRating({ rating }: { rating: number | null }) {
  if (rating === null) {
    return <span className="text-sm text-gray-400">未評価</span>;
  }

  return (
    <span className="text-amber-500" aria-label={`評価 ${rating} / 5`}>
      {'★'.repeat(rating)}
      <span className="text-gray-300">{'★'.repeat(5 - rating)}</span>
    </span>
  );
}
