'use client';

import { Suspense } from "react";
import { useRouter } from "next/navigation"; // useRouter:ページ遷移用
import { useWorkEdit } from "../hooks/useWorkEdit";

// 作品追加・編集ページ
function CreateWorkForm() {
    const router = useRouter(); // ページ遷移用

    // 司令塔フックから必要なものだけをスッキリ受け取る
    const {
        formData,
        default_custom_keys,
        glossaryList,
        charasInWork,
        isLoading,
        newCharaName,
        setNewCharaName,
        handleChange,
        handleChangeCustomKeys,
        handleAddGlossaryRow,
        handleGlossaryChange,
        handleSubmit,
        handleCharacterSubmit,
    } = useWorkEdit();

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

    if (isLoading) {
        return <div style={{ padding: '20px' }}>読み込み中...</div>;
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