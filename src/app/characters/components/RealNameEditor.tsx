// src/app/characters/components/RealNameEditor.tsx

'use client';

import React, { useState } from 'react';
import {
    AutoResizeTextarea,
    profileRowStyle,
    profileLabelStyle,
    profileInputStyle,
} from "@/app/components/StyleDesign";

interface RealNameEditorProps {
    initialRealName: string;
    initialRealNameKana: string;
    onRealNameChange: (realName: string) => void;
    onRealNameKanaChange: (realNameKana: string) => void;
    label?: string; // 項目のラベル（デフォルトは「本名」）
}

export default function RealNameEditor({
    initialRealName,
    initialRealNameKana,
    onRealNameChange,
    onRealNameKanaChange,
    label = "本名",
}: RealNameEditorProps) {
    // 半角スペースまたは全角スペース（　）が含まれているか判定
    const hasSpace = (str: string) => Boolean(str && (str.includes(' ') || str.includes('　')));
    // 連続する半角/全角スペース（　）で分割し、姓・名（またはせい・めい）の2枠に分ける
    const splitName = (str: string) => (str ? str.split(/[ 　]+/) : ['', '']);

    // スペース区切りがあれば「日本名（2枠）」、なければ「その他（1枠）」を初期表示にする
    const [isJapaneseName, setIsJapaneseName] = useState(() => hasSpace(initialRealName));

    const initialParts = splitName(initialRealName);
    const [familyName, setFamilyName] = useState(initialParts[0] || initialRealName || '');
    const [givenName, setGivenName] = useState(initialParts[1] || '');

    const initialKanaParts = splitName(initialRealNameKana);
    const [familyNameKana, setFamilyNameKana] = useState(initialKanaParts[0] || initialRealNameKana || '');
    const [givenNameKana, setGivenNameKana] = useState(initialKanaParts[1] || '');

    const [singleName, setSingleName] = useState(initialRealName || '');
    const [singleKana, setSingleKana] = useState(initialRealNameKana || '');

    // 日本名モード時は2枠を全角スペース（　）で結合、その他モード時は単一文字列をそのまま返す
    const buildName = (jpn: boolean, f: string, g: string, s: string) => {
        return jpn ? (g.trim() ? `${f.trim()}　${g.trim()}` : f.trim()) : s;
    };

    const handleValueChange = (
        e: React.ChangeEvent<HTMLTextAreaElement>,
        setter: (val: string) => void,
        callback: (val: string) => void
    ) => {
        const val = e.target.value;
        setter(val);
        callback(val);
    };

    const handleToggle = () => {
        const nextJpn = !isJapaneseName;
        setIsJapaneseName(nextJpn);

        if (nextJpn) {
            // 1枠 → 2枠へ切り替え：スペース区切りで姓・名に分解して反映
            const parts = splitName(singleName);
            const f = parts[0] || singleName;
            const g = parts[1] || '';
            setFamilyName(f);
            setGivenName(g);

            const kanaParts = splitName(singleKana);
            const fk = kanaParts[0] || singleKana;
            const gk = kanaParts[1] || '';
            setFamilyNameKana(fk);
            setGivenNameKana(gk);

            onRealNameChange(buildName(true, f, g, ''));
            onRealNameKanaChange(buildName(true, fk, gk, ''));
        } else {
            // 2枠 → 1枠へ切り替え：全角スペース（　）で連結して単一欄へ反映
            const combinedName = givenName.trim() ? `${familyName.trim()}　${givenName.trim()}` : familyName.trim();
            const combinedKana = givenNameKana.trim() ? `${familyNameKana.trim()}　${givenNameKana.trim()}` : familyNameKana.trim();
            setSingleName(combinedName);
            setSingleKana(combinedKana);

            onRealNameChange(combinedName);
            onRealNameKanaChange(combinedKana);
        }
    };

    return (
        <div className="space-y-4">
            {/* --- メイン項目（本名 or 表示名など） --- */}
            <div className={profileRowStyle}>
                <div className="flex flex-col justify-between">
                    <span className={profileLabelStyle}>{label}</span>
                    <button
                        type="button"
                        onClick={handleToggle}
                        className="text-[10px] text-slate-500 px-5.5 py-0.5 mt-1 rounded border border-gray-300 bg-gray-50 hover:bg-gray-100 transition shadow-sm font-medium self-start"
                    >
                        {isJapaneseName ? "日本名" : "その他"}
                    </button>
                </div>

                {isJapaneseName ? (
                    <div className="grid grid-cols-2 gap-2 mt-2">
                        {/* 姓・名の変更時は buildName 経由で全角スペース（　）結合値を親へ通知 */}
                        <AutoResizeTextarea
                            value={familyName}
                            onChange={(e) => handleValueChange(e, setFamilyName, (val) => onRealNameChange(buildName(true, val, givenName, '')))}
                            customClassName={`${profileInputStyle} overflow-hidden resize-none`}
                            placeholder="姓"
                        />
                        <AutoResizeTextarea
                            value={givenName}
                            onChange={(e) => handleValueChange(e, setGivenName, (val) => onRealNameChange(buildName(true, familyName, val, '')))}
                            customClassName={`${profileInputStyle} overflow-hidden resize-none`}
                            placeholder="名"
                        />
                    </div>
                ) : (
                    <AutoResizeTextarea
                        value={singleName}
                        onChange={(e) => handleValueChange(e, setSingleName, onRealNameChange)}
                        customClassName={`${profileInputStyle} mt-2 overflow-hidden resize-none`}
                        placeholder={`${label}を入力`}
                    />
                )}
            </div>

            {/* --- フリガナ --- */}
            <div className={profileRowStyle}>
                <span className={profileLabelStyle}>ふりがな</span>
                {isJapaneseName ? (
                    <div className="grid grid-cols-2 gap-2 mt-2">
                        <AutoResizeTextarea
                            value={familyNameKana}
                            onChange={(e) => handleValueChange(e, setFamilyNameKana, (val) => onRealNameKanaChange(buildName(true, val, givenNameKana, '')))}
                            customClassName={`${profileInputStyle} text-xs text-gray-500 overflow-hidden resize-none`}
                            placeholder="せい"
                        />
                        <AutoResizeTextarea
                            value={givenNameKana}
                            onChange={(e) => handleValueChange(e, setGivenNameKana, (val) => onRealNameKanaChange(buildName(true, familyNameKana, val, '')))}
                            customClassName={`${profileInputStyle} text-xs text-gray-500 overflow-hidden resize-none`}
                            placeholder="めい"
                        />
                    </div>
                ) : (
                    <AutoResizeTextarea
                        value={singleKana}
                        onChange={(e) => handleValueChange(e, setSingleKana, onRealNameKanaChange)}
                        customClassName={`${profileInputStyle} text-xs text-gray-500 mt-2 overflow-hidden resize-none`}
                        placeholder="ふりがなを入力"
                    />
                )}
            </div>
        </div>
    );
}
