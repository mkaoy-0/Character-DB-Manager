// 関係性

'use client'

import React, { useState } from "react";
import { RelationshipSet } from "@/app/types/characters";
import { useCharaEdit } from "../hooks/useCharaEdit";


type CharaIdNameImg = {
    id: string;
    name: string;
    image_urls: string;
}

interface RelationshipAddModalProps {
    charactersList: CharaIdNameImg[];
    onAdd: (newRelation: RelationshipSet) => void;
}


export default function RelationshipAddModal({ charactersList, onAdd }: RelationshipAddModalProps) {
    const [isModalOpen, setIsModalOpen] = useState(false);

    // 入力用State
    const [modalInput, setModalInput] = useState<RelationshipSet>({
        targetCharaId: '',
        charaName: '',
        imageUrl: '',
        relationType: [],
        description: '',
        thoughts: '',
    });

    // 検索UI用State
    const [searchTerm, setSearchTerm] = useState('');
    const [isFocused, setIsFocused] = useState(false);
    const [relationTypeName, setRelationTypeName] = useState('');

    // キャラ名でフィルタリング
    const filteredCharas = charactersList.filter(c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // キャラが選択されたときの処理
    const handleSelectCharacter = (chara: CharaIdNameImg) => {
        // 画像URLの0番目を取る
        const firstImageUrl = Array.isArray(chara.image_urls) && chara.image_urls.length > 0
            ? chara.image_urls[0]
            : '';

        setModalInput(prev => ({
            ...prev,
            targetCharaId: chara.id,
            charaName: chara.name,
            imageUrl: firstImageUrl,
        }));
        setSearchTerm(chara.name); // 検索窓に選んだキャラ名を表示
        setIsFocused(false);
    };

    // 保存ボタンが押されたときの処理
    const handleSave = () => {
        if (!modalInput.targetCharaId) {
            alert('対象キャラを選択してください');
            return;
        }

        onAdd({
            ...modalInput,
            relationType: relationTypeName ? [relationTypeName] : []
        });

        setIsModalOpen(false);
    };

    // 画像がない場合や未選択時は public/no-image.png を表示
    const displayImage = modalInput.imageUrl || '/no-image.png';

    return (
        <div>
            {/* 追加ボタン */}
            <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium shadow-sm"
            >
                + 関係性を追加
            </button>

            {/* モーダル本体 */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-[750px] max-w-full shadow-2xl flex flex-col md:flex-row gap-6">
                        
                        {/* 左側：大きく画像表示（サイズ固定 w-40 h-40） */}
                        <div className="flex flex-col items-center justify-center shrink-0">
                            <div className="w-40 h-40 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shadow-inner flex items-center justify-center">
                                <img
                                    src={displayImage}
                                    alt="キャラクター画像"
                                    className="w-full h-full object-cover"
                                />
                            </div>
                            <span className="text-xs text-slate-500 mt-2 font-medium max-w-[160px] truncate text-center">
                                {modalInput.charaName || '未選択'}
                            </span>
                        </div>

                        {/* 右側：4つのテキストエリアを縦に並べる */}
                        <div className="flex-1 flex flex-col gap-3">
                            <h3 className="text-lg font-bold text-slate-800">関係性の追加</h3>

                            {/* 1. キャラ名検索欄 */}
                            <div className="relative">
                                <label className="block text-xs font-bold text-slate-600 mb-1">キャラクター名検索</label>
                                <textarea
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    onFocus={() => setIsFocused(true)}
                                    onBlur={() => setTimeout(() => setIsFocused(false), 200)}
                                    placeholder="キャラクター名を検索して選択..."
                                    className="w-full h-11 p-2 text-sm border border-slate-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50"
                                />

                                {/* 候補ドロップダウン */}
                                {isFocused && searchTerm.trim() !== '' && (
                                    <ul className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-lg max-h-36 overflow-y-auto mt-1 z-10 shadow-lg">
                                        {filteredCharas.length > 0 ? (
                                            filteredCharas.map((chara) => {
                                                const charaImg = Array.isArray(chara.image_urls) ? chara.image_urls[0] : chara.image_urls;
                                                return (
                                                    <li
                                                        key={chara.id}
                                                        onClick={() => handleSelectCharacter(chara)}
                                                        onMouseDown={(e) => e.preventDefault()}
                                                        className="p-2.5 hover:bg-indigo-50 cursor-pointer border-b border-slate-100 flex items-center gap-2 text-sm text-slate-700"
                                                    >
                                                        <img 
                                                            src={charaImg || '/no-image.png'} 
                                                            alt="" 
                                                            className="w-6 h-6 rounded-full object-cover bg-slate-100" 
                                                        />
                                                        <span>{chara.name}</span>
                                                    </li>
                                                );
                                            })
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
                                    placeholder="例：幼馴染、ライバル、主従など"
                                    className="w-full h-11 p-2 text-sm border border-slate-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50"
                                />
                            </div>

                            {/* 3. 説明 */}
                            <div>
                                <label className="block text-xs font-bold text-slate-600 mb-1">説明</label>
                                <textarea
                                    value={modalInput.description}
                                    onChange={(e) => setModalInput(prev => ({ ...prev, description: e.target.value }))}
                                    placeholder="関係性の詳細な説明..."
                                    className="w-full h-14 p-2 text-sm border border-slate-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50"
                                />
                            </div>

                            {/* 4. どう思ってるか */}
                            <div>
                                <label className="block text-xs font-bold text-slate-600 mb-1">どう思ってるか（心情）</label>
                                <textarea
                                    value={modalInput.thoughts}
                                    onChange={(e) => setModalInput(prev => ({ ...prev, thoughts: e.target.value }))}
                                    placeholder="相手に対してどう思っているか..."
                                    className="w-full h-14 p-2 text-sm border border-slate-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50"
                                />
                            </div>

                            {/* ボタン類 */}
                            <div className="flex justify-end gap-2 mt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-4 py-2 text-sm bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors font-medium"
                                >
                                    キャンセル
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSave}
                                    className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium shadow-sm"
                                >
                                    保存
                                </button>
                            </div>
                        </div>

                    </div>
                </div>
            )}
        </div>
    );
}