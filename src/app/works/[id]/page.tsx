// src/app/works/[id]/page.tsx
// 作品表示ページ

'use client';

import { useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useWorkEdit } from "@/app/works/hooks/useWorkEdit";

import LoadingScreen from "@/app/components/LoadingScreen";

import { squareDecoration, profilePStyle, headingStyle, AccordionSection, BASE_COLOR, hiddenBadge } from "@/app/components/StyleDesign";
import WorkCharacterSection from "@/app/works/components/WorkCharacterSection";
import ImageGallery from "@/app/components/ImageGallery";
import LogoUploader from "@/app/works/components/LogoUploader";
import HierarchicalAccordion, { hasValidHierarchicalList } from "@/app/components/HierarchicalAccordion";
import { formatReleaseDate } from '@/app/works/utils/releaseDateUtils';
import { formatDateTime } from "@/app/utils/dateUtils";
import FloatingActionBar, {
    FLOATING_ACTION_ICONS,
    FLOATING_ACTION_LABELS,
    type FloatingActionItem
} from '@/app/components/FloatingActionBar';
import { useAuth } from "@/hooks/useAuth";
import { getPageVisibility, getSectionVisibility, hasNonEmptyText, hasItems } from "@/app/utils/visibilityUtils";
import PrivateBlockScreen, { PrivateBanner } from "@/app/components/PrivateBlockScreen";
import { useAuthActionModal } from "@/hooks/useAuthActionModal";

import { exportDataToJson } from "@/app/utils/exportJsonUtils";
import { exportDataToCsv } from "@/app/utils/exportCsvUtils";
import ExportModal from "@/app/components/ExportModal";

// 色
const themeColor = BASE_COLOR.bgColor;
const themeTextColor = BASE_COLOR.textColor;

