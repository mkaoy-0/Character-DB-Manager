// 作品編集ページ

'use client';

import { useState, useEffect, Suspense } from "react"; // useState:値が変わったときに画面を更新する
import { supabase } from "@/lib/supabase";
import { useSearchParams } from "next/navigation"; // URLから作品idを読み取る
import { useRouter } from "next/navigation";

// 型定義
type GlossaryItem = {
    term: string; // 用語
    description: string; // 説明
};

// 作品追加・編集ページ
function CreateWorkForm() {
    const router = useRouter(); // ページ遷移用

    // 入力フォームのState
    // 単純なテキスト
    const [formData, setFormData] = useState({
        title: '',
        kana: '',
        release_date: '',
        synopsis: '',
        details: '',
        overview: '',
    });

    // 配列
    const [default_custom_keys, setDefault_custom_keys] = useState<string>('');
    const splitArray = default_custom_keys.split('、');
    const trimArray = splitArray.map(k => k.trim()); // 前後の余計なスペース削除
    const custom_keysArray = trimArray.filter(k => k !== ''); // 空じゃなければ配列に入れる
    
    /// JSONB (glossary) 
    // 送信直前にオブジェクト形式に組み立てる
    //const glossaryObj = glossaryTerm ? { [glossaryTerm]: glossaryDesc } : {};
    // リストみたいにして複数管理できるように
    const [glossaryList, setGlossaryList] = useState<GlossaryItem[]>([
        { term: '', description: '' }
    ]);

    // =========================
    const searchParams = useSearchParams(); // URL解析用
    const workId = searchParams.get('id'); // URLから?id=xxxの値を取り出す

    // 編集対象の作品を表示
    useEffect(() => {
        if (!workId) return;

        const fetchWorkData = async() => {
            const { data, error } = await supabase
                .from('works')
                .select('*')
                .eq('id', workId)
                .single(); // 1件だけ取得

            if (error) {
                console.error("取得エラー:", error);
                return;
            } 

            if (data) {
                // 取得したデータをそれぞれのStateにセットして表示
                setFormData({
                    title: data.title || '',
                    kana: data.kana || '',
                    release_date: data.release_date || '',
                    synopsis: data.synopsis || '',
                    details: data.details || '',
                    overview: data.overview || '',
                });

                if (data.default_custom_keys) {
                    setDefault_custom_keys(data.default_custom_keys.join('、'));
                }

                if (data.glossary) {
                    // data.glossary は {"魔法": "説明"} のようなオブジェクト
                    // Object.entries() で [ ["魔法", "説明"], ["HP", "体力"] ] のような配列に変換
                    const glossaryArray = Object.entries(data.glossary).map(([term, description]) => ({
                        term: term,
                        description: description as string,
                    }));

                    // 用語が1つも登録されていなければ、最低1行分の空行を用意する
                    if (glossaryArray.length > 0) {
                        setGlossaryList(glossaryArray);
                    } else {
                        setGlossaryList([
                            { term: '', description: ''}
                        ]);
                    }
                }
            }
        };
        fetchWorkData();
    }, [workId]); // workIdが変わったときに実行


    // =============================
    // Submitした（編集完了ボタンが押された）ときの処理
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault(); // フォームのデフォルトの送信動作（リロード）をキャンセルする

        const { data, error } = await supabase
            .from('works')
            .update([
                { 
                    title: formData.title,
                    kana: formData.kana,
                    release_date: formData.release_date,
                    synopsis: formData.synopsis,
                    details: formData.details,
                    overview: formData.overview,
                    default_custom_keys: custom_keysArray,
                    glossary: glossaryObj
                }
            ])
            .eq('id', workId);
        
        if (error) {
            console.error('保存エラー:', error.message);
        } else {
            console.log('保存成功!:', data);
        }
    };

    // =============================
    // 入力フォームの値が変更されるたびに呼び出される処理
    // 通常テキスト
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData({
            ...formData, // 既存のフォームデータを保持
            [name]: value, // 変更されたフォームデータだけを更新
        });
    };
    // 配列
    const handleChangeCustomKeys = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setDefault_custom_keys(e.target.value);
    };
    // JSONB
    // 新たな用語が追加されたとき（追加ボタンが押されたとき）
    const handleAddGlossaryRow = () => {
        setGlossaryList([
            ...glossaryList,
            { term: '', description: ''} // 新しい空っぽの行を1個追加
        ]);
    }
    // 行の文字が書き換わったときの処理
    const handleGlossaryChange = (index: number, field: 'term' | 'description', value: string) => {
        const updatedList = [...glossaryList]; // 今のリストをコピー
        updatedList[index][field] = value; // 指定された行の指定されたフィールドを更新
        setGlossaryList(updatedList); // 更新されたリストをセット
    };

    // 送信直前に、リストをオブジェクトに変換する処理
    const glossaryObj = glossaryList.reduce(
        (acc, item) => {
            if (item.term) { // 用語名が空でなければ
                acc[item.term] = item.description; // 箱に追加する
            }
            return acc;
        }, 
        {} as Record<string, string> // 初期値は空の辞書型オブジェクト
    );

    // ==============================
    // キャラ一覧に戻る
    // ==============================
    const BackToWorksPage = () => {
        router.push(`/works`);
    };

    return(
        <main style={{ padding: '20px' }}>
            <h1>作品編集</h1>
            <form onSubmit={handleSubmit}>
                <label>
                    title:
                    <input type="text" name="title" value={formData.title} onChange={handleChange} />
                </label>
                <br />
                <label>
                    kana:
                    <input type="text" name="kana" value={formData.kana} onChange={handleChange} />
                </label>
                <br />
                <label>
                    release_date:
                    <input type="text" name="release_date" value={formData.release_date} onChange={handleChange} />
                </label>
                <br />
                <label>
                    synopsis:
                    <textarea name="synopsis" value={formData.synopsis} onChange={handleChange} />
                </label>
                <br />
                <label>
                    details:
                    <textarea name="details" value={formData.details} onChange={handleChange} />
                </label>
                <br />
                <label>
                    overview:
                    <textarea name="details" value={formData.overview} onChange={handleChange} />
                </label>
                <br />

                {/* Glossaryの入力欄（用語と説明） */}
                <fieldset>
                    <legend>Glossary (用語)</legend>
                    {/* リストをループさせて、要素の数だけインプット欄を並べる */}
                    {glossaryList.map((item, index) => (
                        <div key={index} style={{ marginBottom: '10px' }}>
                            <input
                                type="text"
                                placeholder="用語名"
                                value={item.term}
                                onChange={(e) => handleGlossaryChange(index, 'term', e.target.value)}         
                            />
                            {' : '}
                            <input
                                type="text"
                                placeholder="説明"
                                value={item.description}
                                onChange={(e) => handleGlossaryChange(index, 'description', e.target.value)}         
                            />
                        </div>
                    ))}
                    {/* 行を追加するボタン */}
                    <button type="button" onClick={handleAddGlossaryRow}>
                        + 用語を追加                    
                    </button>
                </fieldset>
                <br />
                
                <label>
                    default_custom_keys:
                    <input type="text" name="default_custom_keys" value={default_custom_keys} onChange={handleChangeCustomKeys} />
                </label>
                <br />

                <input type="submit" value="Submit" />
            </form>

            <button type="button" onClick={BackToWorksPage}>
                作品一覧へ戻る
            </button>
        </main>
    );
};


export default function CreageWorkPage() {
    return (
        <Suspense fallback={<div>読み込み中...</div>}>
            <CreateWorkForm />
        </Suspense>
    );
}