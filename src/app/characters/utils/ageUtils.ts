// src/app/characters/components/ageUtils.ts

/**
 * 文字列から最初に見つかった数値を抽出する
 * 例: "17歳" -> 17, "約200歳（推定）" -> 200, "不詳" -> null
 */
export const extractNumber = (str?: string | null): number | null => {
    if (!str) return null;
    const match = str.match(/\d+/);
    if (!match) return null;
    return parseInt(match[0], 10);
};

/**
 * 前後の空白を除去し、数字で終わる場合は末尾に「歳」を足す
 * それ以外は trim 後の文字列を返す（null / undefined / 空文字は ""）
 * 例: " 17 " -> "17歳", "約17\n" -> "約17歳", " 17歳 " -> "17歳", "  " -> ""
 */
export const formatAgeSuffix = (str?: string | null): string => {
    if (!str) return "";
    const trimmed = str.trim();
    if (!trimmed) return "";

    if (/\d+$/.test(trimmed)) {
        return `${trimmed}歳`;
    }
    return trimmed;
};