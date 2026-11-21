'use client';

import { useState, useEffect } from "react"; 
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

// 作品一覧ページ
export default function WorksPage() {
    const router = useRouter(); // ページ遷移用
    const [worksList, setWorksList] = useState<any[]>([]); // 作品一覧を保持するState

    // 画面を開いたときに作品一覧を取得
    // useEffect:画面が表示された瞬間に一回だけ実行（void Start()と同じ）
    useEffect(() => {
        const fetchWorks = async() => {
            const { data, error } = await supabase
                .from('works')
                .select('*');

            if (error) {
                console.error("works取得エラー:", error);
            } else {
                setWorksList(data || []);
            }
        };
        fetchWorks();
    }, []);

    // 作品追加ボタンを押したときの処理
    const handleAddWorks = async() => {
        const { data, error } = await supabase
            .from('works')
            .insert([
                { title: "無題" }
            ])
            .select(); // データを返す
        
        if (error) {
            console.error("新規作品保存エラー:", error);
            return;
        }

        // 追加したデータのIDを取り出す
        const newId = data[0].id;

        // IDを持たせた状態で編集画面へジャンプ
        router.push(`/works/create?id=${newId}`);
    };

    // 既存の作品をクリックしたとき
    const handleEditWork = (id: string) => {
       // router.push(`/works/create?id=${id}`);
        router.push(`/works/${id}/edit`);
    };

    // ====================
    // トップへ
    // ====================
    const BackToTopPage = () => {
        router.push(`/`);
    }

    return(
        <main style={{ padding: '20px' }}>
            <h1>作品一覧</h1>
            <ul>
                {/* 作品を表示 */}
                {worksList.map((k) => (
                    <li key={k.id} style={{ marginBottom: '8px'}}>
                        {/* クリックで作品IDを渡す */}
                        <span
                            onClick={() => handleEditWork(k.id) /* ()=>:押されたときだけ実行する */}
                            style={{cursor: 'pointer', color: 'blue', textDecoration: 'underline'}}
                        >
                            {k.title}
                        </span>
                    </li>
                ))}
            </ul>

            {/* 追加ボタン */}
            <button type="button" onClick={handleAddWorks}>
                作品を追加
            </button>

            <button type="button" onClick={BackToTopPage}>
                トップへ戻る
            </button>
        </main>
    );
}