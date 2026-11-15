// ==============================
// CSS & スタイル定義ファイル
// ==============================
import React from 'react';

// 左側の長方形の装飾
export const squareDecoration = (className?: string, style?: React.CSSProperties) => {
    return (
        <div className={`shrink-0 ${className || 'w-1.5 bg-slate-400'}`} style={style}></div>
    );
}

// 見出し
export const headingStyle = (text: string, color?: string, style?: React.CSSProperties) => {
    return (
        <div className="flex items-stretch gap-3 m-4 ml-2">
            {squareDecoration(`w-1.5 ${style ? '' : (color || 'bg-slate-800')}`, style)}
            <h2 className={`text-lg font-bold ${color ? `text-${color.replace('bg-', '')}` : 'text-slate-800'}`}>{text}</h2>
        </div>
    )
};

// ==============================
// 各種スタイル定数
// ==============================
// ==============================
// 各種スタイル定数
// ==============================
export const mainImageStyle = "w-full h-full overflow-hidden";
export const profileBlockStyle = "max-w-md p-4 flex flex-col gap-6 mx-4";
export const profileRowStyle = "flex items-center gap-5 md:gap-14";
export const profileLabelStyle = "w-24 font-semibold text-gray-500 text-sm shrink-0";
export const profilePStyle = "w-full px-1 text-gray-600";

// フォーカス時の色を[var(--theme-color)] に変更
export const profileInputStyle = "w-full bg-transparent resize-none overflow-hidden focus:outline-none px-2.5 py-1.5 rounded-lg border border-gray-300 focus:border-[var(--theme-color)] focus:ring-2 focus:ring-[var(--theme-color)]/20 transition-all leading-tight text-gray-600 [word-break:break-word]";
export const profileInputStyle_long = "w-full bg-transparent resize-none overflow-hidden focus:outline-none pl-3 py-1 leading-tight text-gray-600 [word-break:break-word] border-l-2 border-gray-300 focus:border-[var(--theme-color)] transition-colors";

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