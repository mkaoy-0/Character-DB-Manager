// src/app/characters/new/page.tsx

'use client';

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useCharaForm } from "@/app/characters/hooks/useCharaForm";
import { useCharacterWork } from "@/app/characters/hooks/useCharacterWork";
import * as characterService from "@/app/services/characterService";
import { useUnsavedChanges } from "@/app/hooks/useUnsavedChanges";
import { useShortcutSave } from "@/app/hooks/useShortcutSave";
import { RelationshipSet, CharaIdNameImg } from "@/app/types/dataTypes";

import FullbodyUploader from "@/app/characters/components/FullbodyUploader";
import ImageUploader from "@/app/components/ImageGallery";
import WorkTagPicker from "@/app/characters/components/WorkTagPicker";
import RealNameEditor from "@/app/characters/components/RealNameEditor";
import ColorPicker from "@/app/characters/components/ColorPicker";
import RelationshipList from "@/app/characters/components/RelationshipList";
import RelationshipAddModal from "@/app/characters/components/RelationshipAddModal";
import { getContrastTextColor } from "@/app/characters/components/ColorPicker";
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
import FloatingActionBar from "@/app/components/FloatingActionBar";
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

    const {
        fieldValues,
        image_urls,
        setImage_urls,
        customFields,
        setCustomFields,
        relationships,
        setRelationships,
        handleChange,
        handleFieldValueChange, // ← setTheme_color の代わりに受け取る
        handleAddCustomField,
        handleCustomFieldChange,
        handleRemoveCustomField,
        handleToggleChange,
        handleSubmit,
        GENDER_OPTIONS,
        genderCategory,
        genderDetail,
        handleGenderSelect,
        handleGenderDetailChange,
    } = useCharaForm(null);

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
    const [isDirty, setIsDirty] = useState(false);
    const mountCountRef = useRef(0);
    const isLeavingRef = useRef(false);

    useEffect(() => {
        // 初回マウント＋初期空行クリアの反映をスキップ
        if (mountCountRef.current < 2) {
            mountCountRef.current += 1;
            return;
        }
        if (isLeavingRef.current) return;
        setIsDirty(true);
    }, [fieldValues, fieldValues.likes, fieldValues.dislikes, fieldValues.skills, image_urls, customFields, relationships, selectedWorkIds, fieldValues.theme_color]);

    const executeSave = async (): Promise<string | undefined> => {
        const syntheticEvent = { preventDefault: () => { } } as React.FormEvent<HTMLFormElement>;
        const savedId = await handleSubmit(syntheticEvent, selectedWorkIds, setIsSaving);
        if (savedId) {
            setCreatedCharaId(savedId);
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
        destinationUrl: createdCharaId ? `/characters/${createdCharaId}` : "/characters",
        onSave: async () => {
            await executeSave();
        },
    });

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
            setIsDirty(false);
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

    // テーマカラー（編集ページで使っている関数があればそちらを使ってください）
    const activeThemeColor = '#afb6cb';
    const activeTextColor = getContrastTextColor(activeThemeColor);

    const namePart = (
        <div className="flex items-stretch gap-3 ml-2">
            {squareDecoration('w-3.5', {
                backgroundColor: activeThemeColor
            })}
            <div className="flex flex-col justify-center flex-1 min-w-0 gap-1 min-h-[3.5rem]">
                <p className={`${profilePStyle} font-medium text-2xl`}>
                    {fieldValues.name || "新規キャラクター"}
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
                activeBgColor: activeThemeColor,
                activeTextColor: activeTextColor,
            })}
        </div>
    );

    const workTagPart = (
        <div className="ml-2">
            <WorkTagPicker
                allWorks={allWorks}
                selectedWorkIds={selectedWorkIds}
                handleWorkChange={handleWorkChange}
                themeColor={activeThemeColor}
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
                        accentColor: activeThemeColor,
                        textColor: activeTextColor
                    }}
                />
            </div>
        </div>
    );

    const introPart = (
        <div className="ml-2">
            <div className="flex flex-wrap items-center gap-2">
                {headingStyle('紹介文', undefined, {
                    backgroundColor: activeThemeColor
                })}
                {renderDisplaySwitch({
                    name: "show_introductions",
                    checked: fieldValues.show_introductions,
                    onChange: handleToggleChange,
                    activeBgColor: activeThemeColor,
                    activeTextColor: activeTextColor,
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
                        backgroundColor: activeThemeColor,
                        color: activeTextColor,
                    }}
                    className="mr-3 inline-flex items-center rounded-sm px-3 py-1.5 text-xs font-medium tracking-wide"
                >
                    サンプルボイス
                </span>
                {renderDisplaySwitch({
                    name: "show_sample_voices",
                    checked: fieldValues.show_sample_voices,
                    onChange: handleToggleChange,
                    activeBgColor: activeThemeColor,
                    activeTextColor: activeTextColor,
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
                    backgroundColor: activeThemeColor,
                    '--theme-color': activeThemeColor,
                } as React.CSSProperties}
                className="min-h-screen py-8 px-4 md:px-8 transition-colors duration-300 relative"
            >
                <form id="chara-create-form" onSubmit={handleFormSubmitWithRedirect}>
                    <div className="max-w-5xl mx-auto bg-white backdrop-blur-md rounded-3xl p-6 md:p-12 pb-24">

                        {/* スマホ用 */}
                        <div className="flex flex-col gap-6 md:hidden mb-8">
                            {namePart}
                            {workTagPart}
                            {imagePart}
                            {introPart}
                            {sampleVoicePart}
                        </div>

                        {/* PC用 */}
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

                        {/* プロフィール */}
                        <div className="mt-8">
                            {headingStyle('プロフィール', undefined, {
                                backgroundColor: activeThemeColor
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
                                                                            backgroundColor: activeThemeColor,
                                                                            color: activeTextColor,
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

                                        {renderTextArea({ label: '年齢', name: 'age', placeholder: '年齢を入力' })}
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
                                                backgroundColor: activeThemeColor,
                                                color: activeTextColor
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

                        {/* 詳細 */}
                        <div className="mt-8">
                            <div className="flex flex-wrap items-center gap-2">
                                {headingStyle('詳細', undefined, {
                                    backgroundColor: activeThemeColor
                                })}
                                {renderDisplaySwitch({
                                    name: "show_details",
                                    checked: fieldValues.show_details,
                                    onChange: handleToggleChange,
                                    activeBgColor: activeThemeColor,
                                    activeTextColor: activeTextColor,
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
                                    backgroundColor: activeThemeColor
                                })}
                                <button
                                    type="button"
                                    className="px-4 py-2 rounded-lg text-sm font-medium transition-colors hover:opacity-90 shadow-sm"
                                    style={{
                                        backgroundColor: activeThemeColor,
                                        color: activeTextColor,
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
                                    themeColor={activeThemeColor}
                                />

                                {isModalOpen && (
                                    <RelationshipAddModal
                                        charactersList={allCharasIdNameImg}
                                        initialData={relEditingData.rel}
                                        themeColor={activeThemeColor}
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
                                backgroundColor: activeThemeColor
                            })}
                            <div className="mt-4 ml-6">
                                <ImageUploader
                                    initialUrls={image_urls}
                                    onImagesChange={(newUrls: string[]) => setImage_urls(newUrls)}
                                    itemClassName="w-32 h-32"
                                    cropStyle={{
                                        accentColor: activeThemeColor,
                                        textColor: activeTextColor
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

                <FloatingActionBar
                    items={[
                        {
                            id: 'save',
                            label: '作成',
                            title: 'キャラを新規作成する',
                            type: 'submit',
                            form: 'chara-create-form',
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
                            title: 'キャラ一覧へ戻る',
                            disabled: isSaving,
                            onClick: BackToCharasPage,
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
                    onDiscard={handleConfirmDiscard}
                    onSave={handleConfirmSave}
                    onClose={handleCancelLeave}
                    saveButtonStyle={{
                        backgroundColor: activeThemeColor,
                        color: activeTextColor,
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