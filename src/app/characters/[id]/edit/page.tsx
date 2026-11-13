// キャラ編集ページ

'use client';

import { useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useCharaEdit } from "@/app/characters/hooks/useCharaEdit";

import * as birthdayStyle from "@/app/characters/components/birthdayStyle";
import WorkTagPicker from "@/app/characters/components/workTagPicker";
import ImageUploader from "@/app/characters/components/imageUploader";
import ColorPicker from "@/app/characters/components/colorPicker";
import RelationshipAddModal from "@/app/characters/components/relationshipAddModal";
import ShowRelationshipList from "@/app/characters/components/showRelationshipList";
import { RelationshipSet } from "@/app/types/characters";


// キャラ編集ページ
function CreateCharaForm() {
    const router = useRouter(); // ページ遷移用

    // 司令塔フックから必要なデータと関数をスッキリ受け取る
    const {
        charaId,
        formData,
        theme_color,
        likes,
        dislikes,
        skills,
        image_urls,
        customFields,
        relationships,
        allWorks,
        allCharasIdNameImg,
        selectedWorkIds,
        isLoading,
        handleChange,
        setTheme_color,
        handleArrayChange,
        setImage_urls,
        handleAddCustomField,
        handleCustomFieldChange,
        handleRemoveCustomField,
        setRelationships,
        handleAddRelationship,
        handleRelationshipChange,
        handleRemoveRelationship,
        handleWorkChange,
        handleSubmit,
    } = useCharaEdit();

    // 関係性編集用
    const [relEditingData, setRelEditingData] = useState<{ rel: RelationshipSet | null; index: number | null }>({
        rel: null,
        index: null,
    });
    const [isModalOpen, setIsModalOpen] = useState(false);

    // ==============================
    // キャラ表示画面に戻る
    // ==============================
    const BackToCharasPage = () => {
        router.push(`/characters/${charaId}`);
    };

    // ==============================
    // CSS
    // ==============================
    // 左側の長方形の装飾（色と幅は呼び出し側の className で直接指定する）
    const squareDecoration = (className?: string) => {
        return (
            <div className={`shrink-0 ${className || 'w-1.5 bg-slate-400'}`}></div>
        );
    }
    // 見出し
    const headingStyle = (text: string, color?: string) => {
        return (
            <div className="flex items-stretch gap-3 m-4 ml-2">
                {/* 左側の長方形の装飾 */}
                {squareDecoration(`w-1.5 ${color || 'bg-slate-800'}`)}
                {/* 右側の見出しテキスト */}
                <h2 className={`text-lg font-bold ${color ? `text-${color.replace('bg-', '')}` : 'text-slate-800'}`}>{text}</h2>
            </div>
        )
    };
    // ==============================
    // 基本情報表ブロック
    const profileBlockStyle = "max-w-md p-4 bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col gap-5 m-4";
    // 各行のdiv
    const profileRowStyle = "flex items-center gap-4"; // 左側の項目名と右側のテキストエリア群を横並びにする
    // カラム
    const profileLabelStyle = "w-24 font-semibold text-gray-500 text-sm shrink-0"; // 左側の項目名のCSS
    // 右側のテキストエリア群のCSS
    const profileInputStyle = "w-full bg-transparent resize-none overflow-hidden focus:outline-none px-1 leading-tight text-gray-600 [word-break:break-word]";
    // テキストエリア自動リサイズ処理
    const handleInputResize = (e: React.ChangeEvent<HTMLTextAreaElement>, type?: 'likes' | 'dislikes' | 'skills') => {
        if (!type) {
            handleChange(e);
        } else {
            handleArrayChange(type, e.target.value);
        }
        e.target.style.height = 'auto';
        e.target.style.height = `${e.target.scrollHeight}px`;
    };
    const autoResizeRef = (el: HTMLTextAreaElement | null) => {
        if (el) {
            el.style.height = 'auto';
            el.style.height = `${el.scrollHeight}px`;
        }
    };

    // ==============================
    // 身長cmの表示
    // 身長にフォーカスした時：「cm」がついているなら消す
    const handleHeightFocus = (e: React.FocusEvent<HTMLTextAreaElement>) => {
        if (e.target.value.endsWith(' cm')) {
            const rawValue = e.target.value.slice(0, -3);
            const syntheticEvent = {
                target: { name: 'height', value: rawValue }
            } as React.ChangeEvent<HTMLTextAreaElement>;
            handleChange(syntheticEvent);
        }
    };
    // 身長のフォーカスが外れた時：空でなければ「cm」をつける
    const handleHeightBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
        const val = e.target.value.trim();
        if (val !== '' && !val.endsWith(' cm')) {
            const formattedValue = val + ' cm';
            const syntheticEvent = {
                target: { name: 'height', value: formattedValue }
            } as React.ChangeEvent<HTMLTextAreaElement>;
            handleChange(syntheticEvent);
        }
    };


    // ===============================
    if (isLoading) {
        return <div style={{ padding: '20px' }}>読み込み中...</div>;
    }

    return (
        <main style={{ padding: '20px' }}>
            <form onSubmit={handleSubmit}>
                {/* 名前 */}
                <div className="flex items-stretch gap-3 m-4 ml-2">
                    {/* 左側の長方形の装飾：テキストの高さ（行数）に合わせて自動で伸び縮みします */}
                    {squareDecoration('w-3.5 bg-slate-400')}
                    {/* 右側のテキストエリア群 */}
                    <div className="flex flex-col justify-center flex-1 min-w-0 gap-2">
                        {/* 名前（自動高さ調整付き） */}
                        <textarea
                            name="name"
                            value={formData.name}
                            onChange={handleInputResize}
                            rows={1}
                            className={`${profileInputStyle} font-medium text-2xl`}
                            placeholder="名前"
                            // 初回描画時にも高さを調整させるための処理
                            ref={autoResizeRef}
                        />

                        {/* 読み（自動高さ調整付き） */}
                        <textarea
                            name="kana"
                            value={formData.kana}
                            onChange={handleInputResize}
                            rows={1}
                            className={`${profileInputStyle} text-xs text-gray-500 ml-1`}
                            ref={autoResizeRef}
                        />
                    </div>
                </div>

                {/* 作品タグ */}
                <div className="m-6">
                    {/* 登場作品の選択セクション */}
                    <WorkTagPicker
                        allWorks={allWorks}
                        selectedWorkIds={selectedWorkIds}
                        handleWorkChange={handleWorkChange}
                    />
                </div>

                {/* メイン画像 */}
                <div className="m-4 mt-6">
                    {headingStyle('メイン画像', 'bg-slate-800')}
                    <div className="mt-4 ml-6">
                        <ImageUploader
                            mode="main" // メイン用モード
                            initialUrls={image_urls}
                            onImagesChange={(newUrls) => setImage_urls(newUrls)}
                        />
                    </div>
                </div>

                {/* 基本情報 表 */}
                <div className="m-4 mt-6">
                    {/* --- 見出し --- */}
                    {headingStyle('基本情報', 'bg-slate-800')}
                    <div className={profileBlockStyle}>
                        {/* --- 本名 --- */}
                        <div className={profileRowStyle}>
                            {/* 項目名（幅を fixed にして揃える） */}
                            <span className={profileLabelStyle}>本名</span>
                            {/* 値（横いっぱいに広げ、折り返し＆自動リサイズ） */}
                            {/* 右側：縦に2段並べるエリア */}
                            <div className="flex-1 flex flex-col gap-2 min-w-0">
                                {/* 上段：名前 */}
                                <textarea
                                    name="real_name"
                                    value={formData.real_name}
                                    onChange={handleInputResize}
                                    rows={1}
                                    className={profileInputStyle}
                                    placeholder="姓と名の間に全角スペース"
                                    ref={autoResizeRef}
                                />
                                {/* 下段：よみ */}
                                <textarea
                                    name="real_name_kana"
                                    value={formData.real_name_kana}
                                    onChange={handleInputResize}
                                    rows={1}
                                    className={`${profileInputStyle} text-xs text-gray-500`}
                                    placeholder="姓と名の間に全角スペース"
                                    ref={autoResizeRef}
                                />
                            </div>
                        </div>

                        {/* --- 性別 --- */}
                        <div className={profileRowStyle}>
                            <span className={profileLabelStyle}>性別</span>
                            <select
                                name="gender"
                                value={formData.gender}
                                onChange={(e) => handleChange(e as unknown as React.ChangeEvent<HTMLInputElement>)}
                                className={profileInputStyle}
                            >
                                <option value="" className="text-gray-400 text-sm">
                                    性別を選択
                                </option>
                                <option value="男性">男性</option>
                                <option value="女性">女性</option>
                                <option value="その他">その他</option>
                                <option value="不明">不明</option>
                            </select>
                        </div>

                        {/* --- 年齢 --- */}
                        <div className={profileRowStyle}>
                            {/* 左側の項目名（pt-1 をつけて1段目の文字の高さと揃える） */}
                            <span className={profileLabelStyle}>年齢</span>

                            {/* 右側：縦に2段並べるエリア */}
                            <div className="flex-1 flex flex-col gap-2">
                                {/* 上段：年齢 */}
                                <textarea
                                    name="age"
                                    value={formData.age}
                                    onChange={handleInputResize}
                                    // onKeyDown={handleKeyDown}
                                    rows={1}
                                    className={profileInputStyle}
                                    placeholder="年齢を入力"
                                    ref={autoResizeRef}
                                />
                                {/* 下段：実年齢 */}
                                <div className="flex items-center gap-1 text-xs text-gray-500">
                                    <span className="shrink-0 px-1">実年齢：</span>
                                    <textarea
                                        name="real_age"
                                        value={formData.real_age}
                                        onChange={handleInputResize}
                                        rows={1}
                                        className={`${profileInputStyle} text-xs text-gray-500`}
                                        placeholder={formData.age}
                                        ref={autoResizeRef}
                                    />
                                </div>
                            </div>
                        </div>


                        {/* --- 誕生日 --- */}
                        <div className={profileRowStyle}>
                            <span className={profileLabelStyle}>誕生日</span>
                            <textarea
                                name="birthday"
                                value={formData.birthday}
                                onChange={handleInputResize}
                                onFocus={(e) => birthdayStyle.formatBirthdayInput(e, handleChange)}
                                onBlur={(e) => birthdayStyle.formatBirthdayBlur(e, handleChange)}
                                rows={1}
                                className={profileInputStyle}
                                placeholder="mmdd"
                                ref={autoResizeRef}
                            />
                        </div>

                        {/* --- 身長--- */}
                        <div className={profileRowStyle}>
                            <span className={profileLabelStyle}>身長</span>
                            <textarea
                                name="height"
                                value={formData.height}
                                onChange={handleInputResize}
                                onFocus={handleHeightFocus}
                                onBlur={handleHeightBlur}
                                rows={1}
                                className={profileInputStyle}
                                placeholder="身長を入力"
                                ref={autoResizeRef}
                            />
                        </div>

                        {/* --- カスタム項目 --- */}
                        {customFields.map((item, index) => (
                            <div key={index} className={profileRowStyle}>
                                <textarea
                                    value={item.term}
                                    onChange={(e) => {
                                        handleCustomFieldChange(index, 'term', e.target.value);
                                        e.target.style.height = 'auto';
                                        e.target.style.height = `${e.target.scrollHeight}px`;
                                    }}
                                    // onKeyDown={handleKeyDown}
                                    rows={1}
                                    className={`${profileLabelStyle} resize-none overflow-hidden focus:outline-none leading-tight`}
                                    placeholder={`項目名`}
                                    ref={autoResizeRef}
                                />
                                <textarea
                                    value={item.description}
                                    onChange={(e) => {
                                        handleCustomFieldChange(index, 'description', e.target.value);
                                        e.target.style.height = 'auto';
                                        e.target.style.height = `${e.target.scrollHeight}px`;
                                    }}
                                    // onKeyDown={handleKeyDown}
                                    rows={1}
                                    className={profileInputStyle}
                                    placeholder={`${item.term}を入力`}
                                    ref={autoResizeRef}
                                />
                                <button type="button" onClick={() => handleRemoveCustomField(index)} style={{ marginLeft: '8px' }}>
                                    ×
                                </button>
                            </div>
                        ))}
                        <button type="button" onClick={handleAddCustomField}>
                            + 項目を追加
                        </button>
                    </div>
                </div>
                <div className="m-4 mt-6">
                    {/* --- 見出し --- */}
                    {headingStyle('口調', 'bg-slate-800')}
                    {/* 口調 表 */}
                    <div className={profileBlockStyle}>
                        {/* --- 一人称 --- */}
                        <div className={profileRowStyle}>
                            <span className={profileLabelStyle}>一人称</span>
                            <textarea
                                name="first_person"
                                value={formData.first_person}
                                onChange={handleInputResize}
                                // onKeyDown={handleKeyDown}
                                rows={1}
                                className={profileInputStyle}
                                placeholder="一人称を入力"
                                ref={autoResizeRef}
                            />
                        </div>

                        {/* --- 二人称 --- */}
                        <div className={profileRowStyle}>
                            <span className={profileLabelStyle}>二人称</span>
                            <textarea
                                name="second_person"
                                value={formData.second_person}
                                onChange={handleInputResize}
                                // onKeyDown={handleKeyDown}
                                rows={1}
                                className={profileInputStyle}
                                placeholder="二人称を入力"
                                ref={autoResizeRef}
                            />
                        </div>
                    </div>
                </div>
                <div className="m-4 mt-6">
                    {/* --- 見出し --- */}
                    {headingStyle('好き/嫌い', 'bg-slate-800')}
                    {/* 好きなもの・嫌いなもの・特技 表 */}
                    <div className={profileBlockStyle}>
                        {/* --- 好きなもの --- */}
                        <div className={profileRowStyle}>
                            <span className={profileLabelStyle}>好きなもの</span>
                            <textarea
                                name="likes"
                                value={likes}
                                onChange={(e) => handleInputResize(e, 'likes')}
                                // onKeyDown={handleKeyDown}
                                rows={1}
                                className={profileInputStyle}
                                placeholder="好きなものを入力"
                                ref={autoResizeRef}
                            />
                        </div>

                        {/* --- 嫌いなもの --- */}
                        <div className={profileRowStyle}>
                            <span className={profileLabelStyle}>嫌いなもの</span>
                            <textarea
                                name="dislikes"
                                value={dislikes}
                                onChange={(e) => handleInputResize(e, 'dislikes')}
                                // onKeyDown={handleKeyDown}
                                rows={1}
                                className={profileInputStyle}
                                placeholder="嫌いなものを入力"
                                ref={autoResizeRef}
                            />
                        </div>

                        {/* --- 特技 --- */}
                        <div className={profileRowStyle}>
                            <span className={profileLabelStyle}>特技</span>
                            <textarea
                                name="skills"
                                value={skills}
                                onChange={(e) => handleInputResize(e, 'skills')}
                                // onKeyDown={handleKeyDown}
                                rows={1}
                                className={profileInputStyle}
                                placeholder="特技を入力"
                                ref={autoResizeRef}
                            />
                        </div>
                    </div>
                </div>
                <div className="m-4 mt-6">
                    {/* --- 見出し --- */}
                    {headingStyle('イメージカラー', 'bg-slate-800')}
                    <div className={profileBlockStyle}>
                        {/* --- イメージカラー --- */}
                        <div className={profileRowStyle}>
                            <span className={profileLabelStyle}>色</span>
                            <ColorPicker
                                initialColor={theme_color}
                                initialCategory={formData.theme_category}
                                onColorChange={(newColor) => setTheme_color(newColor)}
                                onCategoryChange={(newCategory) => {
                                    handleChange({
                                        target: { name: 'theme_category', value: newCategory }
                                    } as React.ChangeEvent<HTMLInputElement>);
                                }}
                            />
                        </div>
                    </div>
                </div>

                {/* 紹介文 */}
                <div className="m-4 mt-6">
                    {/* --- 見出し --- */}
                    {headingStyle('紹介文', 'bg-slate-800')}
                    <div className="mt-4 ml-6">
                        <textarea
                            name="introduction"
                            value={formData.introduction}
                            onChange={handleInputResize}
                            rows={1}
                            className={profileInputStyle}
                            placeholder="紹介文を入力"
                            ref={autoResizeRef}
                        />
                    </div>
                </div>

                {/* 詳細 */}
                <div className="m-4 mt-6">
                    {/* --- 見出し --- */}
                    {headingStyle('詳細', 'bg-slate-800')}
                    <div className="mt-4 ml-6">
                        <textarea
                            name="details"
                            value={formData.details}
                            onChange={handleInputResize}
                            rows={1}
                            className={profileInputStyle}
                            placeholder="詳細を入力"
                            ref={autoResizeRef}
                        />
                    </div>
                </div>
                <br />

                {/* 人間関係 (Relationships) */}
                <div className="m-4 mt-6">
                    {headingStyle('関係性', 'bg-slate-800')}
                    <div className="mt-4 ml-6">
                        {/* 登録されたカード一覧を表示 */}
                        <ShowRelationshipList
                            relationships={relationships}
                            onDelete={(index) => {
                                // 削除ボタンを押したときの処理
                                setRelationships(prev => prev.filter((_, i) => i !== index));
                            }}
                            onEdit={(rel, index) => {
                                // 編集カードがクリックされたら、データをセットしてモーダルを開く
                                setRelEditingData({ rel, index });
                                setIsModalOpen(true);
                            }}
                        />

                        {/* 新規追加ボタン */}
                        <button
                            type="button"
                            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors"
                            onClick={() => {
                                // 空のデータを渡す
                                setRelEditingData({ rel: null, index: null });
                                setIsModalOpen(true);
                            }}>
                            + 関係性を追加
                        </button>

                        {/* モーダル */}
                        {isModalOpen && (
                            <RelationshipAddModal
                                charactersList={allCharasIdNameImg}
                                initialData={relEditingData.rel}
                                onClose={() => {
                                    setIsModalOpen(false);
                                    setRelEditingData({ rel: null, index: null });
                                }}
                                onSave={(newRelation) => {
                                    if (relEditingData?.index !== null && relEditingData?.index !== undefined) {
                                        // 編集保存
                                        setRelationships(prev => prev.map((item, i) => i === relEditingData.index ? newRelation : item));
                                    } else {
                                        setRelationships(prev => [...prev, newRelation]);
                                    }
                                    setIsModalOpen(false);
                                    setRelEditingData({ rel: null, index: null });
                                }}
                            />
                        )}
                    </div>
                </div>

                {/* --- サブ画像 --- */}
                <div className="m-4 mt-6">
                    {headingStyle('サブ画像', 'bg-slate-800')}
                    <div className="mt-4 ml-6">
                        <ImageUploader
                            mode="sub" // サブ用モード
                            initialUrls={image_urls}
                            onImagesChange={(newUrls) => setImage_urls(newUrls)}
                        />
                    </div>
                </div>

                <input type="submit" value="Submit" />
            </form>

            <button type="button" onClick={BackToCharasPage}>
                キャラ表示へ戻る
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