function ShowWorkDetailMethod() {
    const router = useRouter();
    const { isAdmin } = useAuth();

    const {
        workId,
        fieldValues,
        glossaryList,
        detailsList,
        image_urls,
        created_at,
        updated_at,
        allCharasIdName,
        draftCharas,
        isLoading,
    } = useWorkEdit();

    const [showLogo, setShowLogo] = useState(true);

    // ==============================
    // 画面遷移
    // ==============================
    const GoToEditPage = () => {
        if (!workId) return;
        router.push(`/works/${workId}/edit`);
    };

    const BackToWorksPage = () => {
        router.push(`/works`);
    };

    const GoToCharaDetailPage = (charaId: string) => {
        router.push(`/characters/${charaId}`);
    };

    // ==============================
    // 出力
    // ==============================
    const handleExportJson = () => {
        const characterIds = (draftCharas ?? [])
            .map((c: { id?: string | null; character_id?: string | null }) => c.id ?? c.character_id)
            .filter((id): id is string => typeof id === "string" && id.length > 0);

        exportDataToJson({
            entityType: "work",
            singleSource: {
                id: workId,
                fieldValues,
                imageUrls: image_urls,
                glossaryList,
                detailsList,
                characterIds,
                createdAt: created_at,
                updatedAt: updated_at,
            },
        });
    };

    const handleExportCsv = () => {
        const characterIds = (draftCharas ?? [])
            .map((c: { id?: string | null; character_id?: string | null }) => c.id ?? c.character_id)
            .filter((id): id is string => typeof id === "string" && id.length > 0);

        exportDataToCsv({
            entityType: "work",
            singleSource: {
                id: workId,
                fieldValues,
                imageUrls: image_urls,
                glossaryList,
                detailsList,
                characterIds,
                characters: draftCharas,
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
                    id: "export-works",
                    label: FLOATING_ACTION_LABELS.export,
                    title: "表示中の作品を出力",
                    variant: "default" as const,
                    icon: FLOATING_ACTION_ICONS.export,
                    onClick: () => setIsExportModalOpen(true),
                },
                {
                    id: "edit",
                    label: FLOATING_ACTION_LABELS.edit,
                    title: "編集する",
                    variant: "edit" as const,
                    icon: FLOATING_ACTION_ICONS.edit,
                    onClick: GoToEditPage,
                },
            ]
            : []),
        {
            id: "list",
            label: FLOATING_ACTION_LABELS.list,
            title: "作品一覧",
            variant: "default" as const,
            icon: FLOATING_ACTION_ICONS.list,
            onClick: BackToWorksPage,
        },
    ];

    // ==============================
    // 公開非公開
    // ==============================
    const overviewVis = getSectionVisibility(
        hasNonEmptyText(fieldValues.overview),
        fieldValues.show_overview,
        isAdmin
    );

    const detailsVis = getSectionVisibility(
        hasItems(detailsList),
        fieldValues.show_details,
        isAdmin
    );

    // あらすじは未入力でも枠を出すので第1引数を true にする
    const synopsisText = hasNonEmptyText(fieldValues.synopsis) ? fieldValues.synopsis : "-";
    const synopsisVis = getSectionVisibility(true, fieldValues.show_synopsis, isAdmin);

    // 作品全体の公開状態
    const pageVis = getPageVisibility(fieldValues.show_work, isAdmin);

    // ==============================
    // スマホ・PC共通パーツ
    // ==============================
    // タイトル・ふりがな・発足日
    const titlePart = (
        <div className="flex flex-col gap-2.5 ml-2">
            <div className="flex items-stretch gap-3">
                {squareDecoration('w-3.5', {
                    backgroundColor: themeColor
                })}
                <div className="flex flex-col justify-center flex-1 min-w-0 gap-1 min-h-[3.5rem]">
                    <p className={`${profilePStyle} font-medium text-2xl text-slate-800`}>
                        {fieldValues.title || "無題の作品"}
                    </p>
                    {fieldValues.kana && fieldValues.kana !== fieldValues.title && (
                        <p className={`${profilePStyle} text-xs text-gray-700 ml-1`}>
                            {fieldValues.kana}
                        </p>
                    )}
                </div>
            </div>

            <div className="mt-3 ml-1 flex items-center justify-between gap-4">
                {/* 左端：略称バッジ */}
                <div className="min-w-0 shrink-0">
                    {fieldValues.abbreviation && (
                        <span className="inline-flex items-center rounded-xl bg-slate-200 px-3 py-1 text-xs font-medium text-slate-600 whitespace-nowrap">
                            {fieldValues.abbreviation!.trim()}
                        </span>
                    )}
                </div>

                {/* 右寄り固定開始：発足日（一番長い表記が入る幅を w-[...] で確保） */}
                <p className="w-[210px] shrink-0 text-left text-sm text-gray-500 italic inline-flex items-center gap-1.5 whitespace-nowrap">
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="w-3.5 h-3.5 shrink-0 not-italic text-gray-400 origin-bottom -skew-x-12"
                        aria-hidden="true"
                    >
                        <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                        <line x1="4" y1="22" x2="4" y2="15" />
                    </svg>
                    <span>発足日：{formatReleaseDate(fieldValues.release_date)}</span>
                </p>
            </div>
        </div>
    );

    // あらすじ（未入力時は「-」。非表示設定でも isAdmin なら表示）
    const synopsisPart = synopsisVis.isVisible ? (
        <AccordionSection
            title="あらすじ"
            headingColor={themeColor}
            openOnDesktop={true}
            isHiddenForPublic={synopsisVis.isHiddenForPublic}
        >
            <p className={`${profilePStyle} whitespace-pre-wrap`}>
                {synopsisText}
            </p>
        </AccordionSection>
    ) : null;

    // ロゴ・メイン画像（常時表示＋切り替えボタン）
    const imagePart = (
        <div className="flex flex-col items-center justify-center w-full">
            <div className="relative w-120 h-120 max-w-full">
                <button
                    type="button"
                    onClick={() => setShowLogo(!showLogo)}
                    className="absolute bottom-3 right-3 z-10 px-3 py-1.5 text-xs font-bold bg-white/80 hover:bg-white text-slate-600 backdrop-blur-sm rounded-lg shadow-md transition-colors cursor-pointer"
                >
                    {showLogo ? '⇄ メイン画像' : '⇄ ロゴ'}
                </button>

                {showLogo ? (
                    <LogoUploader
                        imageUrl={fieldValues.logo}
                        readonly={true}
                        className="w-full h-full overflow-hidden"
                    />
                ) : (
                    <ImageGallery
                        mode="main"
                        initialUrls={image_urls}
                        readonly={true}
                        itemClassName="w-full h-full overflow-hidden"
                    />
                )}
            </div>
        </div>
    );

    // 用語アコーディオン用
    const hasValidGlossary = hasValidHierarchicalList(glossaryList);

    // ===============================
    if (isLoading) {
        return <LoadingScreen message="作品データを読み込み中..." />;
    }

    // 非公開作品かつ管理者でない場合はブロック表示
    if (pageVis.shouldBlock) {
        return <PrivateBlockScreen str="作品" backToPage={BackToWorksPage} />;
    }

    return (
        <div className="min-h-screen w-full bg-white text-black">
            <main className="bg-white py-8 px-4 md:px-8 transition-colors duration-300">
                {/* 全体を包む1つのカードブロック */}
                <div className="max-w-5xl mx-auto bg-slate-50/90 backdrop-blur-md rounded-3xl p-6 md:p-12 pb-6">
                    {/* 非公開作品にのみ表示 */}
                    {pageVis.isHiddenForPublic && (
                        <PrivateBanner />
                    )}
                    {/* ============================== */}
                    {/* 第一セット：スマホ用レイアウト（縦並び） */}
                    {/* ============================== */}
                    <div className="flex flex-col gap-6 md:hidden mb-8">
                        {titlePart}
                        {imagePart}
                        {synopsisPart}
                    </div>

                    {/* ============================== */}
                    {/* 第一セット：PC用レイアウト（左：タイトル・発足日・あらすじ / 右：メイン画像・ロゴ） */}
                    {/* ============================== */}
                    <div className="hidden md:grid grid-cols-2 gap-8 items-center mb-8">
                        <div className="flex flex-col justify-center gap-6">
                            {titlePart}
                            {synopsisPart}
                        </div>
                        <div>
                            {imagePart}
                        </div>
                    </div>

                    {/* ============================== */}
                    {/* 概要（空なら見出しごと非表示。非表示設定でも isAdmin なら表示） */}
                    {/* ============================== */}
                    {overviewVis.isVisible && (
                        <AccordionSection
                            title="概要"
                            headingColor={themeColor}
                            isHiddenForPublic={overviewVis.isHiddenForPublic}
                            iconType="arrow"
                        >
                            <p className={`${profilePStyle} whitespace-pre-wrap`}>
                                {fieldValues.overview}
                            </p>
                        </AccordionSection>
                    )}

                    {/* ============================== */}
                    {/* 詳細（空なら見出しごと非表示。非表示設定でも isAdmin なら表示） */}
                    {/* ============================== */}
                    {detailsVis.isVisible && (
                        <div className="mt-8">
                            {headingStyle(
                                '詳細',
                                undefined,
                                { backgroundColor: themeColor },
                                { isHiddenForPublic: detailsVis.isHiddenForPublic }
                            )}
                            <HierarchicalAccordion hierarchicalList={detailsList} />
                        </div>
                    )}

                    {/* ============================== */}
                    {/* 第四セット：Glossary（用語集）（空なら見出しごと非表示） */}
                    {/* ============================== */}
                    {hasValidGlossary && (
                        <div className="mt-8">
                            {headingStyle('用語・設定', undefined, {
                                backgroundColor: themeColor
                            })}
                            <HierarchicalAccordion hierarchicalList={glossaryList} />
                        </div>
                    )}


                    {/* ============================== */}
                    {/* 第五セット：登場キャラクター */}
                    {/* ============================== */}
                    <div className="mt-8">
                        {headingStyle('登場キャラクター', undefined, {
                            backgroundColor: themeColor
                        })}
                        <div className="mt-4 ml-4">
                            <WorkCharacterSection
                                readonly={true}
                                allCharasIdName={allCharasIdName}
                                charasInWork={draftCharas}
                                onAddExistingCharacter={() => { }}
                                onAddNewCharacter={() => { }}
                                onRemoveCharacter={() => { }}
                                goToCharaEditPage={GoToCharaDetailPage}
                            />
                        </div>
                    </div>

                    {/* ============================== */}
                    {/* サブ画像（空なら見出しごと非表示） */}
                    {/* ============================== */}
                    {image_urls.length > 1 && (
                        <div className="mt-8">
                            {headingStyle('ギャラリー', undefined, {
                                backgroundColor: themeColor
                            })}
                            <div className="mt-4 ml-6">
                                <ImageGallery
                                    mode="sub"
                                    initialUrls={image_urls}
                                    readonly={true}
                                    itemClassName="w-32 h-32"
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
                    title="作品データの出力"
                    message="表示中の作品をどの形式で保存しますか？"
                    onClose={() => setIsExportModalOpen(false)}
                    onExportCsv={handleExportCsv}
                    onExportJson={handleExportJson}
                    csvButtonStyle={{
                        backgroundColor: themeColor,
                        color: themeTextColor,
                    }}
                    jsonButtonStyle={{
                        backgroundColor: themeColor,
                        color: themeTextColor,
                    }}
                />
            </main>
        </div>
    );
}

export default function ShowWorkDetail() {
    return (
        <Suspense fallback={<div>読み込み中...</div>}>
            <ShowWorkDetailMethod />
        </Suspense>
    );
}