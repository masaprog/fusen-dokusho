"use client"; // クライアント（ブラウザ）側で動作（タイマーを使うため）

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface FlashMessageProps {
  message: string; // 表示するメッセージ（例：「更新しました」）
  duration?: number; // 表示しておく時間（ミリ秒）。初期値は3秒
}

// URL から消す「メッセージ用のパラメータ」
const MESSAGE_PARAMS = [
  "created",
  "updated",
  "deleted",
  "registered",
  "logged-out",
];

// フェードアウトにかける時間（ミリ秒）。className の duration-500 と合わせる
const FADE_MS = 500;

// 「更新しました」などを画面の上に表示して、数秒後にフェードアウトさせる部品
export default function FlashMessage({
  message,
  duration = 3000,
}: FlashMessageProps) {
  const router = useRouter();
  // visible：表示中 → fading：消えている途中 → hidden：消えた
  const [phase, setPhase] = useState<"visible" | "fading" | "hidden">(
    "visible",
  );

  useEffect(() => {
    // ① duration 秒後に、フェードアウトを始める
    const fadeTimer = setTimeout(() => setPhase("fading"), duration);

    // ② フェードアウトが終わったら、非表示にして URL から ?updated=1 などを消す
    //    （消さないと、ページを再読み込みしたときにまたメッセージが出てしまう）
    const hideTimer = setTimeout(() => {
      setPhase("hidden");
      const url = new URL(window.location.href);
      MESSAGE_PARAMS.forEach((key) => url.searchParams.delete(key));
      router.replace(url.pathname + url.search, { scroll: false });
    }, duration + FADE_MS);

    // 画面を離れたときは、タイマーを止める（後片付け）
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [duration, router]);

  if (phase === "hidden") return null;

  return (
    // fixed：画面の上のほうに重ねて表示する（消えたときに、下の内容がガタッと動かない）
    // transition-opacity：透明度をなめらかに変える
    <p
      role="status"
      className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-green-100 text-green-800 px-6 py-3 rounded shadow-lg transition-opacity duration-500 ${
        phase === "fading" ? "opacity-0" : "opacity-100"
      }`}
    >
      {message}
    </p>
  );
}
