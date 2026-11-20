// src/app/characters/components/Style_allChara.tsx
// 全キャラ表示用

import { getContrastTextColor } from "./colorPicker";

export const TH_CENTER = "p-3 text-center text-sm font-medium whitespace-nowrap";
// export const TH_LEFT = "p-3 text-left text-sm font-medium whitespace-nowrap";
export const TD_CENTER = "p-3 text-center text-sm text-gray-700 break-words whitespace-nowrap";
export const TD_LEFT = "p-3 text-left text-sm text-black break-words whitespace-nowrap";

// 要素用スタイル
export const ELEMENT_TEXT = (shade: 400 | 500 | 600 | 700 = 500) => {
    const map = {
        400: "text-xs text-gray-400",
        500: "text-xs text-gray-500",
        600: "text-xs text-gray-600",
        700: "text-xs text-gray-700",
    }
    return map[shade] || map[500];
}

export const renderTagList = (items?: string[]) => {
    if (!items || items.length === 0) {
        return <span className={ELEMENT_TEXT(400)}>-</span>;
    }
    return (
        <div className="flex flex-wrap justify-center gap-1 max-w-[160px] mx-auto">
            {items.map((item, idx) => (
                <span key={idx} className={`${ELEMENT_TEXT(700)} bg-gray-100 px-2 py-0.5 rounded-full whitespace-nowrap`}>
                    {item}
                </span>
            ))}
        </div>
    );
};

export const renderColorBadge = (label: string, bgColor: string, isMono = false) => {
    const textColor = getContrastTextColor(bgColor);
    return (
        <span
            className={`text-xs px-2.5 py-1 rounded-md border border-black/10 shadow-sm inline-block font-medium whitespace-nowrap ${isMono ? "font-mono" : ""}`}
            style={{
                backgroundColor: bgColor,
                color: textColor,
            }}
        >
            {label}
        </span>
    );
};

// ツールバーのモーダル系
export const CHARACTER_UI_COLORS = {
    // アクセント（blue系）
    accentBg: "bg-blue-600",
    accentBgHover: "hover:bg-blue-700",
    accentText: "text-blue-600",
    accentTextHover: "hover:text-blue-800",
    accentRing: "ring-2 ring-blue-600",
    accentFocusRing: "focus-within:ring-2 focus-within:ring-blue-200",
    accentCheckbox: "text-blue-600",
    accentDot: "text-blue-500",
    badgeActive: "bg-blue-500 text-white",

    // 選択・ハイライト・タグ・ボタン（blue系）
    selectedCardBorder: "border-blue-400",
    selectedRowSoft: "bg-blue-50/70 font-semibold text-blue-900",
    selectedItemSoft: "bg-blue-50/60 text-black font-medium",
    accentSoftBtn: "bg-blue-50 border-blue-400 text-blue-700 hover:bg-blue-100",
    accentSoftAction: "bg-blue-50 text-blue-600 hover:bg-blue-100",
    tagAll: "bg-blue-50 text-blue-700 border-blue-200",

    // チェックボックス枠（未選択・一部選択）
    uncheckedBox: "border border-gray-300 bg-white",
    uncheckedStrongBox: "border border-gray-400 bg-white",
    partialCheckBox: "bg-blue-100 text-blue-700 border border-blue-400",

    // ニュートラル（gray系）
    surfaceWhite: "bg-white",
    surfaceSubtle: "bg-gray-50",
    surfaceAccordion: "bg-gray-50/70",
    surfaceSoftHover: "hover:bg-gray-50/70",
    tagDefault: "bg-gray-100 text-gray-800 border-gray-200",
    tagOverflow: "bg-gray-200 text-gray-700",
    textPrimary: "text-gray-800",
    textSecondary: "text-gray-700",
    textMuted: "text-gray-500",
    textSubtle: "text-gray-400",
    borderLine: "border-gray-300",
    borderSubtle: "border-gray-200",
    borderSoft: "border-gray-100",
    hoverSubtle: "hover:bg-gray-200",
    hoverLight: "hover:bg-gray-100",
    hoverSoft: "hover:bg-gray-50",
    rowHover: "hover:bg-gray-50/90",

    // リセットボタン（red系）
    resetBtn: "border-red-200 bg-red-50 text-red-700 hover:bg-red-100",
} as const;