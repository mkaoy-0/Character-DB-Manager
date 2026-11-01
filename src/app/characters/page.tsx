// キャラ一覧ページ

'use client';

import { useState, useEffect } from "react"; 
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

// キャラ一覧を表示
export default function CharactersPage() {
    const router = useRouter(); // ページ遷移用
    const [charasList, setCharasList] = useState<any[]>([]); // 作品一覧を保持するState

    // 画面を開いたときに作品一覧を取得
    // useEffect:画面が表示された瞬間に一回だけ実行（void Start()と同じ）
    useEffect(() => {
        const fetchCharas = async() => {
            const { data, error } = await supabase
                .from('characters')
                .select('*');

            if (error) {
                console.error("characters取得エラー:", error);
            } else {
                setCharasList(data || []);
            }
        };
        fetchCharas();
    }, []);

    // 作品追加ボタンを押したときの処理
    const handleAddCharas = async() => {
        const { data, error } = await supabase
            .from('characters')
            .insert([
                { name: "名前" }
            ])
            .select(); // データを返す
        
        if (error) {
            console.error("新規キャラ保存エラー:", error);
            return;
        }

        // 追加したデータのIDを取り出す
        const newId = data[0].id;

        // IDを持たせた状態で編集画面へジャンプ
        router.push(`/characters/create?id=${newId}`);
    };

    // 既存のキャラをクリックしたとき
    const handleEditChara = (id: string) => {
        router.push(`/characters/create?id=${id}`);
    };

    // ====================
    // トップへ
    // ====================
    const BackToTopPage = () => {
        router.push(`/`);
    }

    return(
        <main style={{ padding: '20px' }}>
            <h1>キャラ一覧</h1>
            <ul>
                {/* キャラを表示 */}
                {charasList.map((k) => (
                    <li key={k.id} style={{ marginBottom: '8px'}}>
                        {/* クリックで作品IDを渡す */}
                        <span
                            onClick={() => handleEditChara(k.id) /* ()=>:押されたときだけ実行する */}
                            style={{cursor: 'pointer', color: 'blue', textDecoration: 'underline'}}
                        >
                            {k.name}
                        </span>
                    </li>
                ))}
            </ul>

            {/* 追加ボタン */}
            <button type="button" onClick={handleAddCharas}>
                キャラを追加
            </button>

            <button type="button" onClick={BackToTopPage}>
                トップへ戻る
            </button>
        </main>
    );
}