// src/app/characters/components/ColorPicker.tsx

import React, { useState, useEffect } from 'react';
import { COLOR_MAP } from '@/app/types/colorMap';
import CustomColorPanel from './CustomColorPanel';

interface ColorPickerProps {
    initialColor: string;
    initialCategory?: string;
    onColorChange: (color: string) => void;
    onCategoryChange?: (category: string) => void;
    readonly?: boolean;
}

// 背景色（#ffffffなど）の明るさを判定して、最適な文字色（#000000 または #ffffff）を返す関数
export const getContrastTextColor = (hex: string) => {
    const cleanHex = hex.replace('#', '');
    if (cleanHex.length !== 6) return '#000000'; // エラー防止のデフォルト

    const r = parseInt(cleanHex.substring(0, 2), 16);
    const g = parseInt(cleanHex.substring(2, 4), 16);
    const b = parseInt(cleanHex.substring(4, 6), 16);

    // YIQ輝度方程式による計算
    const yiq = (r * 299 + g * 587 + b * 114) / 1000;

    // 128を境界にして白か黒を返す
    return yiq >= 128 ? '#000000' : '#ffffff';
};

export default function ColorPicker({
    initialColor,
    initialCategory,
    onColorChange,
    onCategoryChange,
    readonly = false
}: ColorPickerProps) {
    const [theme_color, setTheme_color] = useState<string>(initialColor); // 初期値
    const [isOpen, setIsOpen] = useState<boolean>(false);

    // 手動で上書きされた分類を保持するステート（nullなら自動判定に従う）
    const [manualCategory, setManualCategory] = useState<string | null>(initialCategory || null);

    useEffect(() => {
        setTheme_color(initialColor);
    }, [initialColor]);

    useEffect(() => {
        if (initialCategory) {
            setManualCategory(initialCategory);
        }
    }, [initialCategory]);

    useEffect(() => {
        if (readonly) {
            setIsOpen(false);
        }
    }, [readonly]);

    const handleColorSelect = (newColor: string) => {
        if (readonly) return;
        setTheme_color(newColor);

        // 色を変えたときは、自動判定された分類を親に伝える
        const autoCat = classifyColor(newColor);
        setManualCategory(null);
        onColorChange(newColor);
        if (onCategoryChange) onCategoryChange(autoCat);
    };

    // ドロップダウンで手動変更されたとき
    const handleCategorySelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newCat = e.target.value;
        setManualCategory(newCat);
        if (onCategoryChange) {
            onCategoryChange(newCat); // 親の保存用ステートを更新
        }
    };

    // 判定された文字色を取得
    const textColor = getContrastTextColor(initialColor);

    // 自動判定の分類と、手動上書きを切り替えるロジック
    const autoCategory = classifyColor(initialColor);
    const colorName = manualCategory !== null ? manualCategory : autoCategory;

    // その分類に対応する代表カラーコードを取得（無ければデフォルト）
    const representativeColor = COLOR_MAP[colorName] || '#ffffff';

    return (
        /* ★ flex-wrap を入れて、狭くなったら自動で2段に折り返すように変更 */
        <div className="relative flex flex-wrap items-center gap-3 w-full">
            {/* 背景色を選択色にし、文字色を自動切り替えするボタン（flex-1 で余白に合わせて伸縮） */}
            <div
                onClick={() => !readonly && setIsOpen((prev) => !prev)}
                className={`flex items-center justify-between px-4 py-2.5 flex-1 min-w-[120px] rounded-xl shadow-sm border border-gray-300/40 transition-all ${readonly ? 'cursor-default' : 'cursor-pointer hover:opacity-90'
                    }`}
                style={{
                    backgroundColor: initialColor, // 背景を選択色に
                    color: textColor,              // 文字色を自動調整
                }}
            >
                <span className="text-[11px] font-mono font-medium">
                    {initialColor}
                </span>
            </div>

            {/* オリジナルカラーピッカーパネル（四角 SV エリア + 丸い色相バー） */}
            {!readonly && isOpen && (
                <CustomColorPanel
                    color={initialColor || theme_color}
                    onChange={handleColorSelect}
                    onClose={() => setIsOpen(false)}
                />
            )}

            {/* 色分類（readonly時は固定幅、編集時は flex-1 でバランスよく配置） */}
            {readonly ? (
                <div
                    className="px-3 py-2.5 rounded-lg text-[11px] font-medium shadow-sm border border-gray-300/40 text-center min-w-[90px]"
                    style={{
                        backgroundColor: representativeColor,
                        color: getContrastTextColor(representativeColor),
                    }}
                >
                    {colorName}
                </div>
            ) : (
                <select
                    value={colorName}
                    onChange={handleCategorySelect}
                    className="px-3 py-2.5 rounded-lg text-xs font-medium shadow-sm border border-gray-300/40 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-400 flex-1 min-w-[110px]"
                    style={{
                        backgroundColor: representativeColor,
                        color: getContrastTextColor(representativeColor),
                    }}
                >
                    {/* COLOR_MAP のキーをすべて選択肢として展開 */}
                    {Object.keys(COLOR_MAP).map((cat) => (
                        <option key={cat} value={cat} style={{ backgroundColor: '#ffffff', color: '#000000' }}>
                            {cat}
                        </option>
                    ))}
                </select>
            )}
        </div>
    );
};

// HEXコードから大まかな色名を判定する関数
export function classifyColor(hex: string): string {
    const cleanHex = hex.replace('#', '');
    if (cleanHex.length !== 6) return 'その他';

    const r = parseInt(cleanHex.substring(0, 2), 16) / 255;
    const g = parseInt(cleanHex.substring(2, 4), 16) / 255;
    const b = parseInt(cleanHex.substring(4, 6), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;

    // 明度 (Lightness) と 彩度 (Saturation) と 色相 (Hue) の計算
    const l = (max + min) / 2;
    const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));

    let h = 0;
    if (delta !== 0) {
        if (max === r) h = ((g - b) / delta) % 6;
        else if (max === g) h = (b - r) / delta + 2;
        else h = (r - g) / delta + 4;
        h = Math.round(h * 60);
        if (h < 0) h += 360;
    }

    // 1. 白・黒・グレーの判定
    if (l < 0.25) return '黒';
    if (l > 0.85) return '白';
    if (s < 0.15) return '灰・銀';

    // 2. 茶色の判定（オレンジ・黄色の領域で暗めのもの）
    if ((h >= 10 && h < 45) && l < 0.45) return '茶色';

    // 3. 色相（Hue）による大まかな分類
    if (h >= 345 || h < 15) return '赤';
    if (h >= 15 && h < 40) return 'オレンジ';
    if (h >= 40 && h < 70) return '黄・金';
    if (h >= 70 && h < 150) {
        // 黄緑と緑の境界
        return h < 95 ? '黄緑' : '緑';
    }
    if (h >= 150 && h < 195) return '水色';
    if (h >= 195 && h < 260) return '青';
    if (h >= 260 && h < 320) return '紫';
    if (h >= 320 && h < 345) return 'ピンク';

    return 'その他';
};