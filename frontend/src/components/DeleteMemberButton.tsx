"use client"; // クライアント（ブラウザ）側で動作

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface DeleteMemberButtonProps {
  memberId: number;
  name: string;
  bookCount: number;
}

// メンバー管理の「削除」ボタンと、削除の確認ダイアログ
// （本の削除で作った DeleteBookButton と同じ作り）
export default function DeleteMemberButton({
  memberId,
  name,
  bookCount,
}: DeleteMemberButtonProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // ダイアログが開いているときは、Esc キーで閉じられるようにする
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleDelete = async () => {
    setIsDeleting(true);
    setErrorMessage("");

    try {
      const res = await fetch(`/api/admin/members/${memberId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setIsOpen(false);
        router.push("/admin/members?deleted=1");
        router.refresh();
        return;
      }
      const data = await res.json();
      setErrorMessage(data.error || "削除に失敗しました。");
    } catch {
      setErrorMessage("通信エラーが発生しました。");
    }
    setIsDeleting(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="text-sm border border-red-400 text-red-600 hover:bg-red-50 px-3 py-1 rounded-sm"
      >
        削除
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`delete-member-title-${memberId}`}
        >
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-sm text-left">
            <h2
              id={`delete-member-title-${memberId}`}
              className="text-lg font-bold"
            >
              このメンバーを削除しますか？
            </h2>
            <p className="mt-3 text-sm text-gray-700">
              「{name}」を削除します。
              <br />
              このメンバーの本（{bookCount}冊）とふせんも、すべて削除されます。
              <br />
              元に戻すことはできません。
            </p>

            {errorMessage && (
              <p className="mt-3 text-sm text-red-600">{errorMessage}</p>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex-1 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white py-2 rounded-sm font-semibold"
              >
                {isDeleting ? "削除中..." : "削除する"}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={isDeleting}
                className="flex-1 border border-gray-300 hover:bg-gray-100 py-2 rounded-sm"
              >
                キャンセル
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
