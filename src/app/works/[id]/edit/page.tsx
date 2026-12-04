'use client';

import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useWorkEdit } from "../../hooks/useWorkEdit";
import { useUnsavedChanges } from "@/app/hooks/useUnsavedChanges";
import { useShortcutSave } from "@/app/hooks/useShortcutSave";
import LogoUploader from "../../components/LogoUploader";
import ImageGallery from "@/app/components/ImageGallery";
import WorkCharacterSection from "../../components/WorkCharacterSection";

import LoadingScreen from "@/app/components/LoadingScreen";
import {
    squareDecoration,
    profilePStyle,
    headingStyle,
    profileBlockStyle,
    profileInputStyle_long,
    profileInputStyle,
    profileRowStyle,
    profileLabelStyle
} from "@/app/components/StyleDesign";
import FloatingActionBar from "@/app/components/FloatingActionBar";
import LeaveConfirmModal from "@/app/components/LeaveConfirmModal";
import ConfirmModal from "@/app/components/ConfirmModal";
import { renderDisplaySwitch } from "@/app/components/RenderDisplaySwitch";
import { useDeleteEntity } from "@/app/hooks/useDeleteEntity";
import AdminGuard from "@/components/AdminGuard";

// 色
const themeColor = "#303338"; // slate-800
const themeTextColor = "#ffffff"; // 白
// 保存確認モーダルの「保存して戻る」ボタンのスタイル（後からここだけ変更可能）
const SAVE_AND_LEAVE_BUTTON_STYLE = "bg-slate-800 text-white";

