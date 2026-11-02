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

    // 作品に登場するキャラ一覧
    const [charasInWork, setCharasInWork] = useState<{ id: string; name: string }[]>([]);
    // 新規キャラ追加用の入力State
    const [newCharaName, setNewCharaName] = useState<string>('');

    // =========================
    const searchParams = useSearchParams(); // URL解析用
    const workId = searchParams.get('id'); // URLから?id=xxxの値を取り出す

    const fetchWorkData = async() => {
        if (!workId) return;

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

        // キャラ
        const{ data: workData, error: workError } = await supabase
            .from('works')
            .select(`
                *,
                character_works ( 
                    characters(
                        id,
                        name
                    )
                )
            `)
            .eq('id', workId)
            .single();

        if (workError) {
            console.error("作品に紐づくキャラ取得エラー:", workError);
        } else if (workData){
            // workData.character_worksからキャラの情報を抽出
            const extractedCharacters = workData.character_works
                ?.map((cw: any) => cw.characters) // 中間テーブルからcharactersを取り出す
                .filter(Boolean) || []; // 空データを除外
               
            setCharasInWork(extractedCharacters);
        }
    };

    // 編集対象の作品を表示
    useEffect(() => {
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
            return;
        }
        console.log('保存成功!:', data);

        // ------------
        // 紐づいているキャラのカスタム項目も更新（追加のみ）
        const { data: relationData, error: relationError } = await supabase
            .from('character_works')
            .select('character_id')
            .eq('work_id', workId);

        if (relationError) {
            console.error("紐づいているキャラ取得エラー:", relationError.message);
        } else if (relationData && relationData.length > 0) {
            const characterIds = relationData.map(r => r.character_id);
            // キャラのIDと現在のカスタム項目を取得
            const { data: charactersData, error: charasFetchError } = await supabase
                .from('characters')
                .select('id, custom_fields')
                .in('id', characterIds);
            
            if (!charasFetchError && charactersData) {
                // 新しいデフォルト項目が足りてなければ追加
                for (const chara of charactersData) {
                    const currentFields: Record<string, string> = chara.custom_fields || {};
                    let hasChanges = false;
                    const updatedFields = { ...currentFields };

                    // 新しいデフォルト項目をチェックしキャラが持っていなかったら追加
                    custom_keysArray.forEach((key: string) => {
                        if (!(key in updatedFields)) {
                            updatedFields[key] = '';
                            hasChanges = true;
                        }
                    });
                    if (hasChanges) {
                        await supabase
                            .from('characters')
                            .update({ custom_fields: updatedFields })
                            .eq('id', chara.id);
                    }
                }
            }
        }
        console.log("作品情報の保存と、紐づくキャラのカスタム項目更新（追加のみ）完了！");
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
    // キャラ追加
    // ==============================
    const handleCharacterSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCharaName.trim() || !workId) return;

        // すでに同じ名前のキャラがDBに存在するか
        const { data: existingChara } = await supabase
            .from('characters')
            .select('id, custom_fields')
            .eq('name', newCharaName.trim())
            .single();

        let targetCharaId = existingChara?.id;
        // カスタム項目
        let existingCustomFields: Record<string, string> = existingChara?.custom_fields || {};

        // 存在しない場合は新規作成
        if (!targetCharaId) {
            // 作品のデフォルトカスタム項目をキャラに設定
            const initialCustomFields: Record<string, string> = {};
            custom_keysArray.forEach(key => {
                initialCustomFields[key] = '';
            });

            const { data: newChara, error: insertError } = await supabase
                .from('characters')
                .insert({ 
                    name: newCharaName.trim(),
                    custom_fields: initialCustomFields
                })
                .select('id')
                .single();
            if (insertError) {
                console.error("キャラ新規作成エラー:", insertError.message);
                return;
            }
            targetCharaId = newChara.id;
        } else {
            // すでに存在すキャラの場合、カスタム項目を更新
            let hasChanges = false;
            const updateCustomFields = { ...existingCustomFields };

            custom_keysArray.forEach(key => {
                if (!(key in updateCustomFields)) {
                    updateCustomFields[key] = ''; // カスタム項目がなければ更新
                    hasChanges = true;
                }
            });
            // キャラのデータも更新
            if (hasChanges) {
                await supabase
                    .from('characters')
                    .update({ custom_fields: updateCustomFields })
                    .eq('id', targetCharaId);
            }
        }

        // 中間テーブルに紐づけ登録
        const { error: relationError } = await supabase
            .from('character_works')
            .upsert({
                work_id: workId,
                character_id: targetCharaId,
            }, { onConflict: 'character_id, work_id'});
        if (relationError) {
            console.log("紐づけエラー:", relationError.message);
        } else {
            setNewCharaName(''); // 入力欄をクリア
            fetchWorkData(); // キャラ一覧を再取得して画面更新
        }
    };

    // ==============================
    // キャラ一覧に戻る
    // ==============================
    const BackToWorksPage = () => {
        router.push(`/works`);
    };

    // 各キャラページへ
    const GoToCharaEditPage = (id: string) => {
        router.push(`/characters/create?id=${id}`);
    }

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

            {/* キャラクター一覧＆追加セクション */}
            <fieldset>
                <legend>登場キャラクター</legend>
                
                {/* 新規キャラ追加用フォーム */}
                <form onSubmit={handleCharacterSubmit} style={{ marginBottom: '15px' }}>
                    <input
                        type="text"
                        placeholder="新しいキャラクター名"
                        value={newCharaName}
                        onChange={(e) => setNewCharaName(e.target.value)}
                    />
                    <button type="submit" style={{ marginLeft: '8px' }}>+ キャラを追加</button>
                </form>

                {/* キャラ一覧の表示（改行して1行ずつ、クリックで詳細へ） */}
                {charasInWork.length === 0 ? (
                    <p>登録されているキャラクターはいません</p>
                ) : (
                    <ul>
                        {charasInWork.map((char) => (
                            <li key={char.id} style={{ marginBottom: '6px' }}>
                                <button 
                                    type="button" 
                                    onClick={() => GoToCharaEditPage(char.id)}
                                    style={{ background: 'none', border: 'none', color: 'blue', textDecoration: 'underline', cursor: 'pointer', padding: 0, font: 'inherit' }}
                                >
                                    {char.name}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </fieldset>
            <br />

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