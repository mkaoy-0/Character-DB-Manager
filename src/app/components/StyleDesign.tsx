// src/app/components/StyleDesign.tsx

// ==============================
// CSS & スタイル定義ファイル
// ==============================
import React from 'react';
import { useState, useEffect, useRef, type ReactNode } from 'react';
import { getContrastTextColor } from "../characters/components/ColorPicker";


// ベースカラー（作品側のテーマ色など）
export const BASE_COLOR = {
    bgColor: "#303338", // slate-800
    textColor: "#ffffff", // 白
}

// 左側の長方形の装飾
export const squareDecoration = (className?: string, style?: React.CSSProperties) => {
    return (
        <div className={`shrink-0 ${className || 'w-1.5 bg-slate-400'}`} style={style}></div>
    );
}

// 見出し
type HeadingStyleOptions = {
    isHiddenForPublic?: boolean;
    badgeText?: string;
};

// 見出し（既存のまま 3 引数で呼べばバッジなし、必要時だけ第 4 引数で非公開バッジを同列配置）
export const headingStyle = (
    text: string,
    color?: string,
    style?: React.CSSProperties,
    options?: HeadingStyleOptions
) => {
    const showHiddenBadge = Boolean(options?.isHiddenForPublic);

    return (
        <div
            className={`flex gap-3 m-4 ml-2 ${showHiddenBadge ? 'items-center flex-wrap' : 'items-stretch'
                }`}
        >
            {squareDecoration(
                `self-stretch w-1.5 ${style ? '' : (color || 'bg-slate-800')}`,
                style
            )}
            <h2
                className={`text-lg font-bold ${color ? `text-${color.replace('bg-', '')}` : 'text-slate-800'
                    }`}
            >
                {text}
            </h2>
            {showHiddenBadge && hiddenBadge(options?.badgeText)}
        </div>
    );
};


// 基本情報の表のスタイル
export const mainImageStyle = "w-full h-full overflow-hidden";
export const profileBlockStyle = "max-w-md p-4 flex flex-col gap-6 mx-4";
export const profileRowStyle = "flex items-center gap-5 md:gap-14";
export const profileLabelStyle = "w-24 font-semibold text-gray-500 text-sm shrink-0";
export const profilePStyle = "w-full px-1 text-gray-600";

// テキストエリア
export const profileInputStyle = "w-full bg-transparent resize-none overflow-hidden focus:outline-none px-2.5 py-1.5 rounded-lg border border-gray-300 focus:border-[var(--theme-color)] focus:ring-2 focus:ring-[var(--theme-color)]/20 leading-tight text-gray-600 [word-break:break-word]";
export const profileInputStyle_long = "w-full bg-transparent resize-none overflow-hidden focus:outline-none pl-3 py-1 leading-tight text-gray-600 [word-break:break-word] border-l-2 border-gray-300 focus:border-[var(--theme-color)]";

// 自動リサイズテキストエリア（単体要素の高さのみ管理）
export type AutoResizeTextareaProps = {
    label?: string;
    labelAction?: React.ReactNode;
    name?: string;
    value?: string;
    onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
    onBlur?: (e: React.FocusEvent<HTMLTextAreaElement>) => void;
    placeholder: string;
    isLong?: boolean;
    customClassName?: string;
    maxHeight?: number | string;
};

function resolveMaxHeightPx(el: HTMLTextAreaElement, maxHeight?: number | string): number | null {
    if (maxHeight === undefined) return null;
    if (typeof maxHeight === 'number') return maxHeight;

    const probe = document.createElement('div');
    probe.style.position = 'absolute';
    probe.style.visibility = 'hidden';
    probe.style.pointerEvents = 'none';
    probe.style.height = maxHeight;
    el.parentElement?.appendChild(probe) ?? document.body.appendChild(probe);
    const px = probe.getBoundingClientRect().height;
    probe.remove();
    return Number.isFinite(px) && px > 0 ? px : null;
}

