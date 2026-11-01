import { supabase } from "@/lib/supabase";

// Home関数＝トップページにアクセスされたときに自動的に呼び出すメイン関数
// async＝データ（今回はsupabaseから）が返ってくるまで次の処理に進まず待つ（非同期処理）を可能にする
// asyncによってデータが届いてから画面を組み立てる
export default async function Home() {
  const { data, error } = await supabase
    .from('works')
    .select('*')

  if (error) {
    console.error('Error fetching works:', error);
  } 

  return (
    <main style={{ padding: '20px' }}>
      <h1>作品一覧</h1>
      <ul>
        {data?.map((work) =>(
          <li key={work.id}>
            {work.title}: {work.description}
          </li>
        ))}
      </ul>
    </main>
  );
}