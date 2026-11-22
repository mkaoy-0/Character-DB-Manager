// src/app/works/utils/releaseDateUtils.ts

// 発足日・リリース日フォーマット（YYYY / YYYY-MM / YYYY-MM-DD 対応）
export const formatReleaseDate = (val?: string | null): string => {
    if (!val) return '-';

    const trimmed = val.trim();
    if (!trimmed) return '-';

    const parts = trimmed.split('-');
    const year = parts[0]?.trim();
    const monthRaw = parts[1]?.trim();
    const dayRaw = parts[2]?.trim();

    if (!year || !/^\d{1,4}$/.test(year)) {
        return trimmed;
    }

    let result = `${parseInt(year, 10)}年`;

    if (monthRaw && /^\d{1,2}$/.test(monthRaw)) {
        const month = parseInt(monthRaw, 10);
        if (month >= 1 && month <= 12) {
            result += `${month}月`;

            if (dayRaw && /^\d{1,2}$/.test(dayRaw)) {
                const day = parseInt(dayRaw, 10);
                if (day >= 1 && day <= 31) {
                    result += `${day}日`;
                }
            }
        }
    }

    return result;
};