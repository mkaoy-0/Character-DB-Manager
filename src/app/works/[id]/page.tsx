// 作品表示ページ

'use client';

import { useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useWorkEdit } from "@/app/works/hooks/useWorkEdit";

import LoadingScreen from "@/app/components/LoadingScreen";

import * as styleDesign from "@/app/characters/components/styleDesign";
import WorkCharacterSection from "@/app/works/components/WorkCharacterSection";
import ImageGallery from "@/app/characters/components/imageGallery";
import LogoUploader from "@/app/works/components/LogoUploader";
import GlossaryAccordion from "@/app/works/components/GlossaryAccordion";
import { formatReleaseDate } from '@/app/works/utils/releaseDateUtils';
import { formatDateTime } from "@/app/characters/utils/dateUtils";

function _ShowWorkDetail() {
    const router = useRouter();

    const {
        workId,
        formData,
        glossaryList,
        image_urls,
        created_at,
        updated_at,
        allCharasIdName,
        draftCharas,
        isLoading,
    } = useWorkEdit();

    const [showLogo, setShowLogo] = useState(false);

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
    // スマホ・PC共通パーツ
    // ==============================
    // タイトル・ふりがな・発足日
    const titlePart = (
        <div className="flex flex-col gap-2.5 ml-2">
            <div className="flex items-stretch gap-3">
                {styleDesign.squareDecoration('w-3.5', {
                    backgroundColor: '#94a3b8'
                })}
                <div className="flex flex-col justify-center flex-1 min-w-0 gap-1 min-h-[3.5rem]">
                    <p className={`${styleDesign.profilePStyle} font-medium text-2xl`}>
                        {formData.title || "無題の作品"}
                    </p>
                    {formData.kana && formData.kana !== formData.title && (
                        <p className={`${styleDesign.profilePStyle} text-xs text-gray-500 ml-1`}>
                            {formData.kana}
                        </p>
                    )}
                </div>
            </div>
            <div className="mt-3 ml-1">
                <p className={`${styleDesign.profilePStyle} text-sm text-gray-500 italic`}>
                    🏳 発足日：{formatReleaseDate(formData.release_date)}
                </p>
            </div>
        </div>
    );

    const synopsisText = formData.synopsis && formData.synopsis.trim() !== ""
        ? formData.synopsis
        : "-";

    // あらすじ（空でも常に表示、未入力時は「-」）
    const synopsisPart = (
        <div className="ml-2">
            {styleDesign.headingStyle('あらすじ', undefined, {
                backgroundColor: '#94a3b8'
            })}
            <div className="mt-2 ml-4">
                <p className={`${styleDesign.profilePStyle} whitespace-pre-wrap`}>
                    {synopsisText}
                </p>
            </div>
        </div>
    );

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
                        imageUrl={formData.logo}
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

    const hasValidGlossary = glossaryList.some(
        (item) => item.term.trim() !== "" || item.description.trim() !== ""
    );

    // ===============================
    if (isLoading) {
        return <LoadingScreen message="作品データを読み込み中..." />;
    }

    return (
        <main className="min-h-screen bg-white py-8 px-4 md:px-8 transition-colors duration-300">
            {/* 全体を包む1つのカードブロック */}
            <div className="max-w-5xl mx-auto bg-slate-50/90 backdrop-blur-md rounded-3xl p-6 md:p-12 pb-6">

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
                {/* 概要（空なら見出しごと非表示） */}
                {/* ============================== */}
                {formData.overview && formData.overview.trim() !== "" && (
                    <div className="mt-8">
                        {styleDesign.headingStyle('概要', undefined, {
                            backgroundColor: '#94a3b8'
                        })}
                        <div className="mt-4 ml-6">
                            <p className={`${styleDesign.profilePStyle} whitespace-pre-wrap`}>
                                {formData.overview}
                            </p>
                        </div>
                    </div>
                )}

                {/* ============================== */}
                {/* 詳細（空なら見出しごと非表示） */}
                {/* ============================== */}
                {formData.details && formData.details.trim() !== "" && (
                    <div className="mt-8">
                        {styleDesign.headingStyle('詳細', undefined, {
                            backgroundColor: '#94a3b8'
                        })}
                        <div className="mt-4 ml-6">
                            <p className={`${styleDesign.profilePStyle} whitespace-pre-wrap`}>
                                {formData.details}
                            </p>
                        </div>
                    </div>
                )}

                {/* ============================== */}
                {/* 第四セット：Glossary（用語集）（空なら見出しごと非表示） */}
                {/* ============================== */}
                {hasValidGlossary && (
                    <div className="mt-8">
                        {styleDesign.headingStyle('Glossary（用語）', undefined, {
                            backgroundColor: '#94a3b8'
                        })}
                        <GlossaryAccordion glossaryList={glossaryList} />
                    </div>
                )}

                {/* ============================== */}
                {/* 第五セット：登場キャラクター */}
                {/* ============================== */}
                <div className="mt-8">
                    {styleDesign.headingStyle('登場キャラクター', undefined, {
                        backgroundColor: '#94a3b8'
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
                        {styleDesign.headingStyle('ギャラリー', undefined, {
                            backgroundColor: '#94a3b8'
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
            <div className="fixed bottom-6 right-6 z-50 flex items-center gap-1.5 bg-white/90 backdrop-blur-md px-3 py-2 rounded-full shadow-xl border border-slate-200 transition-all hover:shadow-2xl">
                <button
                    type="button"
                    onClick={GoToEditPage}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
                    title="編集する"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    <span className="hidden sm:inline">編集</span>
                </button>

                <div className="w-[1px] h-4 bg-slate-200" />

                <button
                    type="button"
                    onClick={BackToWorksPage}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
                    title="作品一覧に戻る"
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

export default function ShowWorkDetail() {
    return (
        <Suspense fallback={<div>読み込み中...</div>}>
            <_ShowWorkDetail />
        </Suspense>
    );
}