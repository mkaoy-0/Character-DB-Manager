// src/app/characters/new/page.tsx

'use client';

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useCharaForm } from "@/app/characters/hooks/useCharaForm";
import { useCharacterWork } from "@/app/characters/hooks/useCharacterWork";
import { useImageSessionTracker } from "@/app/hooks/useImageSessionTracker";
import * as characterService from "@/app/services/characterService";
import { useUnsavedChanges } from "@/app/hooks/useUnsavedChanges";
import { useShortcutSave } from "@/app/hooks/useShortcutSave";
import { RelationshipSet, CharaIdNameImg } from "@/app/types/dataTypes";
import { useHierarchicalSectionModal } from '@/app/hooks/useHierarchicalSectionModal';
import HierarchicalSectionList, {
    HierarchicalAddButton,
} from '@/app/components/HierarchicalSectionList';
import HierarchicalEditModal from '@/app/components/HierarchicalEditModal';

import FullbodyUploader from "@/app/characters/components/FullbodyUploader";
import ImageGallery from "@/app/components/ImageGallery";
import WorkTagPicker from "@/app/characters/components/WorkTagPicker";
import RealNameEditor from "@/app/characters/components/RealNameEditor";
import { AgeDetailModal } from "../components/AgeDetailModal";
import ColorPicker from "@/app/characters/components/ColorPicker";
import RelationshipList from "@/app/characters/components/RelationshipList";
import RelationshipAddModal from "@/app/characters/components/RelationshipAddModal";
import { getContrastTextColor } from "@/app/characters/components/ColorPicker";
import LoadingScreen from "@/app/components/LoadingScreen";
import {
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
import { currentBgThemeColor, currentActionThemeColor } from "@/app/types/colorMap";
import FloatingActionBar, {
    FLOATING_ACTION_ICONS,
    type FloatingActionItem,
    FLOATING_ACTION_LABELS,
} from "@/app/components/FloatingActionBar";
import LeaveConfirmModal from "@/app/components/LeaveConfirmModal";
import ConfirmModal from "@/app/components/ConfirmModal";
import { renderDisplaySwitch } from "@/app/components/RenderDisplaySwitch";
import AdminGuard from "@/components/AdminGuard";

type WorkOption = {
    id: string;
    title: string;
    kana?: string | null;
    default_custom_keys?: string[] | null;
};

function CreateCharaForm() {
    const router = useRouter();
    const imageTracker = useImageSessionTracker(); // 追加削除画像追跡用

    const {
        fieldValues,
        image_urls,
        setImage_urls,
        customFields,
        setCustomFields,
        relationships,
        setRelationships,
        detailsList,
        handleChange,
        handleFieldValueChange, // ← setTheme_color の代わりに受け取る
        handleAddCustomField,
        handleCustomFieldChange,
        handleRemoveCustomField,
        handleSaveDetailsEntry,
        handleDeleteDetailsEntry,
        handleToggleChange,
        handleSubmit,
        GENDER_OPTIONS,
        genderCategory,
        genderDetail,
        handleGenderSelect,
        handleGenderDetailChange,
    } = useCharaForm(null, [], imageTracker.commitOnSaveSuccess);

    const [isSaving, setIsSaving] = useState(false);
    const [allWorks, setAllWorks] = useState<WorkOption[]>([]);
    const [allCharasIdNameImg, setAllCharasIdNameImg] = useState<CharaIdNameImg[]>([]);
    const [createdCharaId, setCreatedCharaId] = useState<string | null>(null);

    const {
        selectedWorkIds,
        handleWorkChange,
    } = useCharacterWork({
        allWorks,
        customFields,
        setCustomFields,
    });

    // 新規作成時は初期の空行を削除し、追加ボタンや作品タグ連動時のみ項目を出す
    const didInitEmptyCustomFieldsRef = useRef(false);
    useEffect(() => {
        if (didInitEmptyCustomFieldsRef.current) return;
        didInitEmptyCustomFieldsRef.current = true;
        setCustomFields([]);
    }, [setCustomFields]);

    // 作品一覧・既存キャラ一覧を取得
    useEffect(() => {
        let active = true;
        const loadMasterData = async () => {
            try {
                const [worksData, charasData] = await Promise.all([
                    characterService.fetchAllWorksOfDefaultCustomFields(),
                    characterService.fetchAllCharaOfIdNameImage(),
                ]);
                if (!active) return;
                if (Array.isArray(worksData)) {
                    setAllWorks(worksData);
                }
                if (Array.isArray(charasData)) {
                    const formattedCharas: CharaIdNameImg[] = charasData.map((c: any) => ({
                        ...c,
                        image_urls: Array.isArray(c.image_urls) ? c.image_urls : (c.image_urls ?? []),
                    }));
                    setAllCharasIdNameImg(formattedCharas);
                }
            } catch (error) {
                console.error("マスタデータの取得エラー:", error);
            }
        };
        loadMasterData();
        return () => {
            active = false;
        };
    }, []);

    // 削除確認モーダルの状態（カスタムフィールド用）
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
    const isLeavingRef = useRef(false);

    const executeSave = async (): Promise<string | undefined> => {
        const syntheticEvent = { preventDefault: () => { } } as React.FormEvent<HTMLFormElement>;
        const savedId = await handleSubmit(syntheticEvent, selectedWorkIds, setIsSaving);
        if (savedId) {
            setCreatedCharaId(savedId);
        }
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
        isDirty: true,
        destinationUrl: createdCharaId ? `/characters/${createdCharaId}` : "/characters",
        onSave: async () => {
            await executeSave();
        },
        // 「破棄して戻る」時に未保存で追加した画像を一括削除
        onDiscard: async () => {
            await imageTracker.discardOnCancel();
        },
    });

    // ============================
    // ページ遷移
    // ============================
    // キャラ一覧に戻る
    const BackToCharasPage = () => {
        guardNavigate();
    };

    // 保存処理を行ってから作成されたキャラページへ遷移
    const handleFormSubmitWithRedirect = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (isSaving) return;
        try {
            isLeavingRef.current = true;
            const savedId = await handleSubmit(e, selectedWorkIds, setIsSaving);
            bypassUnsavedGuard();
            if (savedId) {
                router.push(`/characters/${savedId}`);
            } else {
                router.push("/characters");
            }
        } catch (error) {
            isLeavingRef.current = false;
            console.error("作成に失敗しました:", error);
        }
    };

    // ==============================
    // ボタン
    // ==============================
    const floatingActionItems: FloatingActionItem[] = [
        {
            id: 'save',
            label: '作成',
            title: 'キャラを新規作成する',
            type: 'submit',
            form: 'chara-create-form',
            disabled: isSaving,
            className: 'text-indigo-600 hover:bg-indigo-50',
            icon: FLOATING_ACTION_ICONS.save,
        },
        {
            id: 'back',
            label: FLOATING_ACTION_LABELS.back,
            title: 'キャラ一覧へ戻る',
            disabled: isSaving,
            onClick: BackToCharasPage,
            icon: FLOATING_ACTION_ICONS.back,
        },

    ];

    // ==============================
    // Ctrl + S での保存ショートカットを有効化
    useShortcutSave({
        onSave: () => {
            const form = document.getElementById('chara-create-form') as HTMLFormElement | null;
            if (form) {
                form.requestSubmit();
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
    }, [customFields.length, relationships.length]);

    // ==============================
    // 年齢詳細モーダル
    // ==============================
    const [isAgeDetailModalOpen, setIsAgeDetailModalOpen] = useState(false);

    // テーマカラー（編集ページで使っている関数があればそちらを使ってください）
    const themeBgColor = currentBgThemeColor(fieldValues.theme_category);
    const themeTextColor = getContrastTextColor(themeBgColor);
    // 色分類がその他のときにデフォルト色を使う
    const themeActionBgColor = currentActionThemeColor(fieldValues.theme_category);
    const themeActionTextColor = getContrastTextColor(themeActionBgColor);


    const namePart = (
        <div className="flex items-center justify-between gap-3 ml-2 border-b border-slate-200 pb-3">
            <div className="flex flex-col gap-1 min-w-0">
                {fieldValues.kana && fieldValues.kana !== fieldValues.name && (
                    <p className={`${profilePStyle} text-[11px] text-gray-400`}>
                        {fieldValues.kana}
                    </p>
                )}
                <p className={`${profilePStyle} text-xl font-bold tracking-tight`}>
                    {fieldValues.name}
                </p>
            </div>
            <div className="shrink-0">
                {renderDisplaySwitch({
                    mode: "switch",
                    name: "show_character",
                    checked: fieldValues.show_character,
                    onChange: handleToggleChange,
                    activeBgColor: themeActionBgColor,
                    activeTextColor: themeActionTextColor,
                })}
            </div>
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
                            target: { name: 'image_url_fullbody', value: nextUrl }
                        } as unknown as React.ChangeEvent<HTMLInputElement>);
                    }}
                    className="w-full h-full overflow-hidden"
                    cropStyle={{
                        accentColor: themeActionBgColor,
                        textColor: themeActionTextColor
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


    if (isSaving) {
        return <LoadingScreen message="キャラクターデータを保存中..." />;
    }

    return (
        <AdminGuard
            backHref="/characters"
            backLabel="キャラ一覧へ戻る"
        >
            <main
                style={{
                    backgroundColor: themeBgColor,
                    '--theme-color': themeBgColor,
                } as React.CSSProperties}
                className="min-h-screen py-8 px-4 md:px-8 transition-colors duration-300 relative"
            >
                <form id="chara-create-form" onSubmit={handleFormSubmitWithRedirect}>
                    <div className="max-w-7xl mx-auto bg-white/95 backdrop-blur-md rounded-3xl p-5 md:p-9 pb-6">

                        {/* スマホ用 */}
                        <div className="flex flex-col gap-6 md:hidden mb-8">
                            {namePart}
                            {workTagPart}
                            {imagePart}
                            {introPart}
                            {sampleVoicePart}
                        </div>

                        {/* PC用 */}
                        <div className="hidden md:grid grid-cols-2 gap-8 items-start mb-8">
                            <div className="flex flex-col justify-start gap-6 pt-8">
                                {namePart}
                                {workTagPart}
                                {introPart}
                                {sampleVoicePart}
                            </div>
                            <div>
                                {imagePart}
                            </div>
                        </div>

                        {/* プロフィール */}
                        <div className="mt-8">
                            {headingStyle('プロフィール', undefined, {
                                backgroundColor: themeActionBgColor
                            })}
                            <div className="w-full grid grid-cols-1 md:grid-cols-2 md:gap-x-5 mt-4">

                                {/* 左列：基本情報 */}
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
                                                                            color: themeActionTextColor,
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
                                                color: themeActionTextColor
                                            }}
                                        >
                                            + 項目を追加
                                        </button>
                                    </div>
                                </div>

                                {/* 右列 */}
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
                                        textColor: themeActionTextColor
                                    }}
                                />
                            </div>
                        </div>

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

                <FloatingActionBar items={floatingActionItems} />

                <LeaveConfirmModal
                    isOpen={showLeaveConfirmModal}
                    onDiscard={handleConfirmDiscard}
                    onSave={handleConfirmSave}
                    onClose={handleCancelLeave}
                    saveButtonStyle={{
                        backgroundColor: themeActionBgColor,
                        color: themeActionTextColor,
                    }}
                />
            </main>
        </AdminGuard>
    );
}

export default function CreateCharaPage() {
    return (
        <Suspense fallback={<LoadingScreen message="読み込み中..." />}>
            <CreateCharaForm />
        </Suspense>
    );
}