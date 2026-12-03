// キャラ編集ページ

'use client';

import { useState, Suspense, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useCharaEdit } from "@/app/characters/hooks/useCharaEdit";

import LoadingScreen from "@/app/components/LoadingScreen";

import {
    squareDecoration,
    profilePStyle,
    mainImageStyle,
    headingStyle,
    profileBlockStyle,
    profileRowStyle,
    profileLabelStyle,
    textStyle,
    renderTagList,
    tagStyle,
    AccordionSection
} from "@/app/components/StyleDesign"
import { formatBirthday } from "../utils/birthdayUtils";
import WorkTagPicker from "@/app/characters/components/WorkTagPicker";
import ImageGallery from "@/app/components/ImageGallery";
import FullbodyUploader from "@/app/characters/components/FullbodyUploader";
import RelationshipList from "@/app/characters/components/RelationshipList";
import ColorPicker from "@/app/characters/components/ColorPicker";
import { currentBgThemeColor } from "@/app/types/colorMap";
import { formatDateTime } from "../../utils/dateUtils";
import FloatingActionBar from '@/app/components/FloatingActionBar';
import { RenderGenderDisplay } from "../components/RenderGenderDisplay";
import { formatAgeSuffix } from "../utils/ageUtils";
import { useAuth } from "@/hooks/useAuth";
import AuthTopBar from "@/components/AuthTopBar";

