// キャラ編集ページ

'use client';

import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useCharaEdit } from "@/app/characters/hooks/useCharaEdit";
import { useUnsavedChanges } from "@/app/hooks/useUnsavedChanges";
import { useShortcutSave } from "@/app/hooks/useShortcutSave";
import { useHierarchicalSectionModal } from '@/app/hooks/useHierarchicalSectionModal';
import HierarchicalSectionList, {
    HierarchicalAddButton,
} from '@/app/components/HierarchicalSectionList';
import HierarchicalEditModal from '@/app/components/HierarchicalEditModal';


import LoadingScreen from "@/app/components/LoadingScreen";

import {
    squareDecoration,
    profilePStyle,
    headingStyle,
    profileBlockStyle,
    profileRowStyle,
    profileLabelStyle,
    profileInputStyle,
    AutoResizeTextarea,
    BUTTON_STYLE,
} from "@/app/components/StyleDesign"
import { FormFieldTextarea } from "@/app/components/FormFieldTextarea";
import WorkTagPicker from "@/app/characters/components/WorkTagPicker";
import ImageGallery from "@/app/components/ImageGallery";
import FullbodyUploader from "@/app/characters/components/FullbodyUploader";
import ColorPicker from "@/app/characters/components/ColorPicker";
import { getContrastTextColor } from "@/app/characters/components/ColorPicker";
import RelationshipAddModal from "@/app/characters/components/RelationshipAddModal";
import RelationshipList from "@/app/characters/components/RelationshipList";
import { RelationshipSet } from "@/app/types/dataTypes";
import RealNameEditor from '@/app/characters/components/RealNameEditor';
import { AgeDetailModal } from "../../components/AgeDetailModal";
import ConfirmModal from "@/app/components/ConfirmModal";
import { currentBgThemeColor, currentActionThemeColor } from "@/app/types/colorMap"; // カラーマップ関数をインポート
import FloatingActionBar, {
    FLOATING_ACTION_ICONS,
    type FloatingActionItem,
    FLOATING_ACTION_LABELS,
} from "@/app/components/FloatingActionBar";
import LeaveConfirmModal from "@/app/components/LeaveConfirmModal";
import { renderDisplaySwitch } from "@/app/components/RenderDisplaySwitch";
import { useDeleteEntity } from "@/app/hooks/useDeleteEntity";
import AdminGuard from "@/components/AdminGuard";
import { imageOptimizer } from "next/dist/server/image-optimizer";
import { useImageSessionTracker } from "@/app/hooks/useImageSessionTracker";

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
        detailsList,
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
        handleSaveDetailsEntry,
        handleDeleteDetailsEntry,
        handleWorkChange,
        handleToggleChange,
        handleSubmit,
        imageTracker,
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
    const {
        showLeaveConfirmModal,
        guardNavigate,
        handleConfirmSave,
        handleConfirmDiscard,
        handleCancelLeave,
        bypassUnsavedGuard,
    } = useUnsavedChanges({
        isDirty: true,
        destinationUrl: `/characters/${charaId}`,
        onSave: async () => {
            const syntheticEvent = { preventDefault: () => { } } as React.FormEvent<HTMLFormElement>;
            await handleSubmit(syntheticEvent);
        },
        // 「破棄して戻る」時に未保存で追加した画像を一括削除
        onDiscard: async () => {
            await imageTracker.discardOnCancel();
        },
    });

    // ==============================
    // 削除処理
    const { deleteEntity, isDeleting } = useDeleteEntity();
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

    const handleConfirmDeleteChara = async () => {
        if (!charaId || isDeleting) return;

        try {
            await deleteEntity({
                type: 'character',
                id: charaId,
                image_url_fullbody: fieldValues.image_url_fullbody, // ※手元のキャラデータの変数名に合わせてね
                image_urls: image_urls,
            });

            bypassUnsavedGuard();
            setIsDeleteModalOpen(false);
            router.push(`/characters`);
        } catch (error) {
            console.error('キャラ削除エラー:', error);
            alert("キャラ削除に失敗しました");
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
            bypassUnsavedGuard();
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
    // 詳細項目削除
    // ==============================
    const detailsSection = useHierarchicalSectionModal({
        section: 'details',
        items: detailsList,
        onSaveEntry: (_section, nextEntry, targetIndex) =>
            handleSaveDetailsEntry(nextEntry, targetIndex),
        onDeleteEntry: (_section, index) =>
            handleDeleteDetailsEntry(index),
    });

    // ==============================
    // テキストエリア描画
    // ==============================
    const renderTextArea = (
        props: Omit<
            React.ComponentProps<typeof FormFieldTextarea<typeof fieldValues>>,
            'fieldValues' | 'onFieldChange'
        >
    ) => (
        <FormFieldTextarea
            {...props}
            fieldValues={fieldValues}
            onFieldChange={handleFieldValueChange}
        />
    );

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
    // ボタン
    // ==============================
    const floatingActionItems: FloatingActionItem[] = [
        {
            id: 'save',
            label: FLOATING_ACTION_LABELS.save,
            title: '保存する',
            type: 'submit',
            form: 'chara-form',
            disabled: isDeleting,
            variant: 'edit',
            icon: FLOATING_ACTION_ICONS.save,
        },
        {
            id: 'delete',
            label: FLOATING_ACTION_LABELS.delete,
            title: 'キャラを削除する',
            variant: 'danger',
            disabled: isDeleting,
            onClick: () => setIsDeleteModalOpen(true),
            icon: FLOATING_ACTION_ICONS.delete,
        },
        {
            id: 'back',
            label: FLOATING_ACTION_LABELS.back,
            title: 'キャラ表示へ戻る',
            disabled: isDeleting,
            onClick: BackToCharasPage,
            icon: FLOATING_ACTION_ICONS.back,
        },
    ];

    // ==============================
    // 年齢詳細モーダル
    // ==============================
    const [isAgeDetailModalOpen, setIsAgeDetailModalOpen] = useState(false);
    // ==============================
    // 共通パーツの定義（名前・ふりがな、作品タグ、メイン画像、紹介文）
    // ==============================
    const themeBgColor = currentBgThemeColor(fieldValues.theme_category);
    const themeTextColor = getContrastTextColor(themeBgColor);
    // 色分類がその他のときにデフォルト色を使う
    const themeActionBgColor = currentActionThemeColor(fieldValues.theme_category);
    const themeActionTextColor = getContrastTextColor(themeActionBgColor);

    const namePart = (
        <div className="flex items-stretch gap-3 ml-2">
            {squareDecoration('w-3.5', {
                backgroundColor: themeActionBgColor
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
                mode: "switch",
                name: "show_character",
                checked: fieldValues.show_character,
                onChange: handleToggleChange,
                activeBgColor: themeActionBgColor,
                activeTextColor: themeActionTextColor,
            })}
        </div>
    );

    const workTagPart = (
        <div className="ml-2">
            <WorkTagPicker
                allWorks={allWorks}
                selectedWorkIds={selectedWorkIds}
                handleWorkChange={handleWorkChange}
                themeColor={themeActionBgColor}
            />
        </div>
    );

    const imagePart = (
        <div className="flex flex-col items-center justify-center w-full">
            <div className="relative w-96 h-[480px] max-w-full">
                <FullbodyUploader
                    imageUrl={fieldValues.image_url_fullbody}
                    onImageChange={(url) => {
                        const nextUrl = url ?? '';
                        imageTracker.syncSingleUrl(nextUrl, fieldValues.image_url_fullbody);
                        handleChange({
                            target: { name: 'image_url_fullbody', value: nextUrl },
                        } as unknown as React.ChangeEvent<HTMLInputElement>);
                    }}
                    className="w-full h-full overflow-hidden"
                    cropStyle={{
                        accentColor: themeActionBgColor,
                        textColor: getContrastTextColor(themeActionBgColor)
                    }}
                />
            </div>
        </div>
    );

    const introPart = (
        <div className="ml-2">
            <div className="flex flex-wrap items-center gap-2">
                {headingStyle('紹介文', undefined, {
                    backgroundColor: themeActionBgColor
                })}
                {renderDisplaySwitch({
                    name: "show_introductions",
                    checked: fieldValues.show_introductions,
                    onChange: handleToggleChange,
                    activeBgColor: themeActionBgColor,
                    activeTextColor: themeActionTextColor,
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
                        backgroundColor: themeActionBgColor,
                        color: themeActionTextColor,
                    }}
                    className="mr-3 inline-flex items-center rounded-sm px-3 py-1.5 text-xs font-medium tracking-wide"
                >
                    サンプルボイス
                </span>
                {renderDisplaySwitch({
                    name: "show_sample_voices",
                    checked: fieldValues.show_sample_voices,
                    onChange: handleToggleChange,
                    activeBgColor: themeActionBgColor,
                    activeTextColor: themeActionTextColor,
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
                                backgroundColor: themeActionBgColor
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
                                                                            backgroundColor: themeActionBgColor,
                                                                            color: getContrastTextColor(
                                                                                themeActionBgColor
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
                                                    <AutoResizeTextarea
                                                        name="gender_detail"
                                                        value={genderDetail}
                                                        onChange={handleGenderDetailChange}
                                                        customClassName={`${profileInputStyle} text-xs`}
                                                        placeholder="詳細を入力"
                                                    />
                                                )}

                                            </div>
                                        </div>

                                        {renderTextArea({
                                            label: '年齢',
                                            name: 'age',
                                            placeholder: '年齢を入力（「歳」不要）',
                                            labelAction: (
                                                <button
                                                    type="button"
                                                    onClick={() => setIsAgeDetailModalOpen(true)}
                                                    aria-label="年齢の詳細設定を開く"
                                                    title="実年齢・見た目年齢・享年を設定"
                                                    className="inline-flex h-5 w-5 items-center justify-center rounded text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors"
                                                >
                                                    <svg
                                                        viewBox="0 0 16 16"
                                                        fill="currentColor"
                                                        className="h-3.5 w-3.5"
                                                        aria-hidden="true"
                                                    >
                                                        <circle cx="8" cy="3" r="1.4" />
                                                        <circle cx="8" cy="8" r="1.4" />
                                                        <circle cx="8" cy="13" r="1.4" />
                                                    </svg>
                                                </button>
                                            ),
                                        })}

                                        <AgeDetailModal
                                            isOpen={isAgeDetailModalOpen}
                                            onClose={() => setIsAgeDetailModalOpen(false)}
                                            fallbackAge={fieldValues.age}
                                            values={{
                                                real_age: fieldValues.real_age,
                                                apparent_age: fieldValues.apparent_age,
                                                death_age: fieldValues.death_age,
                                            }}
                                            onChange={(key, value) => handleFieldValueChange(key, value)}
                                        />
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
                                                        className={BUTTON_STYLE.textDelete}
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
                                                backgroundColor: themeActionBgColor,
                                                color: getContrastTextColor(themeActionBgColor)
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
                                        {renderTextArea({
                                            label: '好きなもの',
                                            value: fieldValues.likes,
                                            onChange: (e) => handleFieldValueChange('likes', e.target.value),
                                            placeholder: '好きなものを入力（"、"区切り）',
                                        })}
                                        {renderTextArea({
                                            label: '嫌いなもの',
                                            value: fieldValues.dislikes,
                                            onChange: (e) => handleFieldValueChange('dislikes', e.target.value),
                                            placeholder: '嫌いなものを入力（"、"区切り）',
                                        })}
                                        {renderTextArea({
                                            label: '特技',
                                            value: fieldValues.skills,
                                            onChange: (e) => handleFieldValueChange('skills', e.target.value),
                                            placeholder: '特技を入力（"、"区切り）',
                                        })}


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

                        {/* 人間関係 */}
                        <div className="mt-8">
                            <div className="flex items-center gap-10 mb-2">
                                {headingStyle('関係性', undefined, {
                                    backgroundColor: themeActionBgColor
                                })}
                                <button
                                    type="button"
                                    className="px-4 py-2 rounded-lg text-sm font-medium transition-colors hover:opacity-90 shadow-sm"
                                    style={{
                                        backgroundColor: themeActionBgColor,
                                        color: themeActionTextColor,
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
                                    themeColor={themeActionBgColor}
                                />

                                {isModalOpen && (
                                    <RelationshipAddModal
                                        charactersList={allCharasIdNameImg}
                                        initialData={relEditingData.rel}
                                        themeColor={themeActionBgColor}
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

                        {/* 詳細 */}
                        <div className="mt-8">
                            <div className="flex flex-wrap items-center gap-6 mb-2">
                                <div className="flex flex-wrap items-center gap-2">
                                    {headingStyle('詳細', undefined, {
                                        backgroundColor: themeActionBgColor,
                                    })}
                                    {renderDisplaySwitch({
                                        name: "show_details",
                                        checked: fieldValues.show_details,
                                        onChange: handleToggleChange,
                                        activeBgColor: themeActionBgColor,
                                        activeTextColor: themeActionTextColor,
                                    })}
                                </div>
                                <HierarchicalAddButton
                                    label="+ 詳細を追加"
                                    onClick={detailsSection.openCreate}
                                    style={{
                                        backgroundColor: themeActionBgColor,
                                        color: themeActionTextColor,
                                    }}
                                />
                            </div>

                            <HierarchicalSectionList
                                items={detailsList}
                                sectionController={detailsSection}
                            />

                            <HierarchicalEditModal
                                section="details"
                                modalState={detailsSection.modalState}
                                items={detailsList}
                                onSave={detailsSection.handleSave}
                                onClose={detailsSection.closeModal}
                                saveButtonStyle={{
                                    backgroundColor: themeActionBgColor,
                                    color: themeActionTextColor,
                                }}
                            />
                        </div>

                        {/* サブ画像 */}
                        <div className="mt-8">
                            {headingStyle('画像', undefined, {
                                backgroundColor: themeActionBgColor
                            })}
                            <div className="mt-4 ml-6">
                                <ImageGallery
                                    initialUrls={image_urls}
                                    onImagesChange={(newUrls) => {
                                        imageTracker.syncUrlList(newUrls, image_urls); // 【追加】
                                        setImage_urls(newUrls);
                                    }}
                                    itemClassName="w-32 h-32"
                                    cropStyle={{
                                        accentColor: themeActionBgColor,
                                        textColor: getContrastTextColor(themeActionBgColor)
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
                <FloatingActionBar items={floatingActionItems} />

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
                        backgroundColor: themeActionBgColor,
                        color: getContrastTextColor(themeActionBgColor),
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