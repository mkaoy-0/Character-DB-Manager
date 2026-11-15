// キャラ編集ページ

'use client';

import { useState, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useCharaEdit } from "@/app/characters/hooks/useCharaEdit";

import * as styleDesign from "@/app/characters/components/styleDesign"
import * as birthdayStyle from "@/app/characters/components/birthdayStyle";
import WorkTagPicker from "@/app/characters/components/workTagPicker";
import ImageUploader from "@/app/characters/components/imageGallery";
import FullbodyUploader from "@/app/characters/components/fullbodyUploader";
import ColorPicker from "@/app/characters/components/colorPicker";
import RelationshipAddModal from "@/app/characters/components/relationshipAddModal";
import ShowRelationshipList from "@/app/characters/components/showRelationshipList";
import { RelationshipSet } from "@/app/types/characters";
import RealNameEditor from '@/app/characters/components/realNameEditor';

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

    // 関係性編集用
    const [relEditingData, setRelEditingData] = useState<{ rel: RelationshipSet | null; index: number | null }>({
        rel: null,
        index: null,
    });
    const [isModalOpen, setIsModalOpen] = useState(false);

    // ==============================
    // キャラ表示画面に戻る
    // ==============================
    const BackToCharasPage = () => {
        router.push(`/characters/${charaId}`);
    };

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
            // ブラウザのレイアウト（幅の再計算）が落ち着いたタイミングで高さを測る
            requestAnimationFrame(() => {
                const textareas = document.querySelectorAll('textarea');
                textareas.forEach((el) => {
                    el.style.height = 'auto';
                    el.style.height = `${el.scrollHeight}px`;
                });
            });
        };

        // 初回・データ変更時に実行
        adjustHeights();

        // 画面サイズ変更時にも実行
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
            {styleDesign.squareDecoration('w-3.5 bg-slate-400')}
            <div className="flex flex-col justify-center flex-1 min-w-0 gap-2">
                {renderTextArea({ name: 'name', placeholder: '名前', isLong: true, customClassName: `${styleDesign.profileInputStyle_long} font-medium text-2xl` })}
                {renderTextArea({ name: 'kana', placeholder: 'ふりがな', isLong: true, customClassName: `${styleDesign.profileInputStyle_long} text-xs text-gray-500` })}
            </div>
        </div>
    );

    const workTagPart = (
        <div className="ml-2">
            <WorkTagPicker
                allWorks={allWorks}
                selectedWorkIds={selectedWorkIds}
                handleWorkChange={handleWorkChange}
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
            {styleDesign.headingStyle('紹介文', 'bg-slate-800')}
            <div className="mt-2 ml-4">
                {renderTextArea({ name: 'introduction', placeholder: '紹介文を入力', isLong: true })}
            </div>
        </div>
    );

    // ===============================
    if (isLoading) {
        return <div style={{ padding: '20px' }}>読み込み中...</div>;
    }

    return (
        <main style={{ padding: '20px' }} className="max-w-6xl mx-auto pb-24">
            <form onSubmit={handleSubmit}>

                {/* ============================== */}
                {/* 第一セット：スマホ用レイアウト（縦並び：名前 ➔ 作品タグ ➔ メイン画像 ➔ 紹介文） */}
                {/* ============================== */}
                <div className="flex flex-col gap-6 md:hidden mb-8">
                    {namePart}
                    {workTagPart}
                    {imagePart}
                    {introPart}
                </div>

                {/* ============================== */}
                {/* 第一セット：PC用レイアウト（左：名前・作品タグ・紹介文の塊 / 右：メイン画像） */}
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
                {/* 第二セット：プロフィール（2カラム・中央縦区切り線） */}
                {/* ============================== */}
                <div className="m-4 mt-6">
                    {styleDesign.headingStyle('プロフィール', 'bg-slate-800')}
                    <div className="w-full max-w-4xl mx-auto grid grid-cols-1 ml-5 md:grid-cols-2 md:gap-x-10 mt-4">

                        {/* --- 左列：基本情報 --- */}
                        <div className="flex flex-col gap-6">
                            <div className={styleDesign.profileBlockStyle}>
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

                                {customFields.map((item, index) => (
                                    <div key={index} className={styleDesign.profileRowStyle}>
                                        {/* 項目名 (term) 側のテキストエリア */}
                                        {renderTextArea({
                                            value: item.term,
                                            onChange: (e) => handleCustomFieldChange(index, 'term', e.target.value),
                                            placeholder: '項目名',
                                            customClassName: `${styleDesign.profileLabelStyle} resize-none overflow-hidden focus:outline-none leading-tight`
                                        })}

                                        {/* 説明文 (description) 側のテキストエリア */}
                                        {renderTextArea({
                                            value: item.description,
                                            onChange: (e) => handleCustomFieldChange(index, 'description', e.target.value),
                                            placeholder: `${item.term || '項目'}を入力`,
                                            isLong: false // 通常サイズ
                                        })}

                                        {/* 削除ボタン */}
                                        <button type="button" onClick={() => handleRemoveCustomField(index)} style={{ marginLeft: '8px' }}>
                                            ×
                                        </button>
                                    </div>
                                ))}
                                <button type="button" onClick={handleAddCustomField}>
                                    + 項目を追加
                                </button>
                            </div>
                        </div>

                        {/* --- 右列：口調 ＆ 好き嫌い ＆ カラー --- */}
                        <div className="flex flex-col gap-6 md:border-l md:border-slate-200 md:pl-8 mt-6 md:mt-0">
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
                <div className="m-4 mt-6">
                    {styleDesign.headingStyle('詳細', 'bg-slate-800')}
                    <div className="mt-4 ml-6">
                        {renderTextArea({ name: 'details', placeholder: '詳細を入力', isLong: true })}
                    </div>
                </div>

                {/* 人間関係 */}
                <div className="m-4 mt-6">
                    <div className="flex items-center gap-10 mb-2">
                        {styleDesign.headingStyle('関係性', 'bg-slate-800')}
                        <button
                            type="button"
                            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
                            onClick={() => {
                                setRelEditingData({ rel: null, index: null });
                                setIsModalOpen(true);
                            }}
                        >
                            + 追加
                        </button>
                    </div>
                    <div className="mt-4 ml-6 w-full max-w-4xl mx-auto">
                        <ShowRelationshipList
                            relationships={relationships}
                            onDelete={(index) => {
                                setRelationships(prev => prev.filter((_, i) => i !== index));
                            }}
                            onEdit={(rel, index) => {
                                setRelEditingData({ rel, index });
                                setIsModalOpen(true);
                            }}
                        />

                        {isModalOpen && (
                            <RelationshipAddModal
                                charactersList={allCharasIdNameImg}
                                initialData={relEditingData.rel}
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
                <div className="m-4 mt-6">
                    {styleDesign.headingStyle('サブ画像', 'bg-slate-800')}
                    <div className="mt-4 ml-6">
                        <ImageUploader
                            initialUrls={image_urls}
                            onImagesChange={(newUrls) => setImage_urls(newUrls)}
                            itemClassName="w-32 h-32"
                        />
                    </div>
                </div>

                <br />

                {/* ============================== */}
                {/* 右下に常時追従するフローティングメニュー */}
                {/* ============================== */}
                <div className="fixed bottom-6 right-6 z-50 flex items-center gap-1.5 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-3 py-2 rounded-full shadow-xl border border-slate-200 dark:border-slate-700 transition-all hover:shadow-2xl">
                    {/* 保存ボタン */}
                    <button
                        type="submit"
                        className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-full transition-colors"
                        title="保存する"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                        <span className="hidden sm:inline">保存</span>
                    </button>

                    {/* 区切り線 */}
                    <div className="w-[1px] h-4 bg-slate-200 dark:bg-slate-700" />

                    {/* キャラ表示へ戻るボタン */}
                    <button
                        type="button"
                        onClick={BackToCharasPage}
                        className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
                        title="キャラ表示へ戻る"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                        <span className="hidden sm:inline">戻る</span>
                    </button>
                </div>
            </form>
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