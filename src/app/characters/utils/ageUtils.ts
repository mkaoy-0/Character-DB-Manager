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