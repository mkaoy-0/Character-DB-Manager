// src/app/works/utils/sortWorksUtils.ts
import { Work } from "@/app/types/dataTypes";

type ParsedReleaseDate = {
    hasValue: boolean;
    year: number;
    month: number;
    day: number;
    raw: string;
};

const parseReleaseDateForSort = (val?: string | null): ParsedReleaseDate => {
    if (!val || !val.trim()) {
        return { hasValue: false, year: Infinity, month: Infinity, day: Infinity, raw: "" };
    }

    const trimmed = val.trim();
    const parts = trimmed.split("-");
    const yearRaw = parts[0]?.trim();
    const monthRaw = parts[1]?.trim();
    const dayRaw = parts[2]?.trim();

    if (!yearRaw || !/^\d{1,4}$/.test(yearRaw)) {
        return { hasValue: true, year: Number.MAX_SAFE_INTEGER, month: 0, day: 0, raw: trimmed };
    }

    const year = parseInt(yearRaw, 10);
    const month = monthRaw && /^\d{1,2}$/.test(monthRaw) ? parseInt(monthRaw, 10) : 0;
    const day = dayRaw && /^\d{1,2}$/.test(dayRaw) ? parseInt(dayRaw, 10) : 0;

    return { hasValue: true, year, month, day, raw: trimmed };
};

export const sortWorksByReleaseDateAsc = (works: Work[]): Work[] => {
    return [...works].sort((a, b) => {
        const dateA = parseReleaseDateForSort(a.release_date);
        const dateB = parseReleaseDateForSort(b.release_date);

        // 未定義・空文字は最後尾
        if (!dateA.hasValue && !dateB.hasValue) {
            const keyA = a.kana?.trim() || a.title;
            const keyB = b.kana?.trim() || b.title;
            return keyA.localeCompare(keyB, "ja");
        }
        if (!dateA.hasValue) return 1;
        if (!dateB.hasValue) return -1;

        if (dateA.year !== dateB.year) return dateA.year - dateB.year;
        if (dateA.month !== dateB.month) return dateA.month - dateB.month;
        if (dateA.day !== dateB.day) return dateA.day - dateB.day;

        // 同じ日付の場合は kana（なければ title）の昇順
        const keyA = a.kana?.trim() || a.title;
        const keyB = b.kana?.trim() || b.title;
        return keyA.localeCompare(keyB, "ja");
    });
};