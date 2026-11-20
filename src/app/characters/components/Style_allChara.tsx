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
