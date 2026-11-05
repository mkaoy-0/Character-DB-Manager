import React, { useState, useRef } from 'react';

const COLOR_MAP: Record<string, string> = {
  '赤': '#ff4d4d',
  'オレンジ': '#ff8c00',
  '黄': '#ffd700',
  '黄緑': '#a5ce52',
  '緑': '#2e8b57',
  '水色': '#62c1e0',
  '青': '#3e5fc4',
  '紫': '#8b47cb',
  'ピンク': '#f07ab7', // お好みのピンク
  '茶色': '#8b4513',
  '白': '#a1b2c8',     // 白は背景だと見えにくいので少しグレー味にしてもOK
  '黒': '#333333',
  '灰色': '#686868',
  'その他': '#a0aec0',
};

interface ColorPickerProps {
    initialColor: string;
    onColorChange: (color: string) => void;
}

export default function ColorPicker({ initialColor, onColorChange }: ColorPickerProps) {
    const [theme_color, setTheme_color] = useState<string>(initialColor); // 初期値
    const inputRef = useRef<HTMLInputElement>(null);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setTheme_color(e.target.value); // e.target.value に #ffffff 形式の16進数が取得される
        onColorChange(e.target.value);
    };

    // 背景色（#ffffffなど）の明るさを判定して、最適な文字色（#000000 または #ffffff）を返す関数
    const getContrastTextColor = (hex: string) => {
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

    // 判定された文字色を取得
    const textColor = getContrastTextColor(initialColor);

    // 分類色
    const colorName = classifyColor(initialColor);
    // その分類に対応する代表カラーコードを取得（無ければデフォルト）
    const representativeColor = COLOR_MAP[colorName] || '#5d636b';

    return (
        <div className="flex items-center gap-4">
            {/* 隠しカラーピッカー */}
            <input
                ref={inputRef}
                type="color"
                value={initialColor}
                onChange={handleChange}
                className="hidden"
            />

            {/* 背景色を選択色にし、文字色を自動切り替えする横長ボタン */}
            <div
                onClick={() => inputRef.current?.click()}
                className="flex items-center justify-between px-4 py-2.5 w-48 rounded-xl shadow-sm cursor-pointer transition-all border border-gray-300/40 hover:opacity-90"
                style={{
                    backgroundColor: initialColor, // 背景を選択色に
                    color: textColor,              // 文字色を自動調整
                }}
            >
                <span className="text-sm font-mono font-medium">
                    {initialColor}
                </span>

                
            </div>
            {/* 色分類 */}
                <div   
                    style={{color: representativeColor}}
                >
                    {colorName}
                </div>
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