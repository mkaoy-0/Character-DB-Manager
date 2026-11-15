// components/RelationshipAddModal.tsx
'use client';

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { RelationshipSet } from "@/app/types/characters";
import { getContrastTextColor } from "./colorPicker";


type CharaIdNameImg = {
    id: string;
    name: string;
    image_urls: string;
}

interface RelationshipAddModalProps {
    charactersList: CharaIdNameImg[];
    currentCharacterId?: string;
    initialData?: RelationshipSet | null;
    onClose: () => void;
    onSave: (newRelation: RelationshipSet) => void;
    themeColor?: string;
}

export default function RelationshipAddModal({
    charactersList,
    currentCharacterId,
    initialData,
    onClose,
    onSave,
    themeColor = '#4f46e5'
}: RelationshipAddModalProps) {
    const [mounted, setMounted] = useState(false);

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

    // 検索UI用State
    const [searchTerm, setSearchTerm] = useState(initialData?.charaName || '');
    const [isFocused, setIsFocused] = useState(false);
    
    const [relationTypeName, setRelationTypeName] = useState(
        initialData?.relationType ? initialData.relationType.join('、') : ''
    );

    // キャラ名検索（自分を除外）
    const filteredCharas = charactersList.filter(c =>
        c.id !== currentCharacterId &&
        c.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // キャラが選択されたときの処理
    const handleSelectCharacter = (chara: CharaIdNameImg) => {
        const firstImageUrl = Array.isArray(chara.image_urls) && chara.image_urls.length > 0
            ? chara.image_urls[0]
            : '';

        setModalInput(prev => ({
            ...prev,
            targetCharaId: chara.id,
            charaName: chara.name,
            imageUrl: firstImageUrl,
        }));
        setSearchTerm(chara.name);
        setIsFocused(false);
    };

    // 保存ボタンが押されたときの処理
    const handleSave = () => {
        const enteredName = searchTerm.trim();
        if (!enteredName && !modalInput.charaName) {
            alert('キャラクター名を入力するか、選択してください');
            return;
        }

        const typesArray = relationTypeName
            ? relationTypeName.split(/[、,]/).map(s => s.trim()).filter(Boolean)
            : [];

        const finalCharaName = modalInput.charaName || enteredName;

        onSave({
            ...modalInput,
            charaName: finalCharaName,
            targetCharaId: modalInput.targetCharaId || '',
            imageUrl: modalInput.imageUrl || '',
            relationType: typesArray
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

                <h3 className="text-base font-bold text-slate-800">関係性の追加</h3>

                {/* メインの左右2カラムコンテナ */}
                <div className="flex flex-col md:flex-row gap-6 items-stretch">

                    {/* 左側カラム */}
                    <div className="flex flex-row md:flex-col gap-3 md:gap-3 items-stretch w-full md:w-64 shrink-0">
                        
                        {/* 名前 ＆ 関係性名 */}
                        <div className="flex-1 md:flex-none md:w-full flex flex-col justify-between gap-3">
                            {/* 1. キャラ名検索欄 */}
                            <div className="relative">
                                <label className="block text-xs font-bold text-slate-600 mb-1">キャラクター名検索</label>
                                <textarea
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    onFocus={() => setIsFocused(true)}
                                    onBlur={() => setTimeout(() => setIsFocused(false), 200)}
                                    placeholder="キャラクター名を検索..."
                                    className="w-full h-16 p-2.5 text-sm border border-slate-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-[var(--theme-color)]/20 focus:border-[var(--theme-color)] bg-slate-50 text-slate-800"
                                />

                                {/* 候補ドロップダウン */}
                                {isFocused && searchTerm.trim() !== '' && (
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
                                            <li className="p-2.5 text-xs text-slate-400">該当するキャラクターがいません</li>
                                        )}
                                    </ul>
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
                                onChange={(e) => setModalInput(prev => ({ ...prev, description: e.target.value }))}
                                placeholder="関係性の詳細な説明..."
                                className="w-full h-44 md:h-full min-h-[140px] p-2.5 text-sm border border-slate-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-[var(--theme-color)]/20 focus:border-[var(--theme-color)] bg-slate-50 text-slate-800"
                            />
                        </div>

                        <div className="flex-1 flex flex-col">
                            <label className="block text-xs font-bold text-slate-600 mb-1">どう思ってるか（心情）</label>
                            <textarea
                                value={modalInput.thoughts}
                                onChange={(e) => setModalInput(prev => ({ ...prev, thoughts: e.target.value }))}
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