// キャラ編集ページ

'use client';

import { Suspense } from "react";
import { useRouter } from "next/navigation";
import { useCharaEdit } from "../hooks/useCharaEdit";

// キャラ追加・編集ページ
function CreateCharaForm() {
    const router = useRouter(); // ページ遷移用

    // 司令塔フックから必要なデータと関数をスッキリ受け取る
    const {
        charaId,
        formData,
        likes,
        dislikes,
        skills,
        customFields,
        relationships,
        allWorks,
        selectedWorkIds,
        isLoading,
        handleChange,
        handleArrayChange,
        handleAddCustomField,
        handleCustomFieldChange,
        handleRemoveCustomField,
        handleAddRelationship,
        handleRelationshipChange,
        handleRemoveRelationship,
        handleWorkChange,
        handleSubmit,
    } = useCharaEdit();

    // ==============================
    // キャラ一覧に戻る
    // ==============================
    const BackToCharasPage = () => {
        router.push(`/characters`);
    };

    if (isLoading) {
        return <div style={{ padding: '20px' }}>読み込み中...</div>;
    }

    return (
        <main style={{ padding: '20px' }}>
            <h1>キャラクター編集（ID: {charaId}）</h1>
            <form onSubmit={handleSubmit}>
                <label>
                    名前 (name):
                    <input type="text" name="name" value={formData.name} onChange={handleChange} />
                </label>
                <br />
                <label>
                    読み (kana):
                    <input type="text" name="kana" value={formData.kana} onChange={handleChange} />
                </label>
                <br />
                <label>
                    本名 (real_name):
                    <input type="text" name="real_name" value={formData.real_name} onChange={handleChange} />
                </label>
                <br />
                <label>
                    本名読み (real_name_kana):
                    <input type="text" name="real_name_kana" value={formData.real_name_kana} onChange={handleChange} />
                </label>
                <br />
                <label>
                    性別 (gender):
                    <input type="text" name="gender" value={formData.gender} onChange={handleChange} />
                </label>
                <br />
                <label>
                    年齢 (age):
                    <input type="text" name="age" value={formData.age} onChange={handleChange} />
                </label>
                <br />
                <label>
                    実年齢 (real_age):
                    <input type="text" name="real_age" value={formData.real_age} onChange={handleChange} />
                </label>
                <br />
                <label>
                    誕生日 (birthday):
                    <input type="text" name="birthday" value={formData.birthday} onChange={handleChange} />
                </label>
                <br />
                <label>
                    身長 (height):
                    <input type="text" name="height" value={formData.height} onChange={handleChange} />
                </label>
                <br />
                <label>
                    テーマカラー (theme_color):
                    <input type="text" name="theme_color" value={formData.theme_color} onChange={handleChange} />
                </label>
                <br />
                <label>
                    一人称 (first_person):
                    <input type="text" name="first_person" value={formData.first_person} onChange={handleChange} />
                </label>
                <br />
                <label>
                    二人称 (second_person):
                    <input type="text" name="second_person" value={formData.second_person} onChange={handleChange} />
                </label>
                <br />
                <label>
                    紹介文 (introduction):
                    <textarea name="introduction" value={formData.introduction} onChange={handleChange} />
                </label>
                <br />
                <label>
                    詳細 (details):
                    <textarea name="details" value={formData.details} onChange={handleChange} />
                </label>
                <br />

                {/* 配列系テキスト (「、」区切り) */}
                <label>
                    好きなもの (likes - 「、」区切り):
                    <input type="text" value={likes} onChange={(e) => handleArrayChange('likes', e.target.value)} />
                </label>
                <br />
                <label>
                    嫌いなもの (dislikes - 「、」区切り):
                    <input type="text" value={dislikes} onChange={(e) => handleArrayChange('dislikes', e.target.value)} />
                </label>
                <br />
                <label>
                    スキル (skills - 「、」区切り):
                    <input type="text" value={skills} onChange={(e) => handleArrayChange('skills', e.target.value)} />
                </label>
                <br />

                {/* カスタムフィールド (JSONB) */}
                <fieldset>
                    <legend>カスタムフィールド (Custom Fields)</legend>
                    {customFields.map((item, index) => (
                        <div key={index} style={{ marginBottom: '10px' }}>
                            <input
                                type="text"
                                placeholder="項目名"
                                value={item.term}
                                onChange={(e) => handleCustomFieldChange(index, 'term', e.target.value)}
                            />
                            {' : '}
                            <input
                                type="text"
                                placeholder="内容"
                                value={item.description}
                                onChange={(e) => handleCustomFieldChange(index, 'description', e.target.value)}
                            />
                            <button type="button" onClick={() => handleRemoveCustomField(index)} style={{ marginLeft: '8px' }}>
                                削除
                            </button>
                        </div>
                    ))}
                    <button type="button" onClick={handleAddCustomField}>
                        + 項目を追加
                    </button>
                </fieldset>
                <br />

                {/* 人間関係 (Relationships) */}
                <fieldset>
                    <legend>人間関係・関係性 (Relationships)</legend>
                    {relationships.map((item, index) => (
                        <div key={index} style={{ marginBottom: '10px' }}>
                            <input
                                type="text"
                                placeholder="相手のキャラクター名"
                                value={item.chara}
                                onChange={(e) => handleRelationshipChange(index, 'chara', e.target.value)}
                            />
                            {' : '}
                            <input
                                type="text"
                                placeholder="関係性の説明"
                                value={item.description}
                                onChange={(e) => handleRelationshipChange(index, 'description', e.target.value)}
                            />
                            <button type="button" onClick={() => handleRemoveRelationship(index)} style={{ marginLeft: '8px' }}>
                                削除
                            </button>
                        </div>
                    ))}
                    <button type="button" onClick={handleAddRelationship}>
                        + 関係性を追加
                    </button>
                </fieldset>
                <br />

                {/* 登場作品の選択セクション */}
                <fieldset>
                    <legend>登場作品 (Works)</legend>
                    {allWorks.map(work => (
                        <label key={work.id} style={{ display: 'block', marginBottom: '5px' }}>
                            <input
                                type="checkbox"
                                checked={selectedWorkIds.includes(work.id)}
                                onChange={() => handleWorkChange(work.id)}
                            />
                            {work.title}
                        </label>
                    ))}
                </fieldset>
                <br />

                <input type="submit" value="Submit" />
            </form>

            <button type="button" onClick={BackToCharasPage}>
                キャラ一覧へ戻る
            </button>
        </main>
    );
};


export default function CreageWorkPage() {
    return (
        <Suspense fallback={<div>読み込み中...</div>}>
            <CreateCharaForm />
        </Suspense>
    );
}