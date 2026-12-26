// src/app/characters/[id]/page.tsx
// キャラ編集ページ

'use client';

import { useState, Suspense } from "react";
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
} from "@/app/components/StyleDesign"
import { AccordionSection } from "@/app/components/AccordionSection";
import { formatBirthday } from "../utils/birthdayUtils";
import WorkTagPicker from "@/app/characters/components/WorkTagPicker";
import ImageGallery from "@/app/components/ImageGallery";
import FullbodyUploader from "@/app/characters/components/FullbodyUploader";
import RelationshipList from "@/app/characters/components/RelationshipList";
import HierarchicalAccordion from "@/app/components/HierarchicalAccordion";
import ColorPicker from "@/app/characters/components/ColorPicker";
import { currentBgThemeColor, currentActionThemeColor } from "@/app/types/colorMap";
import { getContrastTextColor } from "@/app/characters/components/ColorPicker";
import { formatDateTime } from "../../utils/dateUtils";
import FloatingActionBar, {
    FLOATING_ACTION_ICONS,
    type FloatingActionItem,
    FLOATING_ACTION_LABELS
} from '@/app/components/FloatingActionBar';
import { RenderGenderDisplay } from "../components/RenderGenderDisplay";
import { formatAgeSuffix } from "../utils/ageUtils";
import { useAuth } from "@/hooks/useAuth";
import { getPageVisibility, getSectionVisibility, hasNonEmptyText, hasItems } from "@/app/utils/visibilityUtils";
import PrivateBlockScreen, { PrivateBanner } from "@/app/components/PrivateBlockScreen";
import { useAuthActionModal } from "@/hooks/useAuthActionModal";

import { exportDataToJson } from "@/app/utils/exportJsonUtils";
import { exportDataToCsv } from "@/app/utils/exportCsvUtils";
import ExportModal from "@/app/components/ExportModal";

