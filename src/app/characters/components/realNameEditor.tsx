'use client';

import React, { useState } from 'react';
import * as styleDesign from "@/app/characters/components/styleDesign"

interface RealNameEditorProps {
    initialRealName: string;
    initialRealNameKana: string;
    onRealNameChange: (realName: string) => void;
    onRealNameKanaChange: (realNameKana: string) => void;
    autoResizeRef?: any;
    label?: string; // 項目のラベル（デフォルトは「本名」）
}

export default function RealNameEditor({
    initialRealName,
    initialRealNameKana,
    onRealNameChange,
    onRealNameKanaChange,
    autoResizeRef,
    label = "本名",
}: RealNameEditorProps) {
    const hasSpace = (str: string) => Boolean(str && (str.includes('　') || str.includes(' ')));
    const splitName = (str: string) => (str ? str.split(/[ 　]+/) : ['', '']);

    const [isJapaneseName, setIsJapaneseName] = useState(() => hasSpace(initialRealName));

    const initialParts = splitName(initialRealName);
    const [familyName, setFamilyName] = useState(initialParts[0] || initialRealName || '');
    const [givenName, setGivenName] = useState(initialParts[1] || '');

    const initialKanaParts = splitName(initialRealNameKana);
    const [familyNameKana, setFamilyNameKana] = useState(initialKanaParts[0] || initialRealNameKana || '');
    const [givenNameKana, setGivenNameKana] = useState(initialKanaParts[1] || '');

    const [singleName, setSingleName] = useState(initialRealName || '');
    const [singleKana, setSingleKana] = useState(initialRealNameKana || '');

    const buildName = (jpn: boolean, f: string, g: string, s: string) => {
        return jpn ? (g.trim() ? `${f.trim()}　${g.trim()}` : f.trim()) : s;
    };

    const handleResizeChange = (
        e: React.ChangeEvent<HTMLTextAreaElement>,
        setter: (val: string) => void,
        callback: (val: string) => void
    ) => {
        const val = e.target.value;
        setter(val);
        callback(val);

        e.target.style.height = 'auto';
        e.target.style.height = `${e.target.scrollHeight}px`;
    };

    const handleToggle = () => {
        const nextJpn = !isJapaneseName;
        setIsJapaneseName(nextJpn);

        if (nextJpn) {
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
            const combinedName = givenName.trim() ? `${familyName.trim()} ${givenName.trim()}` : familyName.trim();
            const combinedKana = givenNameKana.trim() ? `${familyNameKana.trim()} ${givenNameKana.trim()}` : familyNameKana.trim();
            setSingleName(combinedName);
            setSingleKana(combinedKana);

            onRealNameChange(combinedName);
            onRealNameKanaChange(combinedKana);
        }
    };

    return (
        <div className="space-y-4">
            {/* --- メイン項目（本名 or 表示名など） --- */}
            <div className={styleDesign.profileRowStyle}>
                <div className="flex flex-col justify-between">
                    <span className={styleDesign.profileLabelStyle}>{label}</span>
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
                        <textarea
                            value={familyName}
                            onChange={(e) => handleResizeChange(e, setFamilyName, (val) => onRealNameChange(buildName(true, val, givenName, '')))}
                            rows={1}
                            className={`${styleDesign.profileInputStyle} overflow-hidden resize-none`}
                            placeholder="姓"
                            ref={autoResizeRef}
                        />
                        <textarea
                            value={givenName}
                            onChange={(e) => handleResizeChange(e, setGivenName, (val) => onRealNameChange(buildName(true, familyName, val, '')))}
                            rows={1}
                            className={`${styleDesign.profileInputStyle} overflow-hidden resize-none`}
                            placeholder="名"
                            ref={autoResizeRef}
                        />
                    </div>
                ) : (
                    <textarea
                        value={singleName}
                        onChange={(e) => handleResizeChange(e, setSingleName, onRealNameChange)}
                        rows={1}
                        className={`${styleDesign.profileInputStyle} mt-2 overflow-hidden resize-none`}
                        placeholder={`${label}を入力`}
                        ref={autoResizeRef}
                    />
                )}
            </div>

            {/* --- フリガナ --- */}
            <div className={styleDesign.profileRowStyle}>
                <span className={styleDesign.profileLabelStyle}>ふりがな</span>
                {isJapaneseName ? (
                    <div className="grid grid-cols-2 gap-2 mt-2">
                        <textarea
                            value={familyNameKana}
                            onChange={(e) => handleResizeChange(e, setFamilyNameKana, (val) => onRealNameKanaChange(buildName(true, val, givenNameKana, '')))}
                            rows={1}
                            className={`${styleDesign.profileInputStyle} text-xs text-gray-500 overflow-hidden resize-none`}
                            placeholder="せい"
                            ref={autoResizeRef}
                        />
                        <textarea
                            value={givenNameKana}
                            onChange={(e) => handleResizeChange(e, setGivenNameKana, (val) => onRealNameKanaChange(buildName(true, familyNameKana, val, '')))}
                            rows={1}
                            className={`${styleDesign.profileInputStyle} text-xs text-gray-500 overflow-hidden resize-none`}
                            placeholder="めい"
                            ref={autoResizeRef}
                        />
                    </div>
                ) : (
                    <textarea
                        value={singleKana}
                        onChange={(e) => handleResizeChange(e, setSingleKana, onRealNameKanaChange)}
                        rows={1}
                        className={`${styleDesign.profileInputStyle} text-xs text-gray-500 mt-2 overflow-hidden resize-none`}
                        placeholder="ふりがなを入力"
                        ref={autoResizeRef}
                    />
                )}
            </div>
        </div>
    );
}