'use client';

import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useWorkForm } from "../hooks/useWorkForm";
import { useCharacterSubmit, type CandidateCharacter } from "@/app/works/hooks/useCharacterSubmit";
import * as workService from "@/app/services/workService";
import { useUnsavedChanges } from "@/app/hooks/useUnsavedChanges";
import { useShortcutSave } from "@/app/hooks/useShortcutSave";
import LogoUploader from "../components/LogoUploader";
import ImageGallery from "@/app/components/ImageGallery";
import WorkCharacterSection from "../components/WorkCharacterSection";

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
import AdminGuard from "@/components/AdminGuard";

const themeColor = "#1d293d"; // slate-800
const themeTextColor = "#ffffff"; // 白
const SAVE_AND_LEAVE_BUTTON_STYLE = "bg-slate-800 text-white";

function CreateWorkForm() {
    const router = useRouter();

    const {
        fieldValues,
        image_urls,
        setImage_urls,
        glossaryList,
        handleChange,
        handleFieldValueChange,
        handleAddGlossaryRow,
        handleGlossaryChange,
        handleDeleteGlossaryRow,
        handleToggleChange,
        handleSubmit,
    } = useWorkForm(null);

    const {
        draftCharas,
        addExistingCharacter,
        addNewCharacter,
        removeDraftCharacter,
    } = useCharacterSubmit({ initialCharas: [] });

    const [isSaving, setIsSaving] = useState(false);
    const [allCharasIdName, setAllCharasIdName] = useState<CandidateCharacter[]>([]);
    const [createdWorkId, setCreatedWorkId] = useState<string | null>(null);

    // 既存キャラ候補を取得
    useEffect(() => {
        let active = true;
        const loadCharas = async () => {
            try {
                const list = await workService.fetchAllCharaOfIdName();
                if (active && Array.isArray(list)) {
                    setAllCharasIdName(list);
                }
            } catch (error) {
                console.error("キャラクター候補の取得エラー:", error);
            }
        };
        loadCharas();
        return () => {
            active = false;
        };
    }, []);

    // ==============================
    // 未保存のまま離脱する際の確認用
    // ==============================
    const [isDirty, setIsDirty] = useState(false);
    const isInitialMount = useRef(true);
    const isLeavingRef = useRef(false);

    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;
            return;
        }
        if (isLeavingRef.current) return;
        setIsDirty(true);
    }, [fieldValues, fieldValues.default_custom_keys, glossaryList, draftCharas, image_urls]);

    const executeSave = async (): Promise<string | undefined> => {
        const syntheticEvent = { preventDefault: () => { } } as React.FormEvent<HTMLFormElement>;
        const savedId = await handleSubmit(syntheticEvent, draftCharas, setIsSaving);
        if (savedId) {
            setCreatedWorkId(savedId);
        }
        setIsDirty(false);
        return savedId;
    };

    const {
        showLeaveConfirmModal,
        guardNavigate,
        handleConfirmSave,
        handleConfirmDiscard,
        handleCancelLeave,
        bypassUnsavedGuard,
    } = useUnsavedChanges({
        isDirty,
        destinationUrl: createdWorkId ? `/works/${createdWorkId}` : "/works",
        onSave: async () => {
            await executeSave();
        },
    });

    // 作品一覧に戻る
    const BackToWorksPage = () => {
        guardNavigate();
    };

    // キャラ詳細・編集ページへ遷移
    const GoToCharaEditPage = (id: string) => {
        if (!id) return;
        router.push(`/characters/${id}`);
    };

    // フォーム送信（新規作成 → 作成された作品ページへ遷移）
    const handleFormSubmitWithRedirect = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (isSaving) return;
        try {
            isLeavingRef.current = true;
            const savedId = await handleSubmit(e, draftCharas, setIsSaving);
            bypassUnsavedGuard();
            setIsDirty(false);
            if (savedId) {
                router.push(`/works/${savedId}`);
            } else {
                router.push("/works");
            }
        } catch (error) {
            isLeavingRef.current = false;
            console.error("作品の作成に失敗しました:", error);
        }
    };

    // Ctrl + S で保存
    useShortcutSave({
        onSave: () => {
            const form = document.getElementById('work-create-form') as HTMLFormElement | null;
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
        return () => window.removeEventListener('resize', adjustHeights);
    }, [glossaryList.length, draftCharas.length]);

    // 用語削除確認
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

    // ヘッダーパーツ
    const titlePart = (
        <div className="flex items-stretch gap-3 ml-2">
            {squareDecoration('w-3.5', {
                backgroundColor: '#303338'
            })}
            <div className="flex flex-col justify-center flex-1 min-w-0 gap-1 min-h-[3.5rem]">
                <p className={`${profilePStyle} font-medium text-2xl text-slate-800`}>
                    {fieldValues.title || "新規作品"}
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

    if (isSaving) {
        return <LoadingScreen message="作品を保存中..." />;
    }

    return (
        <AdminGuard
            backHref="/works"
            backLabel="作品一覧へ戻る"
        >
            <main className="min-h-screen bg-slate-50 py-8 px-4 md:px-8 transition-colors duration-300 relative">
                <form id="work-create-form" onSubmit={handleFormSubmitWithRedirect}>
                    <div className="max-w-5xl mx-auto bg-white backdrop-blur-md rounded-3xl p-6 md:p-12 pb-24">

                        {/* スマホ用 */}
                        <div className="flex flex-col gap-8 md:hidden mb-8">
                            {titlePart}
                            {logoPart}
                            {workInfoPart}
                            {synopsisPart}
                        </div>

                        {/* PC用 第一セット */}
                        <div className="hidden md:grid grid-cols-2 gap-8 items-center mb-8">
                            <div className="flex flex-col justify-center gap-6">
                                {titlePart}
                                {synopsisPart}
                            </div>
                            <div>
                                {logoPart}
                            </div>
                        </div>

                        {/* PC用 第二セット：作品情報 */}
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

                        {/* 第三セット：詳細 */}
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

                        {/* 第四セット：Glossary */}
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

                        {/* 第五セット：登場キャラクター */}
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

                {/* アクションボタン（保存・戻る） */}
                <FloatingActionBar
                    items={[
                        {
                            id: 'save',
                            label: '作成',
                            title: '作品を新規作成する',
                            type: 'submit',
                            form: 'work-create-form',
                            disabled: isSaving,
                            className: 'text-indigo-600 hover:bg-indigo-50',
                            icon: (
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                </svg>
                            ),
                        },
                        {
                            id: 'back',
                            label: '戻る',
                            title: '作品一覧へ戻る',
                            disabled: isSaving,
                            onClick: BackToWorksPage,
                            icon: (
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                </svg>
                            ),
                        },
                    ]}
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

export default function CreateWorkPage() {
    return (
        <Suspense fallback={<LoadingScreen message="読み込み中..." />}>
            <CreateWorkForm />
        </Suspense>
    );
}