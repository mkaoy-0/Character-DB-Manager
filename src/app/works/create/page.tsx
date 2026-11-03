// 作品編集ページ

'use client';

import { useState, useEffect, Suspense } from "react"; // useState:値が変わったときに画面を更新する
import { useSearchParams } from "next/navigation"; // URLから作品idを読み取る
import { useRouter } from "next/navigation";

import * as workService from "@/app/services/workService";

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
    
    const [image_urls, setImage_urls] = useState<string>('');
    const imageArray = image_urls.split(',').map(k => k.trim()).filter(k => k !== '');

    /// JSONB (glossary) 
    // 送信直前にオブジェクト形式に組み立てる
    //const glossaryObj = glossaryTerm ? { [glossaryTerm]: glossaryDesc } : {};
    // リストみたいにして複数管理できるように
    const [glossaryList, setGlossaryList] = useState<GlossaryItem[]>([
        { term: '', description: '' }
    ]);

    // 作品に登場するキャラ一覧
    const [charasInWork, setCharasInWork] = useState<{ id: string; name: string; custom_fields: Record<string, string> }[]>([]);
    // 新規キャラ追加用の入力State
    const [newCharaName, setNewCharaName] = useState<string>('');

    // =========================
    const searchParams = useSearchParams(); // URL解析用
    const workId = searchParams.get('id'); // URLから?id=xxxの値を取り出す

    // =========================
    // LoadingUI設定用
    const [isLoading, setIsLoading] = useState(false);

    const fetchWorkData = async() => {
        if (!workId) return;
        setIsLoading(true);
        try {
            const [data, workData] = await Promise.all([
                workService.fetchWorkDataById(workId),
                workService.fetchCharasByWork(workId)
            ]);
            // 作品データが取得できた場合、フォームにセット
            if (data) {
                // 取得したデータをそれぞれのStateにセットして表示
                setFormData(prev => ({
                    ...prev,
                    ...data, // dataの中身を一気に上書き展開
                }));

                if (data.default_custom_keys) {
                    setDefault_custom_keys(data.default_custom_keys.join('、'));
                }

                if (data.image_urls) {
                    setImage_urls(data.image_urls.join(','));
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

            // 作品に紐づくキャラ一覧を取得
            if (workData){
                // workData.character_worksからキャラの情報を抽出
                const extractedCharacters = workData.character_works
                    ?.map((cw: any) => cw.characters) // 中間テーブルからcharactersを取り出す
                    .filter(Boolean) || []; // 空データを除外
               
                setCharasInWork(extractedCharacters);
            }
        } catch (error) {
            alert("作品情報取得エラー");
        } finally {
            setIsLoading(false);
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

        if (!workId) return;
        const updateData = {
            ...formData,
            default_custom_keys: custom_keysArray,
            image_urls: imageArray,
            glossary: glossaryObj,
        };
        try {
            setIsLoading(true);
            await workService.updateWork(workId, updateData);
        } catch (error) {
            alert("作品情報の保存エラー");
        } finally {
            setIsLoading(false);
        }

        // ------------
        // 紐づいているキャラのカスタム項目も更新（追加のみ）
        if (charasInWork && charasInWork.length > 0) {
            // 新しいデフォルト項目が足りてなければ追加
            for (const chara of charasInWork) {
                const currentFields: Record<string, string> = chara.custom_fields || {};
                try {
                    await workService.updateCharaCustomFieldByWorkPage(chara.id, currentFields, custom_keysArray);
                } catch (error) {
                    alert("キャラのカスタム項目更新エラー")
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

    try {
        // すでに同じ名前のキャラがDBに存在するかチェック
        const result = await workService.checkExistingCharaByName(newCharaName);
        if (!result.success) return;

        let targetCharaId = result.existingChara?.id;
        let existingCustomFields: Record<string, string> = result.existingChara?.custom_fields || {};

        // 存在しない場合は新規作成
        if (!targetCharaId) {
            const newChara = await workService.createNewCharaFromWorkPage(newCharaName, custom_keysArray);
            targetCharaId = newChara.id;
        } else {
            // 存在する場合はそのキャラのカスタム項目を更新
            await workService.updateCharaCustomFieldByWorkPage(targetCharaId, existingCustomFields, custom_keysArray);
        }

        // 中間テーブルに紐づけ登録
        await workService.insertChara_WorkByworkId(workId, targetCharaId);

        // 入力欄クリア、画面のキャラ一覧を再取得して反映
        setNewCharaName('');
        await fetchWorkData();

    } catch (error: any) {
        console.error("キャラ追加エラー:", error.message);
        alert("キャラの追加に失敗");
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
                    <textarea name="overview" value={formData.overview} onChange={handleChange} />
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