// components/RelationshipAddModal.tsx
'use client';

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { RelationshipSet } from "@/app/types/dataTypes";
import { getContrastTextColor } from "./colorPicker";
import { normalizeText } from "@/app/utils/normalizeTextUtils";

type CharaIdNameImg = {
    id: string;
    name: string;
    kana?: string | null;
    image_urls: string[] | string;
};

interface RelationshipAddModalProps {
    charactersList: CharaIdNameImg[];
    currentCharacterId?: string;
    initialData?: RelationshipSet | null;
    onClose: () => void;
    onSave: (newRelation: RelationshipSet) => void;
    themeColor?: string;
}

function resolveFirstImageUrl(imageUrls: string[] | string | undefined, fallback = ''): string {
    if (Array.isArray(imageUrls) && imageUrls.length > 0) {
        return imageUrls[0];
    }
    if (typeof imageUrls === 'string' && imageUrls) {
        return imageUrls;
    }
    return fallback;
}

export default function RelationshipAddModal({
    charactersList,
    currentCharacterId,
    initialData,
    onClose,
    onSave,
    themeColor = '#4f46e5',
}: RelationshipAddModalProps) {
    const [mounted, setMounted] = useState(false);

    const isEditing = Boolean(initialData);

    // 編集時かつ targetCharaId がある場合、現在 charactersList に存在するか確認
    const matchedInitialChara = initialData?.targetCharaId
        ? charactersList.find((c) => c.id === initialData.targetCharaId)
        : undefined;

    // 生存中の紐づけキャラを編集中か？（このときだけ変更不可の固定表示にする）
    const isActiveLinkedCharaEditing = isEditing && Boolean(initialData?.targetCharaId) && Boolean(matchedInitialChara);

    useEffect(() => {
        setMounted(true);
    }, []);

    // スクロール位置を固定するロック処理
    useEffect(() => {
        const scrollY = window.scrollY;
        document.body.style.overflow = 'hidden';
        window.scrollTo(0, scrollY);

        return () => {
            document.body.style.overflow = '';
        };
    }, []);

    // 入力用State
    const [modalInput, setModalInput] = useState<RelationshipSet>(
        initialData || {
            targetCharaId: '',
            charaName: '',
            imageUrl: '',
            relationType: [],
            description: '',
            thoughts: '',
        }
    );

    // 検索・名前入力用State
    const [searchTerm, setSearchTerm] = useState(initialData?.charaName || '');
    const [isFocused, setIsFocused] = useState(false);

    const [relationTypeName, setRelationTypeName] = useState(
        initialData?.relationType ? initialData.relationType.join('、') : ''
    );

    // 生存中の紐づけキャラ編集中なら、最新キャラの名前・画像を反映する
    useEffect(() => {
        if (!isActiveLinkedCharaEditing || !matchedInitialChara) return;

        const latestImageUrl = resolveFirstImageUrl(
            matchedInitialChara.image_urls,
            initialData?.imageUrl || ''
        );

        setModalInput((prev) => ({
            ...prev,
            targetCharaId: initialData?.targetCharaId || '',
            charaName: matchedInitialChara.name,
            imageUrl: latestImageUrl,
        }));
        setSearchTerm(matchedInitialChara.name);
    }, [isActiveLinkedCharaEditing, matchedInitialChara, initialData?.targetCharaId, initialData?.imageUrl]);

    // キャラ名検索（自分を除外）
    const normalizedQuery = normalizeText(searchTerm.trim());

    const filteredCharas = charactersList.filter((c) => {
        if (c.id === currentCharacterId) return false;

        const normalizedName = normalizeText(c.name);
        const normalizedKana = normalizeText(c.kana ?? '');

        return (
            normalizedName.includes(normalizedQuery) ||
            normalizedKana.includes(normalizedQuery)
        );
    });

    // キャラが選択されたときの処理（新規追加時のみ利用）
    const handleSelectCharacter = (chara: CharaIdNameImg) => {
        const firstImageUrl = resolveFirstImageUrl(chara.image_urls, '');

        setModalInput((prev) => ({
            ...prev,
            targetCharaId: chara.id,
            charaName: chara.name,
            imageUrl: firstImageUrl,
        }));
        setSearchTerm(chara.name);
        setIsFocused(false);
    };

    // 名前欄の変更処理（新規追加、手入力の編集、削除済みキャラの編集で利用）
    const handleNameChange = (value: string) => {
        if (isActiveLinkedCharaEditing) return;

        setSearchTerm(value);
        setModalInput((prev) => ({
            ...prev,
            charaName: value,
        }));
    };

    // 保存ボタンが押されたときの処理
    const handleSave = () => {
        const enteredName = searchTerm.trim();
        if (!enteredName && !modalInput.charaName) {
            alert('キャラクター名を入力するか、選択してください');
            return;
        }

        const typesArray = relationTypeName
            ? relationTypeName
                .split(/[、,]/)
                .map((s) => s.trim())
                .filter(Boolean)
            : [];

        const finalCharaName = isActiveLinkedCharaEditing
            ? modalInput.charaName || enteredName
            : enteredName || modalInput.charaName;

        onSave({
            ...modalInput,
            charaName: finalCharaName,
            targetCharaId: modalInput.targetCharaId || '',
            imageUrl: modalInput.imageUrl || '',
            relationType: typesArray,
        });
    };

    const displayImage = modalInput.imageUrl || '/no-image.png';

    if (!mounted) return null;

    return createPortal(
        <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            style={{ '--theme-color': themeColor } as React.CSSProperties}
        >
            <div className="bg-white rounded-2xl p-6 w-[850px] max-w-full shadow-2xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
                <h3 className="text-base font-bold text-slate-800">
                    {isEditing ? '関係性の編集' : '関係性の追加'}
                </h3>

                {/* メインの左右2カラムコンテナ */}
                <div className="flex flex-col md:flex-row gap-6 items-stretch">
                    {/* 左側カラム */}
                    <div className="flex flex-row md:flex-col gap-3 md:gap-3 items-stretch w-full md:w-64 shrink-0">
                        {/* 名前 ＆ 関係性名 */}
                        <div className="flex-1 md:flex-none md:w-full flex flex-col justify-between gap-3">
                            {/* 1. キャラ名表示・検索・入力欄 */}
                            <div className="relative">
                                <label className="block text-xs font-bold text-slate-600 mb-1">
                                    {isActiveLinkedCharaEditing
                                        ? 'キャラクター名'
                                        : isEditing
                                            ? 'キャラクター名'
                                            : 'キャラクター名検索'}
                                </label>

                                {isActiveLinkedCharaEditing ? (
                                    <p className="text-sm font-bold text-slate-800 break-words py-1 pl-3">
                                        {modalInput.charaName || searchTerm}
                                    </p>
                                ) : (
                                    <>
                                        <textarea
                                            value={searchTerm}
                                            onChange={(e) => handleNameChange(e.target.value)}
                                            onFocus={() => setIsFocused(true)}
                                            onBlur={() => setTimeout(() => setIsFocused(false), 200)}
                                            placeholder="キャラクター名を検索..."
                                            className="w-full h-16 p-2.5 text-sm border border-slate-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-[var(--theme-color)]/20 focus:border-[var(--theme-color)] bg-slate-50 text-slate-800"
                                        />

                                        {/* 候補ドロップダウン（新規追加時のみ表示） */}
                                        {!isEditing && isFocused && searchTerm.trim() !== '' && (
                                            <ul className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-lg max-h-36 overflow-y-auto mt-1 z-10 shadow-lg">
                                                {filteredCharas.length > 0 ? (
                                                    filteredCharas.map((chara) => (
                                                        <li
                                                            key={chara.id}
                                                            onClick={() => handleSelectCharacter(chara)}
                                                            onMouseDown={(e) => e.preventDefault()}
                                                            className="p-2.5 hover:bg-slate-100 cursor-pointer border-b border-slate-100 flex items-center gap-2 text-sm text-slate-700"
                                                        >
                                                            <span className="truncate">{chara.name}</span>
                                                        </li>
                                                    ))
                                                ) : (
                                                    <li className="p-2.5 text-xs text-slate-400">
                                                        該当するキャラクターがいません
                                                    </li>
                                                )}
                                            </ul>
                                        )}
                                    </>
                                )}
                            </div>

                            {/* 2. 関係性名 */}
                            <div>
                                <label className="block text-xs font-bold text-slate-600 mb-1">関係性名</label>
                                <textarea
                                    value={relationTypeName}
                                    onChange={(e) => setRelationTypeName(e.target.value)}
                                    placeholder="例：幼馴染、ライバルなど"
                                    className="w-full h-16 p-2.5 text-sm border border-slate-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-[var(--theme-color)]/20 focus:border-[var(--theme-color)] bg-slate-50 text-slate-800"
                                />
                            </div>
                        </div>

                        {/* 画像表示 */}
                        <div className="w-40 sm:w-48 md:w-full flex md:flex-col items-stretch">
                            <div className="w-full h-full rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shadow-inner flex items-center justify-center">
                                <img
                                    src={displayImage}
                                    alt="キャラクター画像"
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        </div>
                    </div>

                    {/* 右側カラム：説明 ＆ 心情 ＋ PC時ボタン */}
                    <div className="flex-1 min-w-0 flex flex-col gap-3 justify-between">
                        <div className="flex-1 flex flex-col">
                            <label className="block text-xs font-bold text-slate-600 mb-1">説明</label>
                            <textarea
                                value={modalInput.description}
                                onChange={(e) =>
                                    setModalInput((prev) => ({ ...prev, description: e.target.value }))
                                }
                                placeholder="関係性の詳細な説明..."
                                className="w-full h-44 md:h-full min-h-[140px] p-2.5 text-sm border border-slate-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-[var(--theme-color)]/20 focus:border-[var(--theme-color)] bg-slate-50 text-slate-800"
                            />
                        </div>

                        <div className="flex-1 flex flex-col">
                            <label className="block text-xs font-bold text-slate-600 mb-1">
                                どう思ってるか（心情）
                            </label>
                            <textarea
                                value={modalInput.thoughts}
                                onChange={(e) =>
                                    setModalInput((prev) => ({ ...prev, thoughts: e.target.value }))
                                }
                                placeholder="相手に対してどう思っているか..."
                                className="w-full h-28 md:h-32 p-2.5 text-sm border border-slate-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-[var(--theme-color)]/20 focus:border-[var(--theme-color)] bg-slate-50 text-slate-800"
                            />
                        </div>

                        {/* PC用ボタン群（大きさを w-24 で統一） */}
                        <div className="hidden md:flex justify-end gap-2 pt-2 border-t border-slate-100">
                            <button
                                type="button"
                                onClick={onClose}
                                className="w-24 py-2 text-sm text-center bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors font-medium"
                            >
                                キャンセル
                            </button>
                            <button
                                type="button"
                                onClick={handleSave}
                                className="w-24 py-2 text-sm text-center rounded-lg transition-colors font-medium shadow-sm hover:opacity-90"
                                style={{
                                    backgroundColor: themeColor,
                                    color: getContrastTextColor(themeColor),
                                }}
                            >
                                保存
                            </button>
                        </div>
                    </div>
                </div>

                {/* スマホ用ボタン群（大きさを w-24 で統一） */}
                <div className="flex md:hidden justify-end gap-2 mt-2 pt-3 border-t border-slate-100">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-24 py-2 text-sm text-center bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors font-medium"
                    >
                        キャンセル
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        className="w-24 py-2 text-sm text-center rounded-lg transition-colors font-medium shadow-sm hover:opacity-90"
                        style={{
                            backgroundColor: themeColor,
                            color: getContrastTextColor(themeColor),
                        }}
                    >
                        保存
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}