// キャラ編集ページ
function _ShowCharaForm() {
    const router = useRouter(); // ページ遷移用
    const { isAdmin } = useAuth();

    const {
        charaId,
        fieldValues,
        image_urls,
        created_at,
        updated_at,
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

    const floatingActionItems = useMemo(() => {
        const items = [];

        if (isAdmin) {
            items.push({
                id: "edit",
                label: "編集",
                title: "編集する",
                className: 'text-indigo-600 hover:bg-indigo-50',
                icon: (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                ),
                onClick: GoToEditPage,
            });
        }

        items.push({
            id: "list",
            label: "一覧",
            title: "キャラ一覧",
            variant: "default" as const,
            icon: (
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                </svg>
            ),
            onClick: BackToCharasPage,
        });
        return items;
    }, [isAdmin, router]);

    // 作品全体の公開状態（false のときは管理者のみ閲覧可能）
    const isCharacterHidden = fieldValues.show_character === false;
    const isHiddenCharacterForPublic = isCharacterHidden && isAdmin;

    // スマホとPCでのレイアウト変更する用に共通部分を外に出す
    // 名前パーツ
    const namePart = (
        <div className="flex items-stretch gap-3 ml-2">
            {squareDecoration('w-3.5', {
                backgroundColor: currentBgThemeColor(fieldValues.theme_category)
            })}
            <div className="flex flex-col justify-center flex-1 min-w-0 gap-1 min-h-[3.5rem]">
                <p className={`${profilePStyle} font-medium text-2xl`}>
                    {fieldValues.name}
                </p>
                {fieldValues.kana && fieldValues.kana !== fieldValues.name && (
                    <p className={`${profilePStyle} text-xs text-gray-500 ml-1`}>
                        {fieldValues.kana}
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
                themeColor={currentBgThemeColor(fieldValues.theme_category)}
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
                        imageUrl={fieldValues.image_url_fullbody}
                        readonly={true}
                        className={mainImageStyle}
                    />
                ) : (
                    <ImageGallery
                        mode="main"
                        initialUrls={image_urls}
                        readonly={true}
                        itemClassName={mainImageStyle}
                    />
                )}
            </div>
        </div>
    );

    // 紹介文パーツ（中身があれば表示。非表示設定でも isAdmin なら表示）
    const hasIntroductionText =
        Boolean(fieldValues.introduction && fieldValues.introduction.trim() !== "");
    const hasIntroduction =
        hasIntroductionText && (Boolean(fieldValues.show_introductions) || isAdmin);
    const isHiddenIntroForPublic = hasIntroductionText && !fieldValues.show_introductions && isAdmin;

    const introPart = hasIntroduction ? (
        <AccordionSection
            title="紹介文"
            headingColor={currentBgThemeColor(fieldValues.theme_category)}
            openOnDesktop={true}
            isHiddenForPublic={isHiddenIntroForPublic}
        >
            <p className={`${profilePStyle} whitespace-pre-wrap`}>
                {fieldValues.introduction}
            </p>
        </AccordionSection>
    ) : null;

    // サンプルボイス（セリフが1行以上あれば表示。非表示設定でも isAdmin なら表示）
    const voiceLines = Array.isArray(fieldValues.sample_voices)
        ? fieldValues.sample_voices.map((v) => v.trim()).filter((v) => v !== '')
        : (fieldValues.sample_voices ?? '')
            .split('\n')
            .map((v) => v.trim())
            .filter((v) => v !== '');
    const hasSampleVoices =
        voiceLines.length > 0 && (Boolean(fieldValues.show_sample_voices) || isAdmin);
    const isHiddenVoicesForPublic =
        voiceLines.length > 0 && !fieldValues.show_sample_voices && isAdmin;

    const sampleVoicePart = hasSampleVoices ? (
        <div className="mx-auto mt-2 w-[95%] max-w-md rounded-xl bg-neutral-100/90 px-4 py-3">
            {isHiddenVoicesForPublic && (
                <p className="mb-1.5 text-[11px] text-amber-800">
                    ※ 非公開設定（管理者のみ表示）
                </p>
            )}
            <div className="mx-auto w-fit max-w-full space-y-1.5 text-left">
                {voiceLines.map((voice, index) => (
                    <p
                        key={`${index}-${voice}`}
                        className="text-left text-xs italic leading-relaxed text-slate-500"
                    >
                        {voice}
                    </p>
                ))}
            </div>
        </div>
    ) : null;

    // 詳細（中身があれば表示。非表示設定でも isAdmin なら表示）
    const hasDetailsText =
        Boolean(fieldValues.details && fieldValues.details.trim() !== "");
    const hasDetails =
        hasDetailsText && (Boolean(fieldValues.show_details) || isAdmin);
    const isHiddenDetailsForPublic =
        hasDetailsText && !fieldValues.show_details && isAdmin;

    // ===============================
    if (isLoading) {
        return <LoadingScreen message="キャラクターデータを読み込み中..." />;
    }

    // 非公開作品かつ管理者でない場合はブロック表示
    if (isCharacterHidden && !isAdmin) {
        return (
            <div className="relative min-h-screen w-full bg-white text-black">
                <div className="absolute top-10 right-6 md:right-6 z-20">
                    <AuthTopBar />
                </div>
                <main className="min-h-screen flex items-center justify-center px-4">
                    <div className="max-w-md w-full bg-slate-50 rounded-3xl p-8 text-center shadow-sm border border-slate-200">
                        <p className="text-lg font-medium text-slate-800">
                            このキャラクターは現在非公開です
                        </p>
                        <p className="mt-2 text-sm text-slate-500">
                            公開設定がオフになっているため、閲覧できません。
                        </p>
                        <button
                            type="button"
                            onClick={BackToCharasPage}
                            className="mt-6 inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition-colors cursor-pointer"
                        >
                            キャラクター一覧へ戻る
                        </button>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="relative min-h-screen w-full bg-white text-black">
            <div className="absolute top-10 right-6 md:right-6 z-20">
                <AuthTopBar />
            </div>
            <main
                style={{ backgroundColor: currentBgThemeColor(fieldValues.theme_category) }}
                className="py-8 px-4 md:px-8 transition-colors duration-300"
            >
                {/* 全体を包む1つのカードブロック（白の半透明 ＋ 角丸 ＋ 影） */}
                <div className="max-w-5xl mx-auto bg-white/95 backdrop-blur-md rounded-3xl p-6 md:p-12 pb-6">
                    {/* 非公開のときのみ表示 */}
                    {isHiddenCharacterForPublic && (
                        <div className="mb-6 px-4 py-2.5 md:py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center justify-between">
                            <span>管理者のみ表示中：このキャラクターは現在非公開に設定されています。</span>
                        </div>
                    )}
                    {/* ============================== */}
                    {/* 第一セット：スマホ用レイアウト（縦並び：名前 ➔ 作品タグ ➔ メイン画像 ➔ 紹介文） */}
                    {/* ============================== */}
                    <div className="flex flex-col gap-6 md:hidden mb-8">
                        {namePart}
                        {workTagPart}
                        {imagePart}
                        {introPart}
                        {sampleVoicePart}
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
                            {sampleVoicePart}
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
                        {headingStyle('プロフィール', undefined, {
                            backgroundColor: currentBgThemeColor(fieldValues.theme_category)
                        })}
                        <div className="w-full grid grid-cols-1 md:grid-cols-2 md:gap-x-10 mt-4">

                            {/* --- 左列：基本情報 --- */}
                            <div className="flex flex-col gap-6">
                                <div className={profileBlockStyle}>

                                    {/* 本名 */}
                                    <div className={profileRowStyle}>
                                        <span className={profileLabelStyle}>本名</span>
                                        <div className="flex-1 flex flex-col gap-1 min-w-0">
                                            <p className={profilePStyle}>
                                                {textStyle(fieldValues.real_name)}
                                            </p>
                                            {fieldValues.real_name_kana && fieldValues.real_name_kana !== fieldValues.real_name && (
                                                <p className={`${profilePStyle} text-xs text-gray-500 ml-1`}>
                                                    {textStyle(fieldValues.real_name_kana)}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* 性別 */}
                                    <div className={profileRowStyle}>
                                        <span className={profileLabelStyle}>性別</span>
                                        <p className={profilePStyle}>{RenderGenderDisplay(fieldValues.gender)}</p>
                                    </div>

                                    {/* 年齢 */}
                                    <div className={profileRowStyle}>
                                        <span className={profileLabelStyle}>年齢</span>
                                        <p className={profilePStyle}>
                                            {textStyle(formatAgeSuffix(fieldValues.age))}
                                            {fieldValues.real_age && fieldValues.real_age !== fieldValues.age && (
                                                <span className={`${profilePStyle} text-xs text-gray-500 ml-1`}>
                                                    （{textStyle(formatAgeSuffix(fieldValues.real_age))}）
                                                </span>
                                            )}
                                        </p>
                                    </div>

                                    {/* 誕生日 */}
                                    <div className={profileRowStyle}>
                                        <span className={profileLabelStyle}>誕生日</span>
                                        <p className={profilePStyle}>{textStyle(formatBirthday(fieldValues.birthday))}</p>
                                    </div>

                                    {/* 身長 */}
                                    <div className={profileRowStyle}>
                                        <span className={profileLabelStyle}>身長</span>
                                        <p className={profilePStyle}>{textStyle(fieldValues.height)} cm</p>
                                    </div>

                                    {/* カスタム項目 */}
                                    {customFields.map((item, index) => (
                                        <div key={index} className={profileRowStyle}>
                                            <span className={profileLabelStyle}>{item.term}</span>
                                            <p className={profilePStyle}>{textStyle(item.description)}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* --- 右列：口調 ＆ 好き嫌い --- */}
                            <div className="flex flex-col gap-6 md:border-l md:border-slate-200/80 md:pl-8 mt-6 md:mt-0">
                                <div className={profileBlockStyle}>

                                    {/* 一人称 */}
                                    <div className={profileRowStyle}>
                                        <span className={profileLabelStyle}>一人称</span>
                                        {renderTagList(fieldValues.first_person, tagStyle)}
                                    </div>

                                    {/* 二人称 */}
                                    <div className={profileRowStyle}>
                                        <span className={profileLabelStyle}>二人称</span>
                                        {renderTagList(fieldValues.second_person, tagStyle)}
                                    </div>

                                    {/* 好きなもの */}
                                    <div className={profileRowStyle}>
                                        <span className={profileLabelStyle}>好きなもの</span>
                                        {renderTagList(fieldValues.likes, tagStyle)}
                                    </div>

                                    {/* 嫌いなもの */}
                                    <div className={profileRowStyle}>
                                        <span className={profileLabelStyle}>嫌いなもの</span>
                                        {renderTagList(fieldValues.dislikes, tagStyle)}
                                    </div>

                                    {/* 特技 */}
                                    <div className={profileRowStyle}>
                                        <span className={profileLabelStyle}>特技</span>
                                        {renderTagList(fieldValues.skills, tagStyle)}
                                    </div>

                                    {/* 色 */}
                                    <div className={profileRowStyle}>
                                        <span className={profileLabelStyle}>色</span>
                                        <ColorPicker
                                            initialColor={fieldValues.theme_color}
                                            initialCategory={fieldValues.theme_category}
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
                        {headingStyle('関係性', undefined, {
                            backgroundColor: currentBgThemeColor(fieldValues.theme_category)
                        })}
                        <div className="mt-4 w-full">
                            <RelationshipList
                                relationships={relationships}
                                charactersList={allCharasIdNameImg}
                                readonly={true}
                                themeColor={currentBgThemeColor(fieldValues.theme_category)}
                            />
                        </div>
                    </div>

                    {/* 詳細（中身が空のときは見出しごと非表示。非表示設定でも isAdmin なら表示） */}
                    {hasDetails && (
                        <AccordionSection
                            title="詳細"
                            headingColor={currentBgThemeColor(fieldValues.theme_category)}
                            isHiddenForPublic={isHiddenDetailsForPublic}
                        >
                            <p className={`${profilePStyle} whitespace-pre-wrap`}>
                                {fieldValues.details}
                            </p>
                        </AccordionSection>
                    )}

                    {/* サブ画像 */}
                    {image_urls.length > 1 && (
                        <div className="mt-8">
                            {headingStyle('ギャラリー', undefined, {
                                backgroundColor: currentBgThemeColor(fieldValues.theme_category)
                            })}
                            <div className="mt-4 ml-6">
                                <ImageGallery
                                    mode="sub"
                                    initialUrls={image_urls}
                                    readonly={true}
                                    itemClassName="w-32 h-32 overflow-hidden"
                                />
                            </div>
                        </div>
                    )}

                    {/* 更新作成日時 */}
                    <div className="mt-8 pt-3 border-t border-gray-100 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-400">
                        <span>更新：{formatDateTime(updated_at)}</span>
                        <span className="text-gray-300">/</span>
                        <span>作成：{formatDateTime(created_at)}</span>
                    </div>

                </div>

                {/* ============================== */}
                {/* 右下に常時追従するフローティングメニュー */}
                {/* ============================== */}
                <FloatingActionBar items={floatingActionItems} />
            </main>
        </div>
    );
}


export default function ShowCharaForm() {
    return (
        <Suspense fallback={<div>読み込み中...</div>}>
            <_ShowCharaForm />
        </Suspense>
    );
}