export function AutoResizeTextarea({
    label,
    labelAction,
    name,
    value,
    onChange,
    onBlur,
    placeholder,
    isLong = false,
    customClassName = "",
    maxHeight,
}: AutoResizeTextareaProps) {
    const ref = useRef<HTMLTextAreaElement | null>(null);

    const syncHeight = (el: HTMLTextAreaElement | null, allowShrink: boolean) => {
        if (!el) return;

        const maxHeightPx = resolveMaxHeightPx(el, maxHeight);
        const currentHeight = el.getBoundingClientRect().height;

        if (allowShrink) {
            el.style.height = 'auto';
            const nextHeight = el.scrollHeight;
            if (maxHeightPx !== null && nextHeight > maxHeightPx) {
                el.style.height = `${maxHeightPx}px`;
                el.style.overflowY = 'auto';
            } else {
                el.style.height = `${nextHeight}px`;
                el.style.overflowY = 'hidden';
            }
            return;
        }

        // 編集中は「今より高くなるとき」だけ広げる（縮ませない）
        const targetHeight = Math.max(el.scrollHeight, currentHeight);
        if (maxHeightPx !== null && targetHeight > maxHeightPx) {
            el.style.height = `${maxHeightPx}px`;
            el.style.overflowY = 'auto';
        } else if (el.scrollHeight > currentHeight) {
            el.style.height = `${el.scrollHeight}px`;
            el.style.overflowY = 'hidden';
        } else if (maxHeightPx === null) {
            el.style.overflowY = 'hidden';
        }
    };

    useEffect(() => {
        syncHeight(ref.current, true);
    }, [value, maxHeight]);

    const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        onChange?.(e);
        syncHeight(e.target, false);
    };

    const handleTextareaBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
        // 入力が終わってフォーカスが外れたときに、必要な高さへスッキリ合わせる
        syncHeight(e.target, true);
        onBlur?.(e);
    };

    const defaultStyle = customClassName
        ? ""
        : (isLong ? profileInputStyle_long : profileInputStyle);

    const textareaElement = (
        <textarea
            ref={ref}
            name={name}
            value={value ?? ""}
            onChange={handleTextareaChange}
            onBlur={handleTextareaBlur}
            rows={1}
            className={`${defaultStyle} ${customClassName}`.trim()}
            placeholder={placeholder}
        />
    );

    if (label) {
        return (
            <div className={profileRowStyle}>
                <div className="w-24 shrink-0 flex items-center justify-between gap-1">
                    <span className="font-semibold text-gray-500 text-sm truncate">
                        {label}
                    </span>
                    {labelAction && (
                        <span className="shrink-0 flex items-center">
                            {labelAction}
                        </span>
                    )}
                </div>
                {textareaElement}
            </div>
        );
    }

    return textareaElement;
}

export const tagStyle = "px-3 py-1 text-slate-700 text-sm rounded-md border-2 border-slate-200";


// 項目空欄の場合は「-」を表示
export const textStyle = (text: string | undefined, emptyText: string = '-') => {
    if (!text) return emptyText;
    return text;
};

// 好きなもの等のタグリスト生成
export const renderTagList = (text: string | undefined, tagClassName: string, emptyText: string = '-') => {
    if (!text) return <span className={profilePStyle}>{emptyText}</span>;

    const tags = text
        .split(/[、,]/)
        .map(item => item.trim())
        .filter(Boolean);

    if (tags.length === 0) return <span className={profilePStyle}>{emptyText}</span>;

    return (
        <div className="flex flex-wrap gap-2 items-center">
            {tags.map((tag, index) => (
                <span key={index} className={tagClassName}>{tag}</span>
            ))}
        </div>
    );
};

// 非公開設定バッジ（管理者閲覧中の表示用）
export const hiddenBadge = (
    text: string = '非公開設定（管理者のみ表示中）',
    className: string = ''
) => {
    return (
        <span
            className={`shrink-0 text-[11px] px-2 py-0.5 rounded bg-amber-100 text-amber-800 ${className}`.trim()}
        >
            {text}
        </span>
    );
};


// 長文のアコーディオンセクション
type AccordionSectionProps = {
    title: string;
    children: ReactNode;
    headingColor?: string;
    defaultOpen?: boolean;
    openOnDesktop?: boolean;
    isHiddenForPublic?: boolean;
    iconType?: 'arrow' | 'plus';
    className?: string;
    contentClassName?: string;
};
export function AccordionSection({
    title,
    children,
    headingColor = BASE_COLOR.bgColor,
    defaultOpen = false,
    openOnDesktop = false,
    isHiddenForPublic = false,
    iconType = 'arrow',
    className = 'mt-8',
    contentClassName = 'mt-4 ml-6',
}: AccordionSectionProps) {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    useEffect(() => {
        if (!openOnDesktop || typeof window === 'undefined') return;
        if (window.matchMedia('(min-width: 768px)').matches) {
            setIsOpen(true);
        }
    }, [openOnDesktop]);
    return (
        <div className={className}>
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-expanded={isOpen}
                className="w-full flex items-center justify-between gap-3 text-left cursor-pointer select-none"
            >
                <div className="min-w-0">
                    {headingStyle(
                        title,
                        undefined,
                        { backgroundColor: headingColor },
                        { isHiddenForPublic }
                    )}
                </div>

                {iconType === 'arrow' ? (
                    <span
                        aria-hidden="true"
                        className={`shrink-0 text-sm text-slate-600 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''
                            }`}
                    >
                        ▼
                    </span>
                ) : (
                    <span
                        aria-hidden="true"
                        className="shrink-0 text-base font-bold text-slate-600"
                    >
                        {isOpen ? '−' : '＋'}
                    </span>
                )}
            </button>


            {isOpen && (
                <div className={contentClassName}>
                    {children}
                </div>
            )}
        </div>
    );
}

