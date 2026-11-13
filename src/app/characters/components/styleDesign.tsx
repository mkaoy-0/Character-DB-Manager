// ==============================
// CSS
// ==============================
// 左側の長方形の装飾（色と幅は呼び出し側の className で直接指定する）
export const squareDecoration = (className?: string) => {
    return (
        <div className={`shrink-0 ${className || 'w-1.5 bg-slate-400'}`}></div>
    );
}

// 見出し
export const headingStyle = (text: string, color?: string) => {
    return (
        <div className="flex items-stretch gap-3 m-4 ml-2">
            {/* 左側の長方形の装飾 */}
            {squareDecoration(`w-1.5 ${color || 'bg-slate-800'}`)}
            {/* 右側の見出しテキスト */}
            <h2 className={`text-lg font-bold ${color ? `text-${color.replace('bg-', '')}` : 'text-slate-800'}`}>{text}</h2>
        </div>
    )
};

// ==============================
// 画像
export const mainImageStyle = "w-full h-full overflow-hidden";


// 基本情報表ブロック
export const profileBlockStyle = "max-w-md p-4 bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col gap-5 m-4";
// 各行のdiv
export const profileRowStyle = "flex items-center gap-4"; // 左側の項目名と右側のテキストエリア群を横並びにする
// カラム
export const profileLabelStyle = "w-24 font-semibold text-gray-500 text-sm shrink-0"; // 左側の項目名のCSS
// 表示ページの右側（p）のcss
export const profilePStyle = "w-full px-1 text-gray-600";
// 右側のテキストエリア群のCSS
export const profileInputStyle = "w-full bg-transparent resize-none overflow-hidden focus:outline-none px-2.5 py-1.5 rounded-lg border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all leading-tight text-gray-600 [word-break:break-word]";

// 項目空欄の場合は「-」を表示
export const textStyle = (text: string | undefined, emptyText: string = '-') => {
    if (!text) {
        return emptyText;
    }
    return text;
}

// 好きなものとか。「、」区切りをタグ状に
export const renderTagList = (text: string | undefined, tagClassName: string, emptyText: string = '-') => {
    if (!text) {
        return <span className={profilePStyle}>{emptyText}</span>;
    }

    const tags = text
        .split(/[、,]/)
        .map(item => item.trim())
        .filter(Boolean);

    if (tags.length === 0) {
        return <span className={profilePStyle}>{emptyText}</span>;
    }

    return (
        <div className="flex flex-wrap gap-2 items-center">
            {tags.map((tag, index) => (
                <span
                    key={index}
                    className={tagClassName}
                >
                    {tag}
                </span>
            ))}
        </div>
    );
}

// タグデザイン
export const tagStyle = "px-3 py-1 bg-slate-100 text-slate-700 text-sm rounded-full border border-slate-200 shadow-sm";