// 作品追加・編集ページ
function CreateWorkForm() {
    const router = useRouter(); // ページ遷移用

    // 司令塔フックから必要なものだけをスッキリ受け取る
    const {
        workId,
        fieldValues,
        glossaryList,
        image_urls,
        setImage_urls,
        allCharasIdName,
        isLoading,
        draftCharas,
        addExistingCharacter,
        addNewCharacter,
        removeDraftCharacter,
        handleChange,
        handleFieldValueChange,
        handleAddGlossaryRow,
        handleGlossaryChange,
        handleDeleteGlossaryRow,
        handleToggleChange,
        handleSubmit,
    } = useWorkEdit();

    // SSR対策用（Portal用）
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
    }, []);

    // ==============================
    // 保存前にページ移動したときに保存か破棄か確認する用
    // ==============================
    const [isDirty, setIsDirty] = useState(false);
    const isInitialMount = useRef(true);

    useEffect(() => {
        if (isLoading) {
            isInitialMount.current = true;
            setIsDirty(false);
        } else {
            isInitialMount.current = false;
        }
    }, [isLoading]);

    const isDeletingOrLeavingRef = useRef(false);

    useEffect(() => {
        if (isInitialMount.current || isLoading || isDeletingOrLeavingRef.current) return;
        setIsDirty(true);
    }, [fieldValues, fieldValues.default_custom_keys, glossaryList, draftCharas]);

    const {
        showLeaveConfirmModal,
        guardNavigate,
        handleConfirmSave,
        handleConfirmDiscard,
        handleCancelLeave,
        bypassUnsavedGuard,
    } = useUnsavedChanges({
        isDirty,
        destinationUrl: `/works/${workId}`,
        onSave: async () => {
            const syntheticEvent = { preventDefault: () => { } } as React.FormEvent<HTMLFormElement>;
            await handleSubmit(syntheticEvent);
            setIsDirty(false);
        },
    });

    // ==============================
    // 削除処理
    const { deleteEntity, isDeleting } = useDeleteEntity();
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    const handleConfirmDelete = async () => {
        if (!workId || isDeleting) return;
        try {
            isDeletingOrLeavingRef.current = true;
            await deleteEntity({
                type: 'work',
                id: workId,
                logo: fieldValues.logo,
                image_urls: image_urls,
            });

            bypassUnsavedGuard();
            setIsDirty(false); // 未保存フラグを解除
            setIsDeleteModalOpen(false);
            router.push(`/works`); // 作品一覧へ戻る処理
        } catch (error) {
            isDeletingOrLeavingRef.current = false;
            console.error('作品削除エラー:', error);
            alert("作品削除に失敗しました");
        }
    };

    // ==============================
    // 作品一覧に戻る
    // ==============================
    const BackToWorksPage = () => {
        guardNavigate();
    };


    // 各キャラページへ
    const GoToCharaEditPage = (id: string) => {
        router.push(`/characters/${id}`);
    };

    // 保存処理を行ってからページ遷移するカスタム送信関数
    const handleFormSubmitWithRedirect = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        try {
            await handleSubmit(e);
            setIsDirty(false);
            router.push(`/works/${workId}`);
        } catch (error) {
            console.error("保存に失敗しました:", error);
            alert("保存失敗");
        }
    };

    // ==============================
    // Ctrl + S での保存ショートカットを有効化
    // ==============================
    useShortcutSave({
        onSave: () => {
            const form = document.getElementById('work-form') as HTMLFormElement;
            if (form) {
                form.requestSubmit();
            }
        },
    });

    // ==============================
    // テキストエリア自動リサイズ処理
    // ==============================
    const applyAutoHeight = (el: HTMLTextAreaElement | null, allowShrink: boolean) => {
        if (!el) return;

        if (allowShrink) {
            el.style.height = 'auto';
            el.style.height = `${el.scrollHeight}px`;
            return;
        }

        const currentHeight = el.getBoundingClientRect().height;
        if (el.scrollHeight > currentHeight) {
            el.style.height = `${el.scrollHeight}px`;
        }
    };

    const handleInputResize = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        handleChange(e as unknown as React.ChangeEvent<HTMLInputElement>);
        applyAutoHeight(e.target, false);
    };

    const renderTextArea = ({
        label,
        name,
        value,
        onChange,
        placeholder,
        isLong = false,
        customClassName = "",
    }: {
        label?: string;
        name?: keyof typeof fieldValues;
        value?: string;
        onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
        placeholder: string;
        isLong?: boolean;
        customClassName?: string;
    }) => {
        const val = name ? String(fieldValues[name] ?? "") : (value ?? "");

        const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
            if (name) {
                handleInputResize(e);
            } else if (onChange) {
                onChange(e);
                applyAutoHeight(e.target, false);
            }
        };

        const handleTextareaBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
            applyAutoHeight(e.target, true);
        };

        const defaultStyle = customClassName
            ? ""
            : (isLong ? profileInputStyle_long : profileInputStyle);

        const textareaElement = (
            <textarea
                name={name as string | undefined}
                value={val}
                onChange={handleTextareaChange}
                onBlur={handleTextareaBlur}
                rows={1}
                className={`${defaultStyle} ${customClassName}`.trim()}
                placeholder={placeholder}
            />
        );

        if (label) {
            return (
                <div className={profileRowStyle}>
                    <span className={profileLabelStyle}>{label}</span>
                    {textareaElement}
                </div>
            );
        }

        return textareaElement;
    };

    // 初期表示・用語やキャラ行の増減・画面サイズ変更時に高さを再計算（文字入力のたびには縮めない）
    useEffect(() => {
        const adjustHeights = () => {
            requestAnimationFrame(() => {
                const textareas = document.querySelectorAll('textarea');
                textareas.forEach((el) => {
                    el.style.height = 'auto';
                    el.style.height = `${el.scrollHeight}px`;
                });
            });
        };

        adjustHeights();
        window.addEventListener('resize', adjustHeights);

        return () => {
            window.removeEventListener('resize', adjustHeights);
        };
    }, [isLoading, glossaryList.length, draftCharas.length]);

    // ==============================
    // 用語削除用
    const [deletingGlossaryIndex, setDeletingGlossaryIndex] = useState<number | null>(null);

    const handleConfirmDeleteGlossary = () => {
        if (deletingGlossaryIndex === null) return;
        handleDeleteGlossaryRow(deletingGlossaryIndex);
        setDeletingGlossaryIndex(null);
    };

    const trimmedTerm =
        deletingGlossaryIndex !== null
            ? glossaryList[deletingGlossaryIndex]?.term?.trim()
            : '';

    const targetGlossaryLabel = trimmedTerm ? `「${trimmedTerm}」` : 'この用語';

    // ==============================
    // ヘッダーパーツ（タイトル・ふりがな・概要）
    // ==============================
    const titlePart = (
        <div className="flex items-stretch gap-3 ml-2">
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
            {renderDisplaySwitch({
                name: "show_work",
                checked: fieldValues.show_work,
                onChange: handleToggleChange,
            })}
        </div>
    );

    const synopsisPart = (
        <div className="ml-2">
            <div className="flex flex-wrap items-center gap-2">
                {headingStyle('あらすじ', undefined, {
                    backgroundColor: themeColor
                })}
                {renderDisplaySwitch({
                    name: "show_synopsis",
                    checked: fieldValues.show_synopsis,
                    onChange: handleToggleChange,
                })}
            </div>
            <div className="mt-2 ml-2">
                {renderTextArea({ name: 'synopsis', placeholder: 'あらすじを入力', isLong: true })}
            </div>
        </div>
    );

    const logoPart = (
        <div className="flex flex-col items-center justify-center w-full">
            <div className="relative w-96 h-[240px] max-w-full">
                <LogoUploader
                    imageUrl={fieldValues.logo}
                    onImageChange={(url) => {
                        handleChange({
                            target: { name: 'logo', value: url ?? '' }
                        } as unknown as React.ChangeEvent<HTMLInputElement>);
                    }}
                    className="w-full h-full overflow-hidden"
                    cropStyle={{
                        accentColor: themeColor,
                        textColor: themeTextColor
                    }}
                />
            </div>
        </div>
    );

    // 作品情報
    const workInfoPart = (
        <div>
            {headingStyle('作品情報', undefined, {
                backgroundColor: themeColor
            })}
            <div className="w-full grid grid-cols-1 md:grid-cols-2 md:gap-x-5 mt-4">
                <div className={`${profileBlockStyle} max-w-none w-full md:col-span-2`}>
                    {renderTextArea({ label: 'タイトル', name: 'title', placeholder: 'タイトルを入力' })}
                    {renderTextArea({ label: 'ふりがな', name: 'kana', placeholder: 'ふりがなを入力' })}
                    {renderTextArea({ label: '発足日', name: 'release_date', placeholder: '発足日を入力（yyyy-mm-dd）' })}
                    {renderTextArea({ label: 'カスタム項目', value: fieldValues.default_custom_keys, onChange: (e) => handleFieldValueChange('default_custom_keys', e.target.value), placeholder: 'カスタム項目を入力（"、"区切り）' })}
                </div>
            </div>
        </div>
    );

    if (isLoading) {
        return <LoadingScreen message="作品データを読み込み中..." />;
    }

    return (
        <AdminGuard
            backHref={workId ? `/works/${workId}` : "/works"}
            backLabel="作品ページへ戻る"
        >
            <main className="min-h-screen bg-slate-50 py-8 px-4 md:px-8 transition-colors duration-300 relative">
                <form id="work-form" onSubmit={handleFormSubmitWithRedirect}>
                    <div className="max-w-5xl mx-auto bg-white backdrop-blur-md rounded-3xl p-6 md:p-12 pb-24">

                        {/* ============================== */}
                        {/* スマホ用：タイトル → ロゴ → 作品情報 → 概要 */}
                        {/* ============================== */}
                        <div className="flex flex-col gap-8 md:hidden mb-8">
                            {titlePart}
                            {logoPart}
                            {workInfoPart}
                            {synopsisPart}
                        </div>

                        {/* ============================== */}
                        {/* PC用 第一セット（今のまま：左タイトル・概要 / 右ロゴ） */}
                        {/* ============================== */}
                        <div className="hidden md:grid grid-cols-2 gap-8 items-center mb-8">
                            <div className="flex flex-col justify-center gap-6">
                                {titlePart}
                                {synopsisPart}
                            </div>
                            <div>
                                {logoPart}
                            </div>
                        </div>

                        {/* ============================== */}
                        {/* PC用 第二セット：作品情報（スマホは上で表示済みなので非表示） */}
                        {/* ============================== */}
                        <div className="hidden md:block mt-8">
                            {workInfoPart}
                        </div>

                        <div className="mt-8">
                            <div className="flex flex-wrap items-center gap-2">
                                {headingStyle('概要', undefined, {
                                    backgroundColor: themeColor
                                })}
                                {renderDisplaySwitch({
                                    name: "show_overview",
                                    checked: fieldValues.show_overview,
                                    onChange: handleToggleChange,
                                })}
                            </div>
                            <div className="mt-4 ml-2">
                                {renderTextArea({ name: 'overview', placeholder: '概要を入力', isLong: true })}
                            </div>
                        </div>

                        {/* ============================== */}
                        {/* 第三セット：詳細 */}
                        {/* ============================== */}
                        <div className="mt-8">
                            <div className="flex flex-wrap items-center gap-2">
                                {headingStyle('詳細', undefined, {
                                    backgroundColor: themeColor
                                })}
                                {renderDisplaySwitch({
                                    name: "show_details",
                                    checked: fieldValues.show_details,
                                    onChange: handleToggleChange,
                                })}
                            </div>
                            <div className="mt-4 ml-2">
                                {renderTextArea({ name: 'details', placeholder: '詳細を入力', isLong: true })}
                            </div>
                        </div>

                        {/* ============================== */}
                        {/* 第四セット：Glossary（用語集） */}
                        {/* ============================== */}
                        <div className="mt-8">
                            <div className="flex items-center gap-6 mb-2">
                                {headingStyle('用語・設定', undefined, {
                                    backgroundColor: themeColor
                                })}
                                <button
                                    type="button"
                                    onClick={handleAddGlossaryRow}
                                    className="px-4 py-2 rounded-lg text-sm font-medium bg-slate-800 text-white transition-colors hover:opacity-90 shadow-sm cursor-pointer"
                                >
                                    + 用語を追加
                                </button>
                            </div>

                            <div className="mt-4 flex flex-col gap-4 max-w-4xl">
                                {glossaryList.length === 0 ? (
                                    <p className="ml-2 text-sm text-gray-400">
                                        用語が登録されていません
                                    </p>
                                ) : (
                                    glossaryList.map((item, index) => (
                                        <div
                                            key={index}
                                            className="relative bg-slate-50/80 border border-slate-200 rounded-2xl p-5 flex flex-col gap-4"
                                        >
                                            <button
                                                type="button"
                                                onClick={() => setDeletingGlossaryIndex(index)}
                                                aria-label="用語を削除"
                                                title="削除する"
                                                className="absolute top-3 right-3 w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                            >
                                                ✕
                                            </button>

                                            <div className="flex items-center gap-3 pr-8">
                                                {squareDecoration('w-1.5 h-6 bg-slate-800')}
                                                <div className="flex-1 min-w-0">
                                                    {renderTextArea({
                                                        value: item.term,
                                                        onChange: (e) => handleGlossaryChange(index, 'term', e.target.value),
                                                        placeholder: '用語名',
                                                        customClassName: `${profilePStyle} text-lg font-bold text-slate-800 pt-2 pb-1 resize-none overflow-hidden focus:outline-none leading-normal`,
                                                    })}
                                                </div>
                                            </div>

                                            <div className="ml-4 mt-1">
                                                {renderTextArea({
                                                    value: item.description,
                                                    onChange: (e) => handleGlossaryChange(index, 'description', e.target.value),
                                                    placeholder: `${item.term || '用語'}の説明を入力`,
                                                    isLong: true,
                                                })}
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>

                            <ConfirmModal
                                isOpen={deletingGlossaryIndex !== null}
                                title="用語の削除"
                                message={`${targetGlossaryLabel}を削除しますか？`}
                                confirmText="削除する"
                                cancelText="キャンセル"
                                onConfirm={handleConfirmDeleteGlossary}
                                onCancel={() => setDeletingGlossaryIndex(null)}
                                onClose={() => setDeletingGlossaryIndex(null)}
                            />
                        </div>

                        {/* ============================== */}
                        {/* 第五セット：登場キャラクター */}
                        {/* ============================== */}
                        <div className="mt-8">
                            {headingStyle('登場キャラクター', undefined, {
                                backgroundColor: themeColor
                            })}

                            <div className="mt-4 ml-4">
                                <WorkCharacterSection
                                    readonly={false}
                                    allCharasIdName={allCharasIdName}
                                    charasInWork={draftCharas}
                                    onAddExistingCharacter={addExistingCharacter}
                                    onAddNewCharacter={addNewCharacter}
                                    onRemoveCharacter={removeDraftCharacter}
                                    goToCharaEditPage={GoToCharaEditPage}
                                />
                            </div>
                        </div>

                        {/* 画像 */}
                        <div className="mt-8">
                            {headingStyle('画像', undefined, {
                                backgroundColor: themeColor
                            })}
                            <div className="mt-4 ml-6">
                                <ImageGallery
                                    initialUrls={image_urls}
                                    onImagesChange={(newUrls) => setImage_urls(newUrls)}
                                    itemClassName="w-32 h-32"
                                    cropStyle={{
                                        accentColor: themeColor,
                                        textColor: themeTextColor
                                    }}
                                />
                            </div>
                        </div>

                    </div>
                </form>
                {/* ============================== */}
                {/* アクションボタン（保存・戻る） */}
                {/* ============================== */}
                <FloatingActionBar
                    items={[
                        {
                            id: 'save',
                            label: '保存',
                            title: '保存する',
                            type: 'submit',
                            form: 'work-form',
                            disabled: isDeleting,
                            className: 'text-indigo-600 hover:bg-indigo-50',
                            icon: (
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                </svg>
                            ),
                        },
                        {
                            id: 'delete',
                            label: '削除',
                            title: '作品を削除する',
                            variant: 'danger',
                            disabled: isDeleting,
                            onClick: () => setIsDeleteModalOpen(true),
                            icon: (
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                            ),
                        },
                        {
                            id: 'back',
                            label: '戻る',
                            title: '作品表示ページへ戻る',
                            disabled: isDeleting,
                            onClick: BackToWorksPage,
                            icon: (
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                </svg>
                            ),
                        },
                    ]}
                />

                <ConfirmModal
                    isOpen={isDeleteModalOpen}
                    title="作品の削除"
                    message={`「${fieldValues.title || 'この作品'}」を削除しますか？紐づく画像や関連データも削除されます。`}
                    confirmText={isDeleting ? '削除中...' : '削除する'}
                    cancelText="キャンセル"
                    onConfirm={handleConfirmDelete}
                    onCancel={() => {
                        if (!isDeleting) setIsDeleteModalOpen(false);
                    }}
                    onClose={() => {
                        if (!isDeleting) setIsDeleteModalOpen(false);
                    }}
                />

                <LeaveConfirmModal
                    isOpen={showLeaveConfirmModal}
                    saveButtonClassName={SAVE_AND_LEAVE_BUTTON_STYLE}
                    onDiscard={handleConfirmDiscard}
                    onSave={handleConfirmSave}
                    onClose={handleCancelLeave}
                />
            </main>
        </AdminGuard>
    );
}

export default function CreageWorkPage() {
    return (
        <Suspense fallback={<LoadingScreen message="読み込み中..." />}>
            <CreateWorkForm />
        </Suspense>
    );
}