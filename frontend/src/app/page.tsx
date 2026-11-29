"use client"; // ブラウザ側で動くコンポーネント

import { useEffect, useState } from "react";

export default function Home() {
  // APIから受け取ったメッセージを保存する
  const [message, setMessage] = useState("読み込み中...");

  // 画面が表示された直後に1回だけ実行される
  useEffect(() => {
    fetch("/api/sample")
      .then((res) => res.json())
      .then((data) => setMessage(data.message))
      .catch(() => setMessage("APIに接続できませんでした"));
  }, []);

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold">ふせん読書</h1>
      <p className="mt-4">バックエンドからのメッセージ：{message}</p>
    </main>
  );
}
