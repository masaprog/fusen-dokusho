import Link from 'next/link';
import { serverFetch } from '@/lib/api';
import { type AdminStats } from '@/types/admin';

// 管理者TOPページ（/admin）
// ※ proxy.ts で、管理者以外はここに入れないようにしている
export default async function AdminTopPage() {
  const res = await serverFetch('/api/admin/stats');
  if (!res.ok) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-8">
        <p className="text-red-600">集計の取得に失敗しました。時間をおいて再度お試しください。</p>
      </main>
    );
  }
  const { stats }: { stats: AdminStats } = await res.json();

  // 集計の数字（データベースの実際の値）
  const numbers = [
    { label: '登録メンバー数', value: stats.memberCount, unit: '人' },
    { label: '登録された本', value: stats.bookCount, unit: '冊' },
    { label: '登録されたふせん', value: stats.memoCount, unit: '枚' },
  ];

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">管理メニュー</h1>

      {/* 集計：スマホでは縦に1列、PCでは横に3列 */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {numbers.map((n) => (
          <div key={n.label} className="bg-white border-t-4 border-gray-700 shadow-sm rounded p-4">
            <p className="text-sm text-gray-500">{n.label}</p>
            <p className="mt-1 text-3xl font-bold">
              {n.value.toLocaleString()}
              <span className="ml-1 text-base font-normal">{n.unit}</span>
            </p>
          </div>
        ))}
      </section>

      {/* 管理メニューのカード（クリックで各管理画面へ） */}
      <section className="mt-8">
        <Link
          href="/admin/members"
          className="block bg-white shadow-sm hover:shadow-md rounded p-6 border border-gray-200"
        >
          <h2 className="text-lg font-bold">メンバー管理</h2>
          <p className="mt-1 text-sm text-gray-600">登録メンバーの一覧・検索・削除</p>
        </Link>
      </section>
    </main>
  );
}
