// キャラ編集ページ

'use client';

import { useState, useEffect, useRef, Suspense } from "react";
import { createPortal } from "react-dom"; // 追加
import { useRouter } from "next/navigation";
import { useCharaEdit } from "@/app/characters/hooks/useCharaEdit";
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges";
import { useShortcutSave } from "@/hooks/useShortcutSave";

import LoadingScreen from "@/app/components/LoadingScreen";

import * as styleDesign from "@/app/characters/components/styleDesign"
import WorkTagPicker from "@/app/characters/components/workTagPicker";
import ImageUploader from "@/app/characters/components/imageGallery";
import FullbodyUploader from "@/app/characters/components/fullbodyUploader";
import ColorPicker from "@/app/characters/components/colorPicker";
import { getContrastTextColor } from "@/app/characters/components/colorPicker";
import RelationshipAddModal from "@/app/characters/components/relationshipAddModal";
import RelationshipList from "@/app/characters/components/RelationshipList";
import { RelationshipSet } from "@/app/types/characters";
import RealNameEditor from '@/app/characters/components/realNameEditor';
import ConfirmModal from "@/app/characters/components/ConfirmModal";
import { currentBgThemeColor } from "@/app/types/colorMap"; // カラーマップ関数をインポート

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

    // 削除確認モーダルの状態（どのカスタムフィールドのindexを削除するか）
    const [deleteTargetIndex, setDeleteTargetIndex] = useState<number | null>(null);

    // 関係性編集用
    const [relEditingData, setRelEditingData] = useState<{ rel: RelationshipSet | null; index: number | null }>({
        rel: null,
        index: null,
    });
    const [isModalOpen, setIsModalOpen] = useState(false);

    // SSR対策用（Portal用）
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
    }, []);

    // ==============================
    // 保存前にページ移動したときに保存か破棄か確認する用
    // ==============================
    // 変更検知用のステートを用意
    const [isDirty, setIsDirty] = useState(false);
    const isInitialMount = useRef(true); // ロード直後の誤検知を防ぐためのガード用フラグ

    // ローディング状態が変わったときの処理
    useEffect(() => {
        if (isLoading) {
            isInitialMount.current = true;
            setIsDirty(false);
        } else {
            // ロードが完了した瞬間にフラグを解除し、次から変更を検知できるようにする
            isInitialMount.current = false;
        }
    }, [isLoading]);

    // フォームの値が変わったら isDirty を true にする
    useEffect(() => {
        if (isInitialMount.current || isLoading) return; // ロード中や初期マウント時は無視
        setIsDirty(true);
    }, [formData, likes, dislikes, skills, image_urls, customFields, relationships, selectedWorkIds, theme_color]);

    // カスタムフックを呼び出す（戻り先をここで固定指定）
    const {
        showLeaveConfirmModal,
        guardNavigate,
        handleConfirmSave,
        handleConfirmDiscard,
        handleCancelLeave,
    } = useUnsavedChanges({
        isDirty,
        destinationUrl: `/characters/${charaId}`, // 常にここに戻る
        onSave: async () => {
            // 保存処理
            const syntheticEvent = { preventDefault: () => { } } as React.FormEvent<HTMLFormElement>;
            await handleSubmit(syntheticEvent);
            setIsDirty(false); // 保存成功したら変更フラグをオフにする
        },
    });

    // ==============================
    // キャラ表示画面に戻る
    // ==============================
    const BackToCharasPage = () => {
        guardNavigate(); // 引数なしで呼ぶだけで、未保存ならモーダル、変更なしならそのまま遷移！
    };

    // 1. 保存処理を行ってからページ遷移するカスタム送信関数
    const handleFormSubmitWithRedirect = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault(); // ページのデフォルトの再読み込みを防ぐ
        try {
            // handleSubmit が Promise（非同期）を返す場合、await で完了を待つ
            await handleSubmit(e as unknown as React.FormEvent<HTMLFormElement>);
            setIsDirty(false); // 保存成功したらフラグをオフに
            // 保存が成功した後にページ遷移（例: キャラ詳細画面に戻る）
            router.push(`/characters/${charaId}`);
        } catch (error) {
            console.error("保存に失敗しました:", error);
            // エラー時の処理（必要であればアラートなど）
            alert("保存失敗");
        }
    };

    // ==============================
    // Ctrl + S での保存ショートカットを有効化
    useShortcutSave({
        onSave: () => {
            // ボタンを探す代わりに、IDからフォームを直接特定して送信をリクエストする！
            const form = document.getElementById('chara-form') as HTMLFormElement;
            if (form) {
                form.requestSubmit(); // これにより、ボタンを押した時と全く同じように保存＆遷移が走ります
            }
        },
    });

    // ==============================
    // テキストエリア自動リサイズ処理
    // ==============================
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
    // テキストエリア生成用のヘルパー関数
    // ==============================
    const renderTextArea = ({
        label,
        name,
        value,
        onChange,
        placeholder,
        isLong = false,
        customClassName = ""
    }: {
        label?: string;
        name?: keyof typeof formData;
        value?: string;
        onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
        placeholder: string;
        isLong?: boolean;
        customClassName?: string;
    }) => {
        const val = name ? (formData[name] as string) : (value ?? "");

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

        // 共通のtextarea要素
        const textareaElement = (
            <textarea
                name={name}
                value={val}
                onChange={handleTextareaChange}
                rows={1}
                className={`${defaultStyle} ${customClassName}`.trim()}
                placeholder={placeholder}
                ref={autoResizeRef}
            />
        );

        // label がある場合は行用のスタイル（profileRowStyle）で包んで返す
        if (label) {
            return (
                <div className={styleDesign.profileRowStyle}>
                    <span className={styleDesign.profileLabelStyle}>{label}</span>
                    {textareaElement}
                </div>
            );
        }

        // label がない場合はそのまま返す
        return textareaElement;
    };

    // データ変更時 ＋ 画面サイズ変更時（レスポンシブ切り替え時）に高さを再計算する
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
    }, [formData, customFields, relationships]);

    // ==============================
    // 共通パーツの定義（名前・ふりがな、作品タグ、メイン画像、紹介文）
    // ==============================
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

    const workTagPart = (
        <div className="ml-2">
            <WorkTagPicker
                allWorks={allWorks}
                selectedWorkIds={selectedWorkIds}
                handleWorkChange={handleWorkChange}
                themeColor={currentBgThemeColor(formData.theme_category)}
            />
        </div>
    );

    const imagePart = (
        <div className="flex flex-col items-center justify-center w-full">
            <div className="relative w-96 h-[480px] max-w-full">
                <FullbodyUploader
                    imageUrl={formData.image_url_fullbody}
                    onImageChange={(url) => {
                        handleChange({
                            target: { name: 'image_url_fullbody', value: url }
                        } as unknown as React.ChangeEvent<HTMLInputElement>);
                    }}
                    className="w-full h-full overflow-hidden"
                />
            </div>
        </div>
    );

    const introPart = (
        <div className="ml-2">
            {styleDesign.headingStyle('紹介文', undefined, {
                backgroundColor: currentBgThemeColor(formData.theme_category)
            })}
            <div className="mt-2 ml-4">
                {renderTextArea({ name: 'introduction', placeholder: '紹介文を入力', isLong: true })}
            </div>
        </div>
    );

    // ===============================
    if (isLoading) {
        return <LoadingScreen message="キャラクターデータを読み込み中..." />;
    }

    return (
        <main
            style={{
                backgroundColor: currentBgThemeColor(formData.theme_category),
                '--theme-color': currentBgThemeColor(formData.theme_category),
            } as React.CSSProperties}
            className="min-h-screen py-8 px-4 md:px-8 transition-colors duration-300 relative"
        >
            {/* 全体を包む1つのカードブロック。idを付与して外のボタンから紐付けできるようにする */}
            <form id="chara-form" onSubmit={handleFormSubmitWithRedirect}>
                <div className="max-w-5xl mx-auto bg-white backdrop-blur-md rounded-3xl p-6 md:p-12 pb-24">

                    {/* ============================== */}
                    {/* 第一セット：スマホ用レイアウト */}
                    {/* ============================== */}
                    <div className="flex flex-col gap-6 md:hidden mb-8">
                        {namePart}
                        {workTagPart}
                        {imagePart}
                        {introPart}
                    </div>

                    {/* ============================== */}
                    {/* 第一セット：PC用レイアウト */}
                    {/* ============================== */}
                    <div className="hidden md:grid grid-cols-2 gap-8 items-center mb-8">
                        <div className="flex flex-col justify-center gap-6 min-w-0">
                            {namePart}
                            {workTagPart}
                            {introPart}
                        </div>
                        <div>
                            {imagePart}
                        </div>
                    </div>

                    {/* ============================== */}
                    {/* 第二セット：プロフィール */}
                    {/* ============================== */}
                    <div className="mt-8">
                        {styleDesign.headingStyle('プロフィール', undefined, {
                            backgroundColor: currentBgThemeColor(formData.theme_category)
                        })}
                        <div className="w-full grid grid-cols-1 md:grid-cols-2 md:gap-x-5 mt-4">

                            {/* --- 左列：基本情報 --- */}
                            <div className="flex flex-col gap-6">
                                <div className={styleDesign.profileBlockStyle}>
                                    <RealNameEditor
                                        initialRealName={formData.name}
                                        initialRealNameKana={formData.kana}
                                        onRealNameChange={(Name) => {
                                            handleChange({
                                                target: { name: 'name', value: Name }
                                            } as unknown as React.ChangeEvent<HTMLInputElement>);
                                        }}
                                        onRealNameKanaChange={(Kana) => {
                                            handleChange({
                                                target: { name: 'kana', value: Kana }
                                            } as unknown as React.ChangeEvent<HTMLInputElement>);
                                        }}
                                        autoResizeRef={autoResizeRef}
                                        label="表示名"
                                    />

                                    <RealNameEditor
                                        initialRealName={formData.real_name}
                                        initialRealNameKana={formData.real_name_kana}
                                        onRealNameChange={(realName) => {
                                            handleChange({
                                                target: { name: 'real_name', value: realName }
                                            } as unknown as React.ChangeEvent<HTMLInputElement>);
                                        }}
                                        onRealNameKanaChange={(realNameKana) => {
                                            handleChange({
                                                target: { name: 'real_name_kana', value: realNameKana }
                                            } as unknown as React.ChangeEvent<HTMLInputElement>);
                                        }}
                                        autoResizeRef={autoResizeRef}
                                    />

                                    <div className={styleDesign.profileRowStyle}>
                                        <span className={styleDesign.profileLabelStyle}>性別</span>
                                        <select
                                            name="gender"
                                            value={formData.gender}
                                            onChange={(e) => handleChange(e as unknown as React.ChangeEvent<HTMLInputElement>)}
                                            className={styleDesign.profileInputStyle}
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

                                    {renderTextArea({ label: '年齢', name: 'age', placeholder: '年齢を入力' })}
                                    {renderTextArea({ label: '実年齢', name: 'real_age', placeholder: formData.age })}
                                    {renderTextArea({ label: '誕生日', name: 'birthday', placeholder: '誕生日を入力（mmdd）' })}
                                    {renderTextArea({ label: '身長', name: 'height', placeholder: '身長を入力（単位不要）' })}

                                    {/* カスタム項目 */}
                                    {customFields.map((item, index) => (
                                        <div key={index} className={styleDesign.profileRowStyle}>
                                            {renderTextArea({
                                                value: item.term,
                                                onChange: (e) => handleCustomFieldChange(index, 'term', e.target.value),
                                                placeholder: '項目名',
                                                customClassName: `${styleDesign.profileLabelStyle} resize-none overflow-hidden focus:outline-none leading-tight`
                                            })}

                                            <div className="flex-1 flex items-center gap-2 min-w-0">
                                                <div className="flex-1 min-w-0">
                                                    {renderTextArea({
                                                        value: item.description,
                                                        onChange: (e) => handleCustomFieldChange(index, 'description', e.target.value),
                                                        placeholder: `${item.term || '項目'}を入力`,
                                                        isLong: false
                                                    })}
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteTargetIndex(index)}
                                                    className="text-red-400 hover:text-red-700 font-bold px-2 py-1 transition-colors shrink-0"
                                                    title="削除"
                                                >
                                                    ×
                                                </button>
                                            </div>
                                        </div>
                                    ))}

                                    <button
                                        type="button"
                                        onClick={handleAddCustomField}
                                        className="w-full mt-3 py-2 px-4 rounded-lg text-xs font-bold shadow-sm transition-all hover:opacity-90 flex items-center justify-center gap-1"
                                        style={{
                                            backgroundColor: currentBgThemeColor(formData.theme_category),
                                            color: getContrastTextColor(currentBgThemeColor(formData.theme_category))
                                        }}
                                    >
                                        + 項目を追加
                                    </button>
                                </div>
                            </div>

                            {/* --- 右列：口調 ＆ 好き嫌い ＆ カラー --- */}
                            <div className="flex flex-col gap-6 md:border-l md:border-slate-200/80 md:pl-8 mt-6 md:mt-0">
                                <div className={styleDesign.profileBlockStyle}>
                                    {renderTextArea({ label: '一人称', name: 'first_person', placeholder: '一人称を入力' })}
                                    {renderTextArea({ label: '二人称', name: 'second_person', placeholder: '二人称を入力' })}
                                    {renderTextArea({ label: '好きなもの', value: likes, onChange: (e) => handleInputResize(e, 'likes'), placeholder: '好きなものを入力（"、"区切り）' })}
                                    {renderTextArea({ label: '嫌いなもの', value: dislikes, onChange: (e) => handleInputResize(e, 'dislikes'), placeholder: '嫌いなものを入力（"、"区切り）' })}
                                    {renderTextArea({ label: '特技', value: skills, onChange: (e) => handleInputResize(e, 'skills'), placeholder: '特技を入力（"、"区切り）' })}

                                    <div className={styleDesign.profileRowStyle}>
                                        <span className={styleDesign.profileLabelStyle}>色</span>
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

                        </div>
                    </div>

                    {/* ============================== */}
                    {/* 下部エリア（詳細・人間関係・サブ画像） */}
                    {/* ============================== */}

                    {/* 詳細 */}
                    <div className="mt-8">
                        {styleDesign.headingStyle('詳細', undefined, {
                            backgroundColor: currentBgThemeColor(formData.theme_category)
                        })}
                        <div className="mt-4 ml-6">
                            {renderTextArea({ name: 'details', placeholder: '詳細を入力', isLong: true })}
                        </div>
                    </div>

                    {/* 人間関係 */}
                    <div className="mt-8">
                        <div className="flex items-center gap-10 mb-2">
                            {styleDesign.headingStyle('関係性', undefined, {
                                backgroundColor: currentBgThemeColor(formData.theme_category)
                            })}
                            <button
                                type="button"
                                className="px-4 py-2 rounded-lg text-sm font-medium transition-colors hover:opacity-90 shadow-sm"
                                style={{
                                    backgroundColor: currentBgThemeColor(formData.theme_category),
                                    color: getContrastTextColor(formData.theme_category),
                                }}
                                onClick={() => {
                                    setRelEditingData({ rel: null, index: null });
                                    setIsModalOpen(true);
                                }}
                            >
                                + 追加
                            </button>
                        </div>
                        <div className="mt-4 w-full max-w-4xl mx-auto">
                            <RelationshipList
                                relationships={relationships}
                                charactersList={allCharasIdNameImg}
                                onDelete={(index) => {
                                    setRelationships(prev => prev.filter((_, i) => i !== index));
                                }}
                                onEdit={(rel, index) => {
                                    setRelEditingData({ rel, index });
                                    setIsModalOpen(true);
                                }}
                                themeColor={currentBgThemeColor(formData.theme_category)}
                            />

                            {isModalOpen && (
                                <RelationshipAddModal
                                    charactersList={allCharasIdNameImg}
                                    initialData={relEditingData.rel}
                                    themeColor={currentBgThemeColor(formData.theme_category)}
                                    onClose={() => {
                                        setIsModalOpen(false);
                                        setRelEditingData({ rel: null, index: null });
                                    }}
                                    onSave={(newRelation) => {
                                        if (relEditingData?.index !== null && relEditingData?.index !== undefined) {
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

                    {/* サブ画像 */}
                    <div className="mt-8">
                        {styleDesign.headingStyle('画像', undefined, {
                            backgroundColor: currentBgThemeColor(formData.theme_category)
                        })}
                        <div className="mt-4 ml-6">
                            <ImageUploader
                                initialUrls={image_urls}
                                onImagesChange={(newUrls) => setImage_urls(newUrls)}
                                itemClassName="w-32 h-32"
                            />
                        </div>
                    </div>

                    {/* 共通の削除確認モーダル */}
                    <ConfirmModal
                        isOpen={deleteTargetIndex !== null}
                        title="項目の削除"
                        message="この項目を削除しますか？"
                        onConfirm={() => {
                            if (deleteTargetIndex !== null) {
                                handleRemoveCustomField(deleteTargetIndex);
                            }
                            setDeleteTargetIndex(null);
                        }}
                        onCancel={() => setDeleteTargetIndex(null)}
                    />
                </div>
            </form>

            {/* ============================== */}
            {/* 右下に常時追従するフローティングメニュー（createPortalでdocument.body直下に描画） */}
            {/* ============================== */}
            {mounted && createPortal(
                <div className="fixed bottom-6 right-6 z-[9999] flex items-center gap-1.5 bg-white/90 backdrop-blur-md px-3 py-2 rounded-full shadow-xl border border-slate-200 transition-all hover:shadow-2xl">
                    <button
                        type="submit"
                        form="chara-form"
                        className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors cursor-pointer"
                        title="保存する"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                        <span className="hidden sm:inline">保存</span>
                    </button>

                    <div className="w-[1px] h-4 bg-slate-200" />

                    <button
                        type="button"
                        onClick={BackToCharasPage}
                        className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
                        title="キャラ表示へ戻る"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                        <span className="hidden sm:inline">戻る</span>
                    </button>
                </div>,
                document.body
            )}

            {/* ============================== */}
            {/* 未保存時の離脱確認モーダル */}
            {/* ============================== */}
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
                                className="px-5 py-2 text-xs font-medium rounded-lg transition-colors shadow-sm hover:opacity-90"
                                style={{
                                    backgroundColor: currentBgThemeColor(formData.theme_category),
                                    color: getContrastTextColor(currentBgThemeColor(formData.theme_category)),
                                }}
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
};

export default function CreageWorkPage() {
    return (
        <Suspense fallback={<div>読み込み中...</div>}>
            <CreateCharaForm />
        </Suspense>
    );
}