// src/app/works/utils/sortWorksUtils.ts
import { Work } from "@/app/types/dataTypes";

export type WorkSortField =
    | "release_date"
    | "name"
    | "created_at"
    | "updated_at"
    | "random";

export type SortOrder = "asc" | "desc";

type ParsedReleaseDate = {
    hasValue: boolean;
    year: number;
    month: number;
    day: number;
};

const parseReleaseDateForSort = (val?: string | null): ParsedReleaseDate => {
    if (!val || !val.trim()) {
        return { hasValue: false, year: Infinity, month: Infinity, day: Infinity };
    }

    const trimmed = val.trim();
    const parts = trimmed.split("-");
    const yearRaw = parts[0]?.trim();
    const monthRaw = parts[1]?.trim();
    const dayRaw = parts[2]?.trim();

    if (!yearRaw || !/^\d{1,4}$/.test(yearRaw)) {
        return { hasValue: true, year: Number.MAX_SAFE_INTEGER, month: 0, day: 0 };
    }

    const year = parseInt(yearRaw, 10);
    const month = monthRaw && /^\d{1,2}$/.test(monthRaw) ? parseInt(monthRaw, 10) : 0;
    const day = dayRaw && /^\d{1,2}$/.test(dayRaw) ? parseInt(dayRaw, 10) : 0;

    return { hasValue: true, year, month, day };
};

const getNameSortKey = (work: Work): string => {
    const kana = work.kana?.trim();
    if (kana) return kana;
    return work.title?.trim() || "";
};

const compareNameAsc = (a: Work, b: Work): number => {
    const keyA = getNameSortKey(a);
    const keyB = getNameSortKey(b);
    return keyA.localeCompare(keyB, "ja", { sensitivity: "base" });
};

const compareReleaseDateAsc = (a: Work, b: Work): number => {
    const dateA = parseReleaseDateForSort(a.release_date);
    const dateB = parseReleaseDateForSort(b.release_date);

    if (!dateA.hasValue && !dateB.hasValue) {
        return compareNameAsc(a, b);
    }
    if (!dateA.hasValue) return 1;
    if (!dateB.hasValue) return -1;

    if (dateA.year !== dateB.year) return dateA.year - dateB.year;
    if (dateA.month !== dateB.month) return dateA.month - dateB.month;
    if (dateA.day !== dateB.day) return dateA.day - dateB.day;

    return compareNameAsc(a, b);
};

const parseTimestamp = (val?: string | null): number | null => {
    if (!val || !val.trim()) return null;
    const time = Date.parse(val);
    return Number.isNaN(time) ? null : time;
};

const compareTimestampAsc = (a: Work, b: Work, field: "created_at" | "updated_at"): number => {
    const timeA = parseTimestamp(a[field]);
    const timeB = parseTimestamp(b[field]);

    if (timeA === null && timeB === null) {
        return compareNameAsc(a, b);
    }
    if (timeA === null) return 1;
    if (timeB === null) return -1;

    if (timeA !== timeB) return timeA - timeB;
    return compareNameAsc(a, b);
};

// シード付き疑似乱数（randomKey 変更時のみ並び順が変わるようにする）
const mulberry32 = (seed: number) => {
    let t = seed >>> 0;
    return () => {
        t += 0x6d2b79f5;
        let r = Math.imul(t ^ (t >>> 15), 1 | t);
        r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
        return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
};

export const sortWorksByReleaseDateAsc = (works: Work[]): Work[] => {
    return sortWorks(works, "release_date", "asc", 0);
};

export const sortWorks = (
    works: Work[],
    sortField: WorkSortField,
    sortOrder: SortOrder,
    randomKey = 0
): Work[] => {
    const copy = [...works];

    if (sortField === "random") {
        const rng = mulberry32(randomKey * 99991 + 1337);
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    const dir = sortOrder === "asc" ? 1 : -1;

    copy.sort((a, b) => {
        let cmp = 0;
        switch (sortField) {
            case "release_date":
                cmp = compareReleaseDateAsc(a, b);
                break;
            case "name":
                cmp = compareNameAsc(a, b);
                break;
            case "created_at":
                cmp = compareTimestampAsc(a, b, "created_at");
                break;
            case "updated_at":
                cmp = compareTimestampAsc(a, b, "updated_at");
                break;
            default:
                cmp = compareReleaseDateAsc(a, b);
                break;
        }
        return cmp * dir;
    });

    return copy;
};