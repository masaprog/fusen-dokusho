// 管理者TOPの集計（バックエンドの AdminStatsResponse と同じ形）
export type AdminStats = {
  memberCount: number;
  bookCount: number;
  memoCount: number;
};

// メンバー一覧の1人分（バックエンドの AdminMemberResponse と同じ形）
export type AdminMember = {
  id: number;
  name: string;
  email: string;
  isAdmin: boolean;
  bookCount: number;
  createdAt: string;
};
