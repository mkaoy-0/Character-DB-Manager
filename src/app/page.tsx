'use client'

import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

// Home関数＝トップページにアクセスされたときに自動的に呼び出すメイン関数
export default function Home() {
  const router = useRouter(); // ページ遷移用

  // ==============================
  // ページ移動
  // ==============================
  const GoToWorksPage = () => {
      router.push(`/works`);
  };
  const GoToCharasPage = () => {
      router.push(`/characters`);
  };

  return (
    <main style={{ padding: '20px' }}>
      <button type="button" onClick={GoToWorksPage}>
        作品一覧へ
      </button>
      <button type="button" onClick={GoToCharasPage}>
        キャラ一覧へ
      </button>
    </main>
  );
}