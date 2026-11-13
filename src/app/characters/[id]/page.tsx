// キャラ編集ページ

'use client';

import { useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useCharaEdit } from "@/app/characters/hooks/useCharaEdit";

import * as styleDesign from "@/app/characters/components/styleDesign"
import WorkTagPicker from "@/app/characters/components/workTagPicker";
import ImageUploader from "@/app/characters/components/imageGallery";
import FullbodyUploader from "@/app/characters/components/fullbodyUploader";
import ShowRelationshipList from "@/app/characters/components/showRelationshipList";
import ColorPicker from "@/app/characters/components/colorPicker";


// キャラ編集ページ
function _ShowCharaForm() {
    const router = useRouter(); // ページ遷移用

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

    const [showFullbody, setShowFullbody] = useState(false);

    // ==============================
    // キャラ表示画面に戻る
    // ==============================
    const GoToEditPage = () => {
        router.push(`/characters/${charaId}/edit`);
    };
    // キャラ一覧に戻る
    const BackToCharasPage = () => {
        router.push(`/characters`);
    };

    return (
        <main style={{ padding: '20px' }}>
            {/* 名前 */}
            <div className="flex items-stretch gap-3 m-4 ml-2">
                {/* 左側の長方形の装飾：高さは親コンテナの min-h に追従します */}
                {styleDesign.squareDecoration('w-3.5 bg-slate-400')}

                {/* 右側のテキストエリア群 */}
                <div className="flex flex-col justify-center flex-1 min-w-0 gap-2 min-h-[3.5rem]">
                    {/* 名前 */}
                    <p className={`${styleDesign.profilePStyle} font-medium text-2xl`}>
                        {formData.name}
                    </p>

                    {/* 読み（ない場合は要素ごと消す） */}
                    {formData.kana && formData.kana !== formData.name && (
                        <p className={`${styleDesign.profilePStyle} text-xs text-gray-500 ml-1`}>
                            {formData.kana}
                        </p>
                    )}
                </div>
            </div>

            {/* 作品タグ */}
            <div className="m-6">
                {/* 登場作品の選択セクション */}
                <WorkTagPicker
                    allWorks={allWorks}
                    selectedWorkIds={selectedWorkIds}
                    readonly={true}
                />
            </div>

            {/* メイン画像 */}
            <div className="m-4 mt-6">
                <div className="mt-4 ml-6">
                    <div className="flex flex-col items-start gap-4">
                        {/* トグルボタン */}
                        <button
                            type="button"
                            onClick={() => setShowFullbody(!showFullbody)}
                            className="px-4 py-1.5 text-xs font-bold bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors"
                        >
                            {showFullbody ? '⇄ メイン画像を表示する' : '⇄ 立ち絵を表示する'}
                        </button>

                        {/* 画像の表示エリア（親で大きさを決めて、中はフルサイズで追従） */}
                        <div className="w-80 h-80">
                            {showFullbody ? (
                                // OFFのときは立ち絵（画像がなければ勝手に no-image.png になる）
                                <FullbodyUploader
                                    imageUrl={formData.image_url_fullbody}
                                    readonly={true}
                                    className={styleDesign.mainImageStyle}
                                />
                            ) : (
                                // ONのときはメイン画像（画像がなければ勝手に no-image.png になる）
                                <ImageUploader
                                    mode="main"
                                    initialUrls={image_urls}
                                    readonly={true}
                                    itemClassName={styleDesign.mainImageStyle}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* 基本情報 表 */}
            <div className="m-4 mt-6">
                {/* --- 見出し --- */}
                {styleDesign.headingStyle('基本情報', 'bg-slate-800')}
                <div className={styleDesign.profileBlockStyle}>
                    {/* --- 本名 --- */}
                    <div className={styleDesign.profileRowStyle}>
                        {/* 項目名（幅を fixed にして揃える） */}
                        <span className={styleDesign.profileLabelStyle}>本名</span>
                        {/* 値（横いっぱいに広げ、折り返し＆自動リサイズ） */}
                        {/* 右側：縦に2段並べるエリア */}
                        <div className="flex-1 flex flex-col gap-2 min-w-0">
                            {/* 上段：名前 */}
                            <p className={styleDesign.profilePStyle}>
                                {styleDesign.textStyle(formData.real_name)}
                            </p>

                            {/* 下段：よみ（kanaが存在し、かつ real_name と違うときだけ表示） */}
                            {formData.real_name_kana && formData.real_name_kana !== formData.real_name && (
                                <p className={`${styleDesign.profilePStyle} text-xs text-gray-500 ml-1`}>
                                    {styleDesign.textStyle(formData.real_name_kana)}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* --- 性別 --- */}
                    <div className={styleDesign.profileRowStyle}>
                        <span className={styleDesign.profileLabelStyle}>性別</span>
                        <p className={styleDesign.profilePStyle}>
                            {styleDesign.textStyle(formData.gender)}
                        </p>
                    </div>

                    {/* --- 年齢 --- */}
                    <div className={styleDesign.profileRowStyle}>
                        <span className={styleDesign.profileLabelStyle}>年齢</span>
                        <p className={styleDesign.profilePStyle}>
                            {styleDesign.textStyle(formData.age)}
                            {/* real_age があり、かつ age と違う場合のみ後ろに繋げる */}
                            {formData.real_age && formData.real_age !== formData.age && (
                                <span className={`${styleDesign.profilePStyle} text-xs text-gray-500 ml-1`}>
                                    （実年齢：{styleDesign.textStyle(formData.real_age)}）
                                </span>
                            )}
                        </p>
                    </div>


                    {/* --- 誕生日 --- */}
                    <div className={styleDesign.profileRowStyle}>
                        <span className={styleDesign.profileLabelStyle}>誕生日</span>
                        <p className={styleDesign.profilePStyle}>
                            {styleDesign.textStyle(formData.birthday)}
                        </p>
                    </div>

                    {/* --- 身長--- */}
                    <div className={styleDesign.profileRowStyle}>
                        <span className={styleDesign.profileLabelStyle}>身長</span>
                        <p className={styleDesign.profilePStyle}>
                            {styleDesign.textStyle(formData.height)} cm
                        </p>
                    </div>

                    {/* --- カスタム項目 --- */}
                    {customFields.map((item, index) => (
                        <div key={index} className={styleDesign.profileRowStyle}>
                            <span className={styleDesign.profileLabelStyle}>{item.term}</span>
                            <p className={styleDesign.profilePStyle}>
                                {styleDesign.textStyle(item.description)}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            <div className="m-4 mt-6">
                {/* --- 見出し --- */}
                {styleDesign.headingStyle('口調', 'bg-slate-800')}
                {/* 口調 表 */}
                <div className={styleDesign.profileBlockStyle}>
                    {/* --- 一人称 --- */}
                    <div className={styleDesign.profileRowStyle}>
                        <span className={styleDesign.profileLabelStyle}>一人称</span>
                        {styleDesign.renderTagList(formData.first_person, styleDesign.tagStyle)}
                    </div>

                    {/* --- 二人称 --- */}
                    <div className={styleDesign.profileRowStyle}>
                        <span className={styleDesign.profileLabelStyle}>二人称</span>
                        {styleDesign.renderTagList(formData.second_person, styleDesign.tagStyle)}
                    </div>
                </div>
            </div>
            <div className="m-4 mt-6">
                {/* --- 見出し --- */}
                {styleDesign.headingStyle('好き/嫌い', 'bg-slate-800')}
                {/* 好きなもの・嫌いなもの・特技 表 */}
                <div className={styleDesign.profileBlockStyle}>
                    {/* --- 好きなもの --- */}
                    <div className={styleDesign.profileRowStyle}>
                        <span className={styleDesign.profileLabelStyle}>好きなもの</span>
                        {styleDesign.renderTagList(likes, styleDesign.tagStyle)}
                    </div>

                    {/* --- 嫌いなもの --- */}
                    <div className={styleDesign.profileRowStyle}>
                        <span className={styleDesign.profileLabelStyle}>嫌いなもの</span>
                        {styleDesign.renderTagList(dislikes, styleDesign.tagStyle)}
                    </div>

                    {/* --- 特技 --- */}
                    <div className={styleDesign.profileRowStyle}>
                        <span className={styleDesign.profileLabelStyle}>特技</span>
                        {styleDesign.renderTagList(skills, styleDesign.tagStyle)}
                    </div>
                </div>
            </div>

            <div className="m-4 mt-6">
                {/* --- 見出し --- */}
                {styleDesign.headingStyle('イメージカラー', 'bg-slate-800')}
                <div className={styleDesign.profileBlockStyle}>
                    {/* --- イメージカラー --- */}
                    <div className={styleDesign.profileRowStyle}>
                        <span className={styleDesign.profileLabelStyle}>色</span>
                        <ColorPicker
                            initialColor={theme_color}
                            initialCategory={formData.theme_category}
                            onColorChange={() => { }}
                            readonly={true}
                        />
                    </div>
                </div>
            </div>

            {/* 紹介文 */}
            <div className="m-4 mt-6">
                {/* --- 見出し --- */}
                {styleDesign.headingStyle('紹介文', 'bg-slate-800')}
                <div className="mt-4 ml-6">
                    <p className={`${styleDesign.profilePStyle} whitespace-pre-wrap`}>
                        {formData.introduction}
                    </p>
                </div>
            </div>

            {/* 詳細 */}
            <div className="m-4 mt-6">
                {/* --- 見出し --- */}
                {styleDesign.headingStyle('詳細', 'bg-slate-800')}
                <div className="mt-4 ml-6">
                    <p className={`${styleDesign.profilePStyle} whitespace-pre-wrap`}>
                        {formData.details}
                    </p>
                </div>
            </div>
            <br />

            {/* 人間関係 (Relationships) */}
            <div className="m-4 mt-6">
                {styleDesign.headingStyle('関係性', 'bg-slate-800')}
                <div className="mt-4 ml-6">
                    {/* 登録されたカード一覧を表示 */}
                    <ShowRelationshipList
                        relationships={relationships}
                        readonly={true}
                    />
                </div>
            </div>

            {/* --- サブ画像 --- */}
            <div className="m-4 mt-6">
                {styleDesign.headingStyle('サブ画像', 'bg-slate-800')}
                <div className="mt-4 ml-6">
                    <ImageUploader
                        mode="sub" // メイン用モード
                        initialUrls={image_urls}
                        readonly={true}
                        itemClassName="w-32 h-32 overflow-hidden"
                    />
                </div>
            </div>


            <button type="button" onClick={GoToEditPage}>
                編集ページへ
            </button>
            <button type="button" onClick={BackToCharasPage}>
                キャラ一覧ページへ
            </button>
        </main>
    );
}


export default function ShowCharaForm() {
    return (
        <Suspense fallback={<div>読み込み中...</div>}>
            <_ShowCharaForm />
        </Suspense>
    );
}