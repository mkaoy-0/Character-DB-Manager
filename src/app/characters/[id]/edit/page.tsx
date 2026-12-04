// キャラ編集ページ

'use client';

import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useCharaEdit } from "@/app/characters/hooks/useCharaEdit";
import { useUnsavedChanges } from "@/app/hooks/useUnsavedChanges";
import { useShortcutSave } from "@/app/hooks/useShortcutSave";

import LoadingScreen from "@/app/components/LoadingScreen";

import {
    squareDecoration,
    profilePStyle,
    headingStyle,
    profileBlockStyle,
    profileRowStyle,
    profileLabelStyle,
    profileInputStyle,
    profileInputStyle_long
} from "@/app/components/StyleDesign"
import WorkTagPicker from "@/app/characters/components/WorkTagPicker";
import ImageUploader from "@/app/components/ImageGallery";
import FullbodyUploader from "@/app/characters/components/FullbodyUploader";
import ColorPicker from "@/app/characters/components/ColorPicker";
import { getContrastTextColor } from "@/app/characters/components/ColorPicker";
import RelationshipAddModal from "@/app/characters/components/RelationshipAddModal";
import RelationshipList from "@/app/characters/components/RelationshipList";
import { RelationshipSet } from "@/app/types/dataTypes";
import RealNameEditor from '@/app/characters/components/RealNameEditor';
import ConfirmModal from "@/app/components/ConfirmModal";
import { currentBgThemeColor } from "@/app/types/colorMap"; // カラーマップ関数をインポート
import FloatingActionBar from "@/app/components/FloatingActionBar";
import LeaveConfirmModal from "@/app/components/LeaveConfirmModal";
import { renderDisplaySwitch } from "@/app/components/RenderDisplaySwitch";
import { useDeleteEntity } from "@/app/hooks/useDeleteEntity";
import AdminGuard from "@/components/AdminGuard";

