// src/app/characters/utils/dateUtils.ts

/**
 * ISO 8601 形式の日時文字列（timestamptz）を "YYYY/MM/DD HH:mm" 形式に変換する
 * @param dateString - 例: "2026-11-18T08:52:00.000Z"
 * @returns フォーマット済み文字列 - 例: "2026/11/18 17:52" (JST換算) または "-"
 */
export const formatDateTime = (dateString?: string | null): string => {
    if (!dateString) return "-";

    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "-";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");

    return `${year}/${month}/${day} ${hours}:${minutes}`;
};