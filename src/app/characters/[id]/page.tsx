// キャラ編集ページ

'use client';

import { useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useCharaEdit } from "@/app/characters/hooks/useCharaEdit";

import LoadingScreen from "@/app/components/LoadingScreen";

import * as styleDesign from "@/app/characters/components/styleDesign"
import WorkTagPicker from "@/app/characters/components/workTagPicker";
import ImageUploader from "@/app/characters/components/imageGallery";
import FullbodyUploader from "@/app/characters/components/fullbodyUploader";
import RelationshipList from "@/app/characters/components/RelationshipList";
import ColorPicker from "@/app/characters/components/colorPicker";
import { currentBgThemeColor } from "@/app/types/colorMap";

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
        allCharasIdNameImg,
        allWorks,
        selectedWorkIds,
        isLoading,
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

    // スマホとPCでのレイアウト変更する用に共通部分を外に出す
    // 名前パーツ
    const namePart = (
        <div className="flex items-stretch gap-3 ml-2">
            {styleDesign.squareDecoration('w-3.5', {
                backgroundColor: currentBgThemeColor(formData.theme_category)
            })}
            <div className="flex flex-col justify-center flex-1 min-w-0 gap-1 min-h-[3.5rem]">
                <p className={`${styleDesign.profilePStyle} font-medium text-2xl`}>
                    {formData.name}
                </p>
                {formData.kana && formData.kana !== formData.name && (
                    <p className={`${styleDesign.profilePStyle} text-xs text-gray-500 ml-1`}>
                        {formData.kana}
                    </p>
                )}
            </div>
        </div>
    );
    // 作品タグ
    const workTagPart = (
        <div className="ml-2">
            <WorkTagPicker
                allWorks={allWorks}
                selectedWorkIds={selectedWorkIds}
                readonly={true}
                themeColor={currentBgThemeColor(formData.theme_category)}
            />
        </div>
    );

    // メイン画像・立ち絵
    const imagePart = (
        <div className="flex flex-col items-center justify-center w-full">
            {/* 画像エリアの親に relative をつけて、ボタンの基準にする */}
            <div className="relative w-120 h-120 max-w-full">
                {/* 切り替えボタン（absoluteで右下に重ねる） */}
                <button
                    type="button"
                    onClick={() => setShowFullbody(!showFullbody)}
                    className="absolute bottom-3 right-3 z-10 px-3 py-1.5 text-xs font-bold bg-white/80 hover:bg-white text-slate-600 backdrop-blur-sm rounded-lg shadow-md transition-colors"
                >
                    {showFullbody ? '⇄ メイン画像' : '⇄ 立ち絵'}
                </button>

                {/* 画像部分 */}
                {showFullbody ? (
                    <FullbodyUploader
                        imageUrl={formData.image_url_fullbody}
                        readonly={true}
                        className={styleDesign.mainImageStyle}
                    />
                ) : (
                    <ImageUploader
                        mode="main"
                        initialUrls={image_urls}
                        readonly={true}
                        itemClassName={styleDesign.mainImageStyle}
                    />
                )}
            </div>
        </div>
    );

    // 紹介文パーツ 
    const introPart = (
        formData.introduction && formData.introduction.trim() !== "" && (
            <div className="ml-2">
                {styleDesign.headingStyle('紹介文', undefined, {
                    backgroundColor: currentBgThemeColor(formData.theme_category)
                })}
                <div className="mt-2 ml-4">
                    <p className={`${styleDesign.profilePStyle} whitespace-pre-wrap`}>
                        {formData.introduction}
                    </p>
                </div>
            </div>
        )
    );

    // =============================-
    // 誕生日
    const formatBirthday = (val: string) => {
        if (!val) return '';
        const cleaned = val.replace(/\D/g, '');
        if (cleaned.length === 4) {
            const month = parseInt(cleaned.slice(0, 2), 10);
            const day = parseInt(cleaned.slice(2, 4), 10);
            if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
                return `${month}月${day}日`;
            }
        }
        return val;
    }

    // ===============================
    if (isLoading) {
        return <LoadingScreen message="キャラクターデータを読み込み中..." />;
    }
    
    return (
        <main
            style={{ backgroundColor: currentBgThemeColor(formData.theme_category) }}
            className="min-h-screen py-8 px-4 md:px-8 transition-colors duration-300"
        >
            {/* 全体を包む1つのカードブロック（白の半透明 ＋ 角丸 ＋ 影） */}
            <div className="max-w-5xl mx-auto bg-white/90 backdrop-blur-md rounded-3xl dark:border-slate-800 p-6 md:p-12 pb-24">

                {/* ============================== */}
                {/* 第一セット：スマホ用レイアウト（縦並び：名前 ➔ 作品タグ ➔ メイン画像 ➔ 紹介文） */}
                {/* ============================== */}
                <div className="flex flex-col gap-6 md:hidden mb-8">
                    {namePart}
                    {workTagPart}
                    {imagePart}
                    {introPart}
                </div>

                {/* ============================== */}
                {/* 第一セット：PC用レイアウト（左：名前・作品タグ・紹介文の塊 / 右：メイン画像） */}
                {/* ============================== */}
                <div className="hidden md:grid grid-cols-2 gap-8 items-center mb-8">
                    {/* 左側：1つのボックスにまとめて縦真ん中にぎゅっと配置 */}
                    <div className="flex flex-col justify-center gap-6">
                        {namePart}
                        {workTagPart}
                        {introPart}
                    </div>
                    {/* 右側：メイン画像 */}
                    <div>
                        {imagePart}
                    </div>
                </div>

                {/* ============================== */}
                {/* 第二セット：基本情報 */}
                {/* ============================== */}
                <div className="mt-8">
                    {/* 全体の大きな見出し */}
                    {styleDesign.headingStyle('プロフィール', undefined, {
                        backgroundColor: currentBgThemeColor(formData.theme_category)
                    })}
                    <div className="w-full grid grid-cols-1 md:grid-cols-2 md:gap-x-10 mt-4">

                        {/* --- 左列：基本情報 --- */}
                        <div className="flex flex-col gap-6">
                            <div className={styleDesign.profileBlockStyle}>

                                {/* 本名 */}
                                <div className={styleDesign.profileRowStyle}>
                                    <span className={styleDesign.profileLabelStyle}>本名</span>
                                    <div className="flex-1 flex flex-col gap-1 min-w-0">
                                        <p className={styleDesign.profilePStyle}>
                                            {styleDesign.textStyle(formData.real_name)}
                                        </p>
                                        {formData.real_name_kana && formData.real_name_kana !== formData.real_name && (
                                            <p className={`${styleDesign.profilePStyle} text-xs text-gray-500 ml-1`}>
                                                {styleDesign.textStyle(formData.real_name_kana)}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* 性別 */}
                                <div className={styleDesign.profileRowStyle}>
                                    <span className={styleDesign.profileLabelStyle}>性別</span>
                                    <p className={styleDesign.profilePStyle}>{styleDesign.textStyle(formData.gender)}</p>
                                </div>

                                {/* 年齢 */}
                                <div className={styleDesign.profileRowStyle}>
                                    <span className={styleDesign.profileLabelStyle}>年齢</span>
                                    <p className={styleDesign.profilePStyle}>
                                        {styleDesign.textStyle(formData.age)}
                                        {formData.real_age && formData.real_age !== formData.age && (
                                            <span className={`${styleDesign.profilePStyle} text-xs text-gray-500 ml-1`}>
                                                （実年齢：{styleDesign.textStyle(formData.real_age)}）
                                            </span>
                                        )}
                                    </p>
                                </div>

                                {/* 誕生日 */}
                                <div className={styleDesign.profileRowStyle}>
                                    <span className={styleDesign.profileLabelStyle}>誕生日</span>
                                    <p className={styleDesign.profilePStyle}>{styleDesign.textStyle(formatBirthday(formData.birthday))}</p>
                                </div>

                                {/* 身長 */}
                                <div className={styleDesign.profileRowStyle}>
                                    <span className={styleDesign.profileLabelStyle}>身長</span>
                                    <p className={styleDesign.profilePStyle}>{styleDesign.textStyle(formData.height)} cm</p>
                                </div>

                                {/* カスタム項目 */}
                                {customFields.map((item, index) => (
                                    <div key={index} className={styleDesign.profileRowStyle}>
                                        <span className={styleDesign.profileLabelStyle}>{item.term}</span>
                                        <p className={styleDesign.profilePStyle}>{styleDesign.textStyle(item.description)}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* --- 右列：口調 ＆ 好き嫌い --- */}
                        <div className="flex flex-col gap-6 md:border-l md:border-slate-200/80 dark:md:border-slate-800 md:pl-8 mt-6 md:mt-0">
                            <div className={styleDesign.profileBlockStyle}>

                                {/* 一人称 */}
                                <div className={styleDesign.profileRowStyle}>
                                    <span className={styleDesign.profileLabelStyle}>一人称</span>
                                    {styleDesign.renderTagList(formData.first_person, styleDesign.tagStyle)}
                                </div>

                                {/* 二人称 */}
                                <div className={styleDesign.profileRowStyle}>
                                    <span className={styleDesign.profileLabelStyle}>二人称</span>
                                    {styleDesign.renderTagList(formData.second_person, styleDesign.tagStyle)}
                                </div>

                                {/* 好きなもの */}
                                <div className={styleDesign.profileRowStyle}>
                                    <span className={styleDesign.profileLabelStyle}>好きなもの</span>
                                    {styleDesign.renderTagList(likes, styleDesign.tagStyle)}
                                </div>

                                {/* 嫌いなもの */}
                                <div className={styleDesign.profileRowStyle}>
                                    <span className={styleDesign.profileLabelStyle}>嫌いなもの</span>
                                    {styleDesign.renderTagList(dislikes, styleDesign.tagStyle)}
                                </div>

                                {/* 特技 */}
                                <div className={styleDesign.profileRowStyle}>
                                    <span className={styleDesign.profileLabelStyle}>特技</span>
                                    {styleDesign.renderTagList(skills, styleDesign.tagStyle)}
                                </div>

                                {/* 色 */}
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

                    </div>
                </div>

                {/* ============================== */}
                {/* 下部エリア（横幅いっぱい） */}
                {/* ============================== */}

                {/* 人間関係 */}
                <div className="mt-8">
                    {styleDesign.headingStyle('関係性', undefined, {
                        backgroundColor: currentBgThemeColor(formData.theme_category)
                    })}
                    <div className="mt-4 w-full">
                        <RelationshipList
                            relationships={relationships}
                            charactersList={allCharasIdNameImg}
                            readonly={true}
                            themeColor={currentBgThemeColor(formData.theme_category)}
                        />
                    </div>
                </div>

                {/* 詳細（空っぽのときは見出しごと非表示） */}
                {formData.details && formData.details.trim() !== "" && (
                    <div className="mt-8">
                        {styleDesign.headingStyle('詳細', undefined, {
                            backgroundColor: currentBgThemeColor(formData.theme_category)
                        })}
                        <div className="mt-4 ml-6">
                            <p className={`${styleDesign.profilePStyle} whitespace-pre-wrap`}>
                                {formData.details}
                            </p>
                        </div>
                    </div>
                )}

                {/* サブ画像 */}
                {image_urls.length > 0 && (
                    <div className="mt-8">
                        {styleDesign.headingStyle('ギャラリー', undefined, {
                            backgroundColor: currentBgThemeColor(formData.theme_category)
                        })}
                        <div className="mt-4 ml-6">
                            <ImageUploader
                                mode="sub"
                                initialUrls={image_urls}
                                readonly={true}
                                itemClassName="w-32 h-32 overflow-hidden"
                            />
                        </div>
                    </div>
                )}

                <br />


            </div>

            {/* ============================== */}
            {/* 右下に常時追従するフローティングメニュー */}
            {/* ============================== */}
            <div className="fixed bottom-6 right-6 z-50 flex items-center gap-1.5 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-3 py-2 rounded-full shadow-xl border border-slate-200 dark:border-slate-700 transition-all hover:shadow-2xl">
                {/* 編集ボタン */}
                <button
                    type="button"
                    onClick={GoToEditPage}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-full transition-colors"
                    title="編集する"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    <span className="hidden sm:inline">編集</span>
                </button>

                {/* 区切り線 */}
                <div className="w-[1px] h-4 bg-slate-200 dark:bg-slate-700" />

                {/* キャラクター一覧に戻るボタン */}
                <button
                    type="button"
                    onClick={BackToCharasPage}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                    title="キャラクター一覧に戻る"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                    </svg>
                    <span className="hidden sm:inline">一覧</span>
                </button>
            </div>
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