// 画像トリミングボタン
interface CropTriggerButtonProps {
    onClick: () => void;
    className?: string;
}
export function CropTriggerButton({
    onClick,
    className = '',
}: CropTriggerButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label="トリミング"
            title="トリミング"
            className={`w-5 h-5 bg-slate-700/75 hover:bg-slate-700 text-white rounded-full flex items-center justify-center transition-colors shadow cursor-pointer ${className}`}
        >
            <svg
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="w-3 h-3"
                aria-hidden="true"
            >
                <path d="M6 2v12h12" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M2 6h12v12" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        </button>
    );
}

// ===============================
// ボタンスタイル
export const BASE_BUTTON_STYLE = {
    actionBtn: 'px-4 py-2 font-medium rounded-lg transition-colors cursor-pointer',
    iconBtn: 'flex items-center justify-center transition-colors cursor-pointer',
    iconBtnClose: 'w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100', // モーダル閉じるボタン用
    roundBadge: 'rounded-full flex items-center justify-center shadow cursor-pointer',
    disabled: 'disabled:opacity-50 disabled:pointer-events-none',
} as const;

export const BUTTON_STYLE = {
    cancel: `${BASE_BUTTON_STYLE.actionBtn} text-sm text-slate-600 hover:bg-slate-100 ${BASE_BUTTON_STYLE.disabled}`, // キャンセルボタン
    discard: `${BASE_BUTTON_STYLE.actionBtn} text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 ${BASE_BUTTON_STYLE.disabled}`, // 変更を破棄して戻るボタン

    // ×ボタン
    badgeDeleteSolid: `${BASE_BUTTON_STYLE.roundBadge} absolute top-1 right-1 w-5 h-5 bg-red-600 text-white text-[10px] opacity-80 hover:opacity-100 transition-opacity ${BASE_BUTTON_STYLE.disabled}`, // 画像（透明赤背景→赤背景）
    badgeDeleteGhost: `${BASE_BUTTON_STYLE.roundBadge} absolute top-2 right-2 w-6.5 h-6.5 bg-white/90 hover:bg-red-500 hover:text-white text-slate-600 text-xs transition-colors z-10 ${BASE_BUTTON_STYLE.disabled}`, // 関係性、登場キャラ（白背景→赤背景）
    textDelete: `text-red-400 hover:text-red-700 font-bold px-2 py-1 transition-colors shrink-0 cursor-pointer ${BASE_BUTTON_STYLE.disabled}`, // 項目（赤文字→濃赤文字）
    iconRemove: `${BASE_BUTTON_STYLE.iconBtn} absolute top-3 right-3 w-7 h-7 rounded-lg text-slate-400 hover:text-red-600 ${BASE_BUTTON_STYLE.disabled}`, // 用語（黒文字→赤文字）
    iconChipRemove: `${BASE_BUTTON_STYLE.iconBtn} ml-1.5 w-4 h-4 rounded-full text-xs hover:text-red-600 ${BASE_BUTTON_STYLE.disabled}`, // 登場作品（黒文字→赤文字）
    iconClose: `${BASE_BUTTON_STYLE.iconBtn} absolute top-3 right-3 ${BASE_BUTTON_STYLE.iconBtnClose} ${BASE_BUTTON_STYLE.disabled}`, // モーダル閉じるボタン（灰文字→黒文字薄背景）
    iconClose_imageCrop: `${BASE_BUTTON_STYLE.iconBtn} flex items-center justify-center ${BASE_BUTTON_STYLE.iconBtnClose} ${BASE_BUTTON_STYLE.disabled}`, // 画像トリミングモーダル閉じるボタン（灰文字→黒文字薄背景）

    // 削除ボタン（赤背景）
    dangerConfirm: `${BASE_BUTTON_STYLE.actionBtn} text-sm text-white bg-red-600 hover:bg-red-700 shadow-sm ${BASE_BUTTON_STYLE.disabled}`,
} as const;

// ===============================
// 全キャラ・作品表示用
// ===============================
export const TH_CENTER = "p-3 text-center text-sm font-medium whitespace-nowrap";
// export const TH_LEFT = "p-3 text-left text-sm font-medium whitespace-nowrap";
export const TD_CENTER = "p-3 text-center text-sm text-gray-700 break-words min-w-[100px]";
export const TD_LEFT = "p-3 text-left text-sm text-black break-words";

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

export const renderTagList_table = (items?: string[]) => {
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

// ===============================
// 非表示アイコン
export function HiddenIcon({
    title = "非公開（管理者のみ表示）",
    className = "w-4 h-4 text-gray-400",
}) {
    return (
        <span
            title={title}
            aria-label="非公開"
            className="inline-flex items-center shrink-0"
        >
            <svg
                className={className}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
        </span>
    );
}
