'use client';

import { useState, useEffect, useRef, Suspense } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useWorkEdit } from "../../hooks/useWorkEdit";
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges";
import { useShortcutSave } from "@/hooks/useShortcutSave";
import LogoUploader from "../../components/LogoUploader";
import ImageGallery from "@/app/characters/components/imageGallery";
import WorkCharacterSection from "../../components/WorkCharacterSection";

import LoadingScreen from "@/app/components/LoadingScreen";
import * as styleDesign from "@/app/characters/components/styleDesign";

// 保存確認モーダルの「保存して戻る」ボタンのスタイル（後からここだけ変更可能）
const SAVE_AND_LEAVE_BUTTON_STYLE = "bg-slate-800 text-white";

// 作品追加・編集ページ
function CreateWorkForm() {
    const router = useRouter(); // ページ遷移用

    // 司令塔フックから必要なものだけをスッキリ受け取る
    const {
        formData,
        default_custom_keys,
        glossaryList,
        image_urls,
        setImage_urls,
        charasInWork,
        allCharasIdName,
        isLoading,
        newCharaName,
        setNewCharaName,
        handleChange,
        handleChangeCustomKeys,
        handleAddGlossaryRow,
        handleGlossaryChange,
        handleSubmit,
        handleCharacterSubmit,
        handleSelectExistingCharacter,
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

    useEffect(() => {
        if (isInitialMount.current || isLoading) return;
        setIsDirty(true);
    }, [formData, default_custom_keys, glossaryList, charasInWork]);

    const {
        showLeaveConfirmModal,
        guardNavigate,
        handleConfirmSave,
        handleConfirmDiscard,
        handleCancelLeave,
    } = useUnsavedChanges({
        isDirty,
        destinationUrl: `/works`,
        onSave: async () => {
            const syntheticEvent = { preventDefault: () => { } } as React.FormEvent<HTMLFormElement>;
            await handleSubmit(syntheticEvent);
            setIsDirty(false);
        },
    });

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

    // 1. 保存処理を行ってからページ遷移するカスタム送信関数
    const handleFormSubmitWithRedirect = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        try {
            await handleSubmit(e);
            setIsDirty(false);
            router.push(`/works`);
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
    const handleInputResize = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        handleChange(e as unknown as React.ChangeEvent<HTMLInputElement>);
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
    // テキストエリア生成用のヘルパー関数
    // ==============================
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
        name?: keyof typeof formData;
        value?: string;
        onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
        placeholder: string;
        isLong?: boolean;
        customClassName?: string;
    }) => {
        const val = name ? String(formData[name] ?? "") : (value ?? "");

        const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
            if (name) {
                handleInputResize(e);
            } else if (onChange) {
                onChange(e);
            }
            e.target.style.height = 'auto';
            e.target.style.height = `${e.target.scrollHeight}px`;
        };

        const defaultStyle = customClassName
            ? ""
            : (isLong ? styleDesign.profileInputStyle_long : styleDesign.profileInputStyle);

        const textareaElement = (
            <textarea
                name={name as string | undefined}
                value={val}
                onChange={handleTextareaChange}
                rows={1}
                className={`${defaultStyle} ${customClassName}`.trim()}
                placeholder={placeholder}
                ref={autoResizeRef}
            />
        );

        if (label) {
            return (
                <div className={styleDesign.profileRowStyle}>
                    <span className={styleDesign.profileLabelStyle}>{label}</span>
                    {textareaElement}
                </div>
            );
        }

        return textareaElement;
    };

    // データ変更時 ＋ 画面サイズ変更時に高さを再計算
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
    }, [formData, glossaryList, charasInWork]);

    // ==============================
    // ヘッダーパーツ（タイトル・ふりがな・概要）
    // ==============================
    const titlePart = (
        <div className="flex items-stretch gap-3 ml-2">
            {styleDesign.squareDecoration('w-3.5')}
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
    );

    const overviewPart = (
        <div className="ml-2">
            {styleDesign.headingStyle('概要')}
            <div className="mt-2 ml-4">
                {renderTextArea({ name: 'overview', placeholder: '概要を入力', isLong: true })}
            </div>
        </div>
    );

    const logoPart = (
        <div className="flex flex-col items-center justify-center w-full">
            <div className="relative w-96 h-[240px] max-w-full">
                <LogoUploader
                    imageUrl={formData.logo}
                    onImageChange={(url) => {
                        handleChange({
                            target: { name: 'logo', value: url ?? '' }
                        } as unknown as React.ChangeEvent<HTMLInputElement>);
                    }}
                    className="w-full h-full overflow-hidden"
                />
            </div>
        </div>
    );

    if (isLoading) {
        return <LoadingScreen message="作品データを読み込み中..." />;
    }

    return (
        <main className="min-h-screen bg-slate-50 py-8 px-4 md:px-8 transition-colors duration-300 relative">
            <form id="work-form" onSubmit={handleFormSubmitWithRedirect}>
                <div className="max-w-5xl mx-auto bg-white backdrop-blur-md rounded-3xl p-6 md:p-12 pb-24">

                    {/* ============================== */}
                    {/* 第一セット：タイトル・概要 */}
                    {/* ============================== */}
                    <div className="flex flex-col gap-6 mb-8">
                        {titlePart}
                        {overviewPart}
                        {logoPart}
                    </div>

                    {/* ============================== */}
                    {/* 第二セット：作品情報 */}
                    {/* ============================== */}
                    <div className="mt-8">
                        {styleDesign.headingStyle('作品情報')}
                        <div className="w-full grid grid-cols-1 md:grid-cols-2 md:gap-x-5 mt-4">

                            <div className={styleDesign.profileBlockStyle}>
                                {renderTextArea({ label: 'タイトル', name: 'title', placeholder: 'タイトルを入力' })}
                                {renderTextArea({ label: 'ふりがな', name: 'kana', placeholder: 'ふりがなを入力' })}
                                {renderTextArea({ label: '発足日', name: 'release_date', placeholder: '発足日を入力（yyyy-mm-dd）' })}
                                {renderTextArea({ label: 'カスタム項目', value: default_custom_keys, onChange: handleChangeCustomKeys, placeholder: 'カスタム項目を入力（"、"区切り）' })}
                            </div>
                        </div>
                    </div>

                    <div className="mt-8">
                        {styleDesign.headingStyle('あらすじ')}
                        <div className="mt-4 ml-6">
                            {renderTextArea({ name: 'synopsis', placeholder: 'あらすじを入力', isLong: true })}
                        </div>
                    </div>

                    {/* ============================== */}
                    {/* 第三セット：詳細 */}
                    {/* ============================== */}
                    <div className="mt-8">
                        {styleDesign.headingStyle('詳細')}
                        <div className="mt-4 ml-6">
                            {renderTextArea({ name: 'details', placeholder: '詳細を入力', isLong: true })}
                        </div>
                    </div>

                    {/* ============================== */}
                    {/* 第四セット：Glossary（用語集） */}
                    {/* ============================== */}
                    <div className="mt-8">
                        <div className="flex items-center gap-6 mb-2">
                            {styleDesign.headingStyle('Glossary（用語）')}
                            <button
                                type="button"
                                onClick={handleAddGlossaryRow}
                                className="px-4 py-2 rounded-lg text-sm font-medium bg-slate-800 text-white transition-colors hover:opacity-90 shadow-sm cursor-pointer"
                            >
                                + 用語を追加
                            </button>
                        </div>

                        <div className="mt-4 flex flex-col gap-4 max-w-4xl">
                            {glossaryList.map((item, index) => (
                                <div key={index} className={`${styleDesign.profileRowStyle} items-start`}>
                                    <div className="w-40 shrink-0">
                                        {renderTextArea({
                                            value: item.term,
                                            onChange: (e) => handleGlossaryChange(index, 'term', e.target.value),
                                            placeholder: '用語名',
                                            customClassName: `${styleDesign.profileLabelStyle} resize-none overflow-hidden focus:outline-none leading-tight`,
                                        })}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        {renderTextArea({
                                            value: item.description,
                                            onChange: (e) => handleGlossaryChange(index, 'description', e.target.value),
                                            placeholder: `${item.term || '用語'}の説明を入力`,
                                            isLong: false,
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* ============================== */}
                    {/* 第五セット：登場キャラクター */}
                    {/* ============================== */}
                    <div className="mt-8">
                        {styleDesign.headingStyle('登場キャラクター')}

                        <div className="mt-4 ml-4 max-w-2xl">
                            {/*
                            <div className="flex flex-wrap items-center gap-2 mb-4">
                                <input
                                    type="text"
                                    placeholder="新しいキャラクター名"
                                    value={newCharaName}
                                    onChange={(e) => setNewCharaName(e.target.value)}
                                    className={styleDesign.profileInputStyle}
                                />
                                <button
                                    type="button"
                                    onClick={() => {
                                        const syntheticEvent = { preventDefault: () => { } } as React.FormEvent<HTMLFormElement>;
                                        handleCharacterSubmit(syntheticEvent);
                                    }}
                                    className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-800 text-white shadow-sm transition-all hover:opacity-90 cursor-pointer"
                                >
                                    + キャラを追加
                                </button>
                            </div>
                            {charasInWork.length === 0 ? (
                                <p className={`${styleDesign.profilePStyle} text-sm text-gray-500`}>
                                    登録されているキャラクターはいません
                                </p>
                            ) : (
                                <ul className="flex flex-col gap-2">
                                    {charasInWork.map((char) => (
                                        <li key={char.id}>
                                            <button
                                                type="button"
                                                onClick={() => GoToCharaEditPage(char.id)}
                                                className="text-left text-blue-600 font-medium underline hover:opacity-75 transition-opacity cursor-pointer"
                                            >
                                                {char.name}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            */}
                            <WorkCharacterSection
                                newCharaName={newCharaName}
                                setNewCharaName={setNewCharaName}
                                handleCharacterSubmit={handleCharacterSubmit}
                                handleSelectExistingCharacter={handleSelectExistingCharacter}
                                allCharasIdName={allCharasIdName}
                                charasInWork={charasInWork}
                                goToCharaEditPage={GoToCharaEditPage}
                            />
                        </div>
                    </div>

                    {/* 画像 */}
                    <div className="mt-8">
                        {styleDesign.headingStyle('画像')}
                        <div className="mt-4 ml-6">
                            <ImageGallery
                                initialUrls={image_urls}
                                onImagesChange={(newUrls) => setImage_urls(newUrls)}
                                itemClassName="w-32 h-32"
                            />
                        </div>
                    </div>

                    {/* ============================== */}
                    {/* アクションボタン（保存・戻る） */}
                    {/* ============================== */}
                    <div className="mt-12 pt-6 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
                        <button
                            type="button"
                            onClick={BackToWorksPage}
                            className="px-5 py-2.5 rounded-xl text-sm font-medium border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                            作品一覧へ戻る
                        </button>

                        <button
                            type="submit"
                            className="px-6 py-2.5 rounded-xl text-sm font-bold bg-slate-800 text-white shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
                        >
                            保存する
                        </button>
                    </div>

                </div>
            </form>

            {showLeaveConfirmModal && mounted && createPortal(
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[10000] p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl border border-slate-200 flex flex-col gap-4 relative">

                        {/* 右上の×ボタン（キャンセル） */}
                        <button
                            type="button"
                            onClick={handleCancelLeave}
                            className="absolute top-4 right-4 text-slate-400 hover:text-red-500 w-8 h-8 rounded-full flex items-center justify-center transition-colors"
                        >
                            ✕
                        </button>

                        <div className="flex flex-col gap-1 pr-8">
                            <h3 className="text-base font-bold text-slate-800">
                                変更が保存されていません
                            </h3>
                            <p className="text-xs text-slate-500 leading-relaxed">
                                変更内容を保存しますか？ 保存せずに戻ると、行った変更が失われます。
                            </p>
                        </div>

                        {/* ボタン群 */}
                        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                            <button
                                type="button"
                                onClick={handleConfirmDiscard}
                                className="px-4 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
                            >
                                破棄して戻る
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmSave}
                                className={`px-5 py-2 text-xs font-medium rounded-lg transition-colors shadow-sm hover:opacity-90 ${SAVE_AND_LEAVE_BUTTON_STYLE}`}
                            >
                                保存して戻る
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </main>
    );
}

export default function CreageWorkPage() {
    return (
        <Suspense fallback={<LoadingScreen message="読み込み中..." />}>
            <CreateWorkForm />
        </Suspense>
    );
}