// キャラ編集ページ
function ShowCharaFormMethod() {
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
        detailsList,
        allCharasIdNameImg,
        allWorks,
        selectedWorkIds,
        isLoading,
    } = useCharaEdit();

    const [showFullbody, setShowFullbody] = useState(false);

    // ==============================
    // ページ遷移
    // ==============================
    const GoToEditPage = () => {
        router.push(`/characters/${charaId}/edit`);
    };

    const BackToCharasPage = () => {
        router.push('/characters');
    };

    // ==============================
    // 出力
    // ==============================
    const handleExportJson = () => {
        exportDataToJson({
            entityType: "character",
            singleSource: {
                id: charaId,
                fieldValues,
                imageUrls: image_urls,
                customFields,
                relationships,
                detailsList,
                workIds: selectedWorkIds,
                createdAt: created_at,
                updatedAt: updated_at,
            },
        });
    };

    const handleExportCsv = () => {
        exportDataToCsv({
            entityType: "character",
            singleSource: {
                id: charaId,
                fieldValues,
                imageUrls: image_urls,
                customFields,
                relationships,
                detailsList,
                workIds: selectedWorkIds,
                works: allWorks,
                createdAt: created_at,
                updatedAt: updated_at,
            },
        });
    };

    // ==============================
    // メニューボタン
    // ==============================
    const { authItem, logoutConfirmModal } = useAuthActionModal();
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const floatingActionItems: FloatingActionItem[] = [
        ...(authItem ? [authItem] : []),
        ...(isAdmin
            ? [
                {
                    id: "export-characters",
                    label: FLOATING_ACTION_LABELS.export,
                    title: "表示中のキャラを出力",
                    variant: "default" as const,
                    icon: FLOATING_ACTION_ICONS.export,
                    onClick: () => setIsExportModalOpen(true),
                },
                {
                    id: 'edit',
                    label: FLOATING_ACTION_LABELS.edit,
                    title: '編集する',
                    variant: 'edit' as const,
                    icon: FLOATING_ACTION_ICONS.edit,
                    onClick: GoToEditPage,
                },
            ]
            : []),
        {
            id: 'list',
            label: FLOATING_ACTION_LABELS.list,
            title: 'キャラ一覧',
            variant: 'default' as const,
            icon: FLOATING_ACTION_ICONS.list,
            onClick: BackToCharasPage,
        },
    ];

    // ==============================
    // 公開非公開
    // ==============================
    const detailsVis = getSectionVisibility(
        hasItems(detailsList),
        fieldValues.show_details,
        isAdmin
    );

    const introVis = getSectionVisibility(
        hasNonEmptyText(fieldValues.introduction),
        fieldValues.show_introductions,
        isAdmin
    );

    // サンプルボイス（行配列への整形だけ先にやる）
    const voiceLines = (
        Array.isArray(fieldValues.sample_voices)
            ? fieldValues.sample_voices
            : (fieldValues.sample_voices ?? "").split("\n")
    )
        .map((v) => v.trim())
        .filter((v) => v !== "");

    const voicesVis = getSectionVisibility(
        voiceLines.length > 0,
        fieldValues.show_sample_voices,
        isAdmin
    );

    // 3. ページ全体の公開状態
    const pageVis = getPageVisibility(fieldValues.show_character, isAdmin);

    // ==============================================
    // 色
    const themeBgColor = currentBgThemeColor(fieldValues.theme_category);
    const themeTextColor = getContrastTextColor(themeBgColor);
    // 色分類がその他のときにデフォルト色を使う
    const themeActionBgColor = currentActionThemeColor(fieldValues.theme_category);
    const themeActionTextColor = getContrastTextColor(themeActionBgColor);

    // ==============================================
    // 年齢表示
    const subAgeTexts = [
        fieldValues.real_age && fieldValues.real_age !== fieldValues.age
            ? `実年齢：${textStyle(formatAgeSuffix(fieldValues.real_age))}`
            : null,
        fieldValues.apparent_age && fieldValues.apparent_age !== fieldValues.age
            ? `見た目：${textStyle(formatAgeSuffix(fieldValues.apparent_age))}`
            : null,
        fieldValues.death_age
            ? `享年：${textStyle(formatAgeSuffix(fieldValues.death_age))}`
            : null,
    ].filter((v): v is string => v !== null);

    // ==============================================
    // スマホとPCでのレイアウト変更する用に共通部分を外に出す
    // 名前パーツ
    const namePart = (
        <div className="border-b border-slate-200 pb-3">
            <div className="flex flex-col gap-1">
                {fieldValues.kana && fieldValues.kana !== fieldValues.name && (
                    <p className={`${profilePStyle} text-[11px] text-gray-400`}>
                        {fieldValues.kana}
                    </p>
                )}
                <p className={`${profilePStyle} text-xl font-bold tracking-tight`}>
                    {fieldValues.name}
                </p>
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
                themeColor={themeBgColor}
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
    const introPart = introVis.isVisible ? (
        <AccordionSection
            title="紹介文"
            headingColor={themeActionBgColor}
            openOnDesktop={true}
            isHiddenForPublic={introVis.isHiddenForPublic}
            contentClassName="mt-2 ml-6"
        >
            <p className={`${profilePStyle} whitespace-pre-wrap`}>
                {fieldValues.introduction}
            </p>
        </AccordionSection>
    ) : null;

    // sampleVoicePart 側（背景・パディング・余白は削ぎ落とした形）
    const speechBubbleIcon = (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="inline-block h-4 w-4 shrink-0 align-middle"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
    );

    const sampleVoicePart = voicesVis.isVisible ? (
        <AccordionSection
            title={
                <span className="inline-flex items-center gap-1.5">
                    {speechBubbleIcon}
                </span>
            }
            openOnDesktop={true}
            isHiddenForPublic={voicesVis.isHiddenForPublic}
            className="mt-0"
            contentClassName="mt-2 ml-4"
        >
            <div className="space-y-2">
                {voiceLines.map((voice, index) => (
                    <p
                        key={`${index}-${voice}`}
                        className={`${profilePStyle} text-xs whitespace-pre-wrap`}
                    >
                        {voice}
                    </p>
                ))}
            </div>
        </AccordionSection>
    ) : null;

    // ===============================
    if (isLoading) {
        return <LoadingScreen message="キャラクターデータを読み込み中..." />;
    }

    // 非公開作品かつ管理者でない場合はブロック表示
    if (pageVis.shouldBlock) {
        return <PrivateBlockScreen str="キャラクター" backToPage={BackToCharasPage} />;
    }

    return (
        <div className="min-h-screen w-full bg-white text-black">
            <main
                style={{ backgroundColor: themeBgColor }}
                className="py-8 px-4 md:px-8 transition-colors duration-300"
            >
                {/* 全体を包む1つのカードブロック（白の半透明 ＋ 角丸 ＋ 影） */}
                <div className="max-w-5xl mx-auto bg-white/95 backdrop-blur-md rounded-3xl p-6 md:p-12 pb-6">
                    {/* 非公開のときのみ表示 */}
                    {pageVis.isHiddenForPublic && (
                        <PrivateBanner />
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
                    <div className="hidden md:grid grid-cols-2 gap-8 items-start mb-8">
                        {/* 左側：上揃えで固定し、全体の開始位置だけ pt-* で下げる */}
                        <div className="flex flex-col justify-start gap-6 pt-8">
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
                    <AccordionSection
                        title="プロフィール"
                        headingColor={themeActionBgColor}
                        defaultOpen={true}
                    >
                        <div className="w-full grid grid-cols-1 md:grid-cols-2 md:gap-x-10">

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
                                                <p className={`${profilePStyle} text-[10px] text-gray-500`}>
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
                                            {subAgeTexts.length > 0 && (
                                                <span className={`${profilePStyle} text-xs text-gray-500 ml-1`}>
                                                    <br></br>
                                                    （{subAgeTexts.join(' / ')}）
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
                    </AccordionSection>

                    {/* ============================== */}
                    {/* 下部エリア（横幅いっぱい） */}
                    {/* ============================== */}

                    {/* 詳細（中身が空のときは見出しごと非表示。非表示設定でも isAdmin なら表示） */}
                    {detailsVis.isVisible && (
                        <AccordionSection
                            title="詳細"
                            headingColor={themeActionBgColor}
                            defaultOpen={true}
                        >
                            <HierarchicalAccordion hierarchicalList={detailsList} />
                        </AccordionSection>
                    )}

                    {/* 人間関係 */}
                    <AccordionSection
                        title="関係性"
                        headingColor={themeActionBgColor}
                        defaultOpen={true}
                    >
                        <div className="w-full">
                            <RelationshipList
                                relationships={relationships}
                                charactersList={allCharasIdNameImg}
                                readonly={true}
                                themeColor={themeActionBgColor}
                            />
                        </div>
                    </AccordionSection>

                    {/* サブ画像 */}
                    {image_urls.length > 1 && (
                        <div className="mt-8">
                            {headingStyle('ギャラリー', undefined, {
                                backgroundColor: themeActionBgColor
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
                {logoutConfirmModal}

                <ExportModal
                    isOpen={isExportModalOpen}
                    title="キャラクターデータの出力"
                    message="表示中のキャラクターをどの形式で保存しますか？"
                    onClose={() => setIsExportModalOpen(false)}
                    onExportCsv={handleExportCsv}
                    onExportJson={handleExportJson}
                    csvButtonStyle={{
                        backgroundColor: themeActionBgColor,
                        color: themeActionTextColor,
                    }}
                    jsonButtonStyle={{
                        backgroundColor: themeActionBgColor,
                        color: themeActionTextColor,
                    }}
                />
            </main>
        </div>
    );
}


export default function ShowCharaForm() {
    return (
        <Suspense fallback={<div>読み込み中...</div>}>
            <ShowCharaFormMethod />
        </Suspense>
    );
}