// キャラ編集ページ
function CreateCharaForm() {
    const router = useRouter(); // ページ遷移用

    // 司令塔フックから必要なデータと関数をスッキリ受け取る
    const {
        charaId,
        fieldValues,
        image_urls,
        customFields,
        relationships,
        allWorks,
        allCharasIdNameImg,
        selectedWorkIds,
        isLoading,
        handleChange,
        handleFieldValueChange,
        setImage_urls,
        handleAddCustomField,
        handleCustomFieldChange,
        handleRemoveCustomField,
        setRelationships,
        handleWorkChange,
        handleToggleChange,
        handleSubmit,
        GENDER_OPTIONS,
        genderCategory,
        genderDetail,
        handleGenderSelect,
        handleGenderDetailChange,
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

    const isDeletingOrLeavingRef = useRef(false);

    // フォームの値が変わったら isDirty を true にする
    useEffect(() => {
        if (isInitialMount.current || isLoading || isDeletingOrLeavingRef.current) return; // ロード中や初期マウント時は無視
        setIsDirty(true);
    }, [fieldValues, fieldValues.likes, fieldValues.dislikes, fieldValues.skills, image_urls, customFields, relationships, selectedWorkIds, fieldValues.theme_color]);

    // カスタムフックを呼び出す（戻り先をここで固定指定）
    const {
        showLeaveConfirmModal,
        guardNavigate,
        handleConfirmSave,
        handleConfirmDiscard,
        handleCancelLeave,
        bypassUnsavedGuard,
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
    // 削除処理
    const { deleteEntity, isDeleting } = useDeleteEntity();
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    const handleConfirmDeleteChara = async () => {
        if (!charaId || isDeleting) return;

        try {
            isDeletingOrLeavingRef.current = true;
            await deleteEntity({
                type: 'character',
                id: charaId,
                image_url_fullbody: fieldValues.image_url_fullbody, // ※手元のキャラデータの変数名に合わせてね
                image_urls: image_urls,
            });

            bypassUnsavedGuard();
            setIsDirty(false);
            setIsDeleteModalOpen(false);
            router.push(`/characters`);
        } catch (error) {
            isDeletingOrLeavingRef.current = false;
            console.error('キャラ削除エラー:', error);
        }
    };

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
    const autoResizeRef = (el: HTMLTextAreaElement | null) => {
        if (el) {
            el.style.height = 'auto';
            el.style.height = `${el.scrollHeight}px`;
        }
    };

    const syncHeight = (el: HTMLTextAreaElement | null, allowShrink: boolean) => {
        if (!el) return;

        if (allowShrink) {
            el.style.height = 'auto';
            el.style.height = `${el.scrollHeight}px`;
            return;
        }

        // 編集中は「今より高くなるとき」だけ広げる（縮ませない）
        const currentHeight = el.getBoundingClientRect().height;
        if (el.scrollHeight > currentHeight) {
            el.style.height = `${el.scrollHeight}px`;
        }
    };

    const handleInputResize = (
        e: React.ChangeEvent<HTMLTextAreaElement>,
        type?: 'likes' | 'dislikes' | 'skills'
    ) => {
        if (!type) {
            handleChange(e);
        } else {
            handleFieldValueChange(type, e.target.value);
        }
        syncHeight(e.target, false);
    };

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
        name?: keyof typeof fieldValues;
        value?: string;
        onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
        placeholder: string;
        isLong?: boolean;
        customClassName?: string;
    }) => {
        const val = name ? (fieldValues[name] as string) : (value ?? "");

        const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
            if (name) {
                handleInputResize(e);
            } else if (onChange) {
                onChange(e);
            }
            syncHeight(e.target, false);
        };

        const handleTextareaBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
            // 入力が終わってフォーカスが外れたときに、必要な高さへスッキリ合わせる
            syncHeight(e.target, true);
        };

        const defaultStyle = customClassName
            ? ""
            : (isLong ? profileInputStyle_long : profileInputStyle);

        const textareaElement = (
            <textarea
                name={name}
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

    // 初期表示・項目数変更・画面サイズ変更時に高さを再計算する（文字入力のたびには縮めない）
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
    }, [isLoading, customFields.length, relationships.length]);

    // ==============================
    // 共通パーツの定義（名前・ふりがな、作品タグ、メイン画像、紹介文）
    // ==============================
    const themeBgColor = currentBgThemeColor(fieldValues.theme_category);
    const themeTextColor = getContrastTextColor(themeBgColor);

    const namePart = (
        <div className="flex items-stretch gap-3 ml-2">
            {squareDecoration('w-3.5', {
                backgroundColor: themeBgColor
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
            {renderDisplaySwitch({
                name: "show_character",
                checked: fieldValues.show_character,
                onChange: handleToggleChange,
                activeBgColor: themeBgColor,
                activeTextColor: themeTextColor,
            })}
        </div>
    );

    const workTagPart = (
        <div className="ml-2">
            <WorkTagPicker
                allWorks={allWorks}
                selectedWorkIds={selectedWorkIds}
                handleWorkChange={handleWorkChange}
                themeColor={themeBgColor}
            />
        </div>
    );

    const imagePart = (
        <div className="flex flex-col items-center justify-center w-full">
            <div className="relative w-96 h-[480px] max-w-full">
                <FullbodyUploader
                    imageUrl={fieldValues.image_url_fullbody}
                    onImageChange={(url) => {
                        handleChange({
                            target: { name: 'image_url_fullbody', value: url }
                        } as unknown as React.ChangeEvent<HTMLInputElement>);
                    }}
                    className="w-full h-full overflow-hidden"
                    cropStyle={{
                        accentColor: themeBgColor,
                        textColor: getContrastTextColor(themeBgColor)
                    }}
                />
            </div>
        </div>
    );

    const introPart = (
        <div className="ml-2">
            <div className="flex flex-wrap items-center gap-2">
                {headingStyle('紹介文', undefined, {
                    backgroundColor: themeBgColor
                })}
                {renderDisplaySwitch({
                    name: "show_introductions",
                    checked: fieldValues.show_introductions,
                    onChange: handleToggleChange,
                    activeBgColor: themeBgColor,
                    activeTextColor: themeTextColor,
                })}
            </div>
            <div className="mt-2 ml-2">
                {renderTextArea({ name: 'introduction', placeholder: '紹介文を入力', isLong: true })}
            </div>
        </div>
    );

    const sampleVoicePart = (
        <div className="ml-2">
            <div className="ml-2">
                <span
                    style={{
                        backgroundColor: themeBgColor,
                        color: themeTextColor,
                    }}
                    className="mr-3 inline-flex items-center rounded-sm px-3 py-1.5 text-xs font-medium tracking-wide"
                >
                    サンプルボイス
                </span>
                {renderDisplaySwitch({
                    name: "show_sample_voices",
                    checked: fieldValues.show_sample_voices,
                    onChange: handleToggleChange,
                    activeBgColor: themeBgColor,
                    activeTextColor: themeTextColor,
                })}
            </div>
            <div className="mt-2 ml-2 [&_textarea]:text-xs [&_textarea]:leading-snug [&_textarea]:py-1 [&_textarea]:px-2.5">
                {renderTextArea({
                    value: fieldValues.sample_voices,
                    onChange: (e) => handleFieldValueChange('sample_voices', e.target.value),
                    placeholder: 'セリフ例を入力（改行区切り）',
                    isLong: true,
                })}
            </div>
        </div>
    );

    // ===============================
    if (isLoading) {
        return <LoadingScreen message="キャラクターデータを読み込み中..." />;
    }

    return (
        <AdminGuard
            backHref={charaId ? `/characters/${charaId}` : "/characters"}
            backLabel="キャラページへ戻る"
        >
            <main
                style={{
                    backgroundColor: themeBgColor,
                    '--theme-color': themeBgColor,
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
                            {sampleVoicePart}
                        </div>

                        {/* ============================== */}
                        {/* 第一セット：PC用レイアウト */}
                        {/* ============================== */}
                        <div className="hidden md:grid grid-cols-2 gap-8 items-center mb-8">
                            <div className="flex flex-col justify-center gap-6 min-w-0">
                                {namePart}
                                {workTagPart}
                                {introPart}
                                {sampleVoicePart}
                            </div>
                            <div>
                                {imagePart}
                            </div>
                        </div>

                        {/* ============================== */}
                        {/* 第二セット：プロフィール */}
                        {/* ============================== */}
                        <div className="mt-8">
                            {headingStyle('プロフィール', undefined, {
                                backgroundColor: themeBgColor
                            })}
                            <div className="w-full grid grid-cols-1 md:grid-cols-2 md:gap-x-5 mt-4">

                                {/* --- 左列：基本情報 --- */}
                                <div className="flex flex-col gap-6">
                                    <div className={profileBlockStyle}>
                                        <RealNameEditor
                                            initialRealName={fieldValues.name}
                                            initialRealNameKana={fieldValues.kana}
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
                                            initialRealName={fieldValues.real_name}
                                            initialRealNameKana={fieldValues.real_name_kana}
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

                                        <div className={profileRowStyle}>
                                            <span className={profileLabelStyle}>性別</span>
                                            <div className="w-full flex flex-col gap-2">
                                                <div className="w-full flex flex-wrap gap-0.5">
                                                    {GENDER_OPTIONS.map((option) => {
                                                        const isSelected = genderCategory === option;
                                                        return (
                                                            <button
                                                                key={option}
                                                                type="button"
                                                                aria-pressed={isSelected}
                                                                onClick={() => handleGenderSelect(option)}
                                                                style={
                                                                    isSelected
                                                                        ? {
                                                                            backgroundColor: themeBgColor,
                                                                            color: getContrastTextColor(
                                                                                themeBgColor
                                                                            ),
                                                                        }
                                                                        : undefined
                                                                }
                                                                className={`flex-1 min-w-0 px-1 py-2 rounded-lg border transition-all leading-tight text-[0.8rem] font-medium cursor-pointer focus:outline-none ${isSelected
                                                                    ? 'border-transparent'
                                                                    : 'bg-transparent border-gray-300 text-gray-600 hover:border-[var(--theme-color)]'
                                                                    }`}
                                                            >
                                                                {option}
                                                            </button>
                                                        );
                                                    })}
                                                </div>

                                                {(genderCategory === 'その他' || genderCategory === '不明') && (
                                                    <textarea
                                                        name="gender_detail"
                                                        value={genderDetail}
                                                        onChange={(e) => {
                                                            handleGenderDetailChange(e);
                                                            e.target.style.height = 'auto';
                                                            e.target.style.height = `${e.target.scrollHeight}px`;
                                                        }}
                                                        rows={1}
                                                        className={`${profileInputStyle} text-xs`}
                                                        placeholder="詳細を入力"
                                                        ref={autoResizeRef}
                                                    />
                                                )}
                                            </div>
                                        </div>

                                        {renderTextArea({ label: '年齢', name: 'age', placeholder: '年齢を入力（「歳」不要）' })}
                                        {renderTextArea({ label: '実年齢', name: 'real_age', placeholder: fieldValues.age })}
                                        {renderTextArea({ label: '誕生日', name: 'birthday', placeholder: '誕生日を入力（mmdd）' })}
                                        {renderTextArea({ label: '身長', name: 'height', placeholder: '身長を入力（単位不要）' })}

                                        {/* カスタム項目 */}
                                        {customFields.map((item, index) => (
                                            <div key={index} className={profileRowStyle}>
                                                {renderTextArea({
                                                    value: item.term,
                                                    onChange: (e) => handleCustomFieldChange(index, 'term', e.target.value),
                                                    placeholder: '項目名',
                                                    customClassName: `${profileLabelStyle} resize-none overflow-hidden focus:outline-none leading-tight`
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
                                                backgroundColor: themeBgColor,
                                                color: getContrastTextColor(themeBgColor)
                                            }}
                                        >
                                            + 項目を追加
                                        </button>
                                    </div>
                                </div>

                                {/* --- 右列：口調 ＆ 好き嫌い ＆ カラー --- */}
                                <div className="flex flex-col gap-6 md:border-l md:border-slate-200/80 md:pl-8 mt-6 md:mt-0">
                                    <div className={profileBlockStyle}>
                                        {renderTextArea({ label: '一人称', name: 'first_person', placeholder: '一人称を入力' })}
                                        {renderTextArea({ label: '二人称', name: 'second_person', placeholder: '二人称を入力' })}
                                        {renderTextArea({ label: '好きなもの', value: fieldValues.likes, onChange: (e) => handleInputResize(e, 'likes'), placeholder: '好きなものを入力（"、"区切り）' })}
                                        {renderTextArea({ label: '嫌いなもの', value: fieldValues.dislikes, onChange: (e) => handleInputResize(e, 'dislikes'), placeholder: '嫌いなものを入力（"、"区切り）' })}
                                        {renderTextArea({ label: '特技', value: fieldValues.skills, onChange: (e) => handleInputResize(e, 'skills'), placeholder: '特技を入力（"、"区切り）' })}

                                        <div className={profileRowStyle}>
                                            <span className={profileLabelStyle}>色</span>
                                            <ColorPicker
                                                initialColor={fieldValues.theme_color}
                                                initialCategory={fieldValues.theme_category}
                                                onColorChange={(newColor) => handleFieldValueChange('theme_color', newColor)}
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
                            <div className="flex flex-wrap items-center gap-2">
                                {headingStyle('詳細', undefined, {
                                    backgroundColor: themeBgColor
                                })}
                                {renderDisplaySwitch({
                                    name: "show_details",
                                    checked: fieldValues.show_details,
                                    onChange: handleToggleChange,
                                    activeBgColor: themeBgColor,
                                    activeTextColor: themeTextColor,
                                })}
                            </div>
                            <div className="mt-4 ml-2">
                                {renderTextArea({ name: 'details', placeholder: '詳細を入力', isLong: true })}
                            </div>
                        </div>

                        {/* 人間関係 */}
                        <div className="mt-8">
                            <div className="flex items-center gap-10 mb-2">
                                {headingStyle('関係性', undefined, {
                                    backgroundColor: themeBgColor
                                })}
                                <button
                                    type="button"
                                    className="px-4 py-2 rounded-lg text-sm font-medium transition-colors hover:opacity-90 shadow-sm"
                                    style={{
                                        backgroundColor: themeBgColor,
                                        color: themeTextColor,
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
                                    themeColor={themeBgColor}
                                />

                                {isModalOpen && (
                                    <RelationshipAddModal
                                        charactersList={allCharasIdNameImg}
                                        initialData={relEditingData.rel}
                                        themeColor={themeBgColor}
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
                            {headingStyle('画像', undefined, {
                                backgroundColor: themeBgColor
                            })}
                            <div className="mt-4 ml-6">
                                <ImageUploader
                                    initialUrls={image_urls}
                                    onImagesChange={(newUrls) => setImage_urls(newUrls)}
                                    itemClassName="w-32 h-32"
                                    cropStyle={{
                                        accentColor: themeBgColor,
                                        textColor: getContrastTextColor(themeBgColor)
                                    }}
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
                <FloatingActionBar
                    items={[
                        {
                            id: 'save',
                            label: '保存',
                            title: '保存する',
                            type: 'submit',
                            form: 'chara-form',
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
                            title: 'キャラを削除する',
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
                            title: 'キャラ表示へ戻る',
                            disabled: isDeleting,
                            onClick: BackToCharasPage,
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
                    title="キャラクターの削除"
                    message={`「${fieldValues.name || 'このキャラ'}」を削除しますか？紐づく画像や作品との関連データも削除されます。`}
                    confirmText={isDeleting ? '削除中...' : '削除する'}
                    cancelText="キャンセル"
                    onConfirm={handleConfirmDeleteChara}
                    onCancel={() => {
                        if (!isDeleting) setIsDeleteModalOpen(false);
                    }}
                    onClose={() => {
                        if (!isDeleting) setIsDeleteModalOpen(false);
                    }}
                />

                {/* ============================== */}
                {/* 未保存時の離脱確認モーダル */}
                {/* ============================== */}
                <LeaveConfirmModal
                    isOpen={showLeaveConfirmModal}
                    onDiscard={handleConfirmDiscard}
                    onSave={handleConfirmSave}
                    onClose={handleCancelLeave}
                    saveButtonStyle={{
                        backgroundColor: themeBgColor,
                        color: getContrastTextColor(themeBgColor),
                    }}
                />
            </main>
        </AdminGuard>
    );
};

export default function CreageWorkPage() {
    return (
        <Suspense fallback={<div>読み込み中...</div>}>
            <CreateCharaForm />
        </Suspense>
    );
}