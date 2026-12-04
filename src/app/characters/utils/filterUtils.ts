// src/app/characters/utils/filterUtils.ts
import { Character } from "@/app/types/dataTypes";
import { extractNumber } from "./ageUtils";

export type DetailFilterState = {
    selectedWorks: string[];
    selectedGenders: string[];
    selectedCategories: string[];
    isAgeFilterEnabled: boolean;
    minAge: string;
    maxAge: string;
    isRealAgeFilterEnabled: boolean;
    minRealAge: string;
    maxRealAge: string;
    isHeightFilterEnabled: boolean;
    minHeight: string;
    maxHeight: string;
    selectedBirthMonths: string[];
};

export const INITIAL_DETAIL_FILTERS: DetailFilterState = {
    selectedWorks: [],
    selectedGenders: [],
    selectedCategories: [],
    isAgeFilterEnabled: false,
    minAge: "",
    maxAge: "",
    isRealAgeFilterEnabled: false,
    minRealAge: "",
    maxRealAge: "",
    isHeightFilterEnabled: false,
    minHeight: "",
    maxHeight: "",
    selectedBirthMonths: [],
};

const STANDARD_GENDERS = ["男", "女", "不明"];
const OTHER_GENDER_LABEL = "その他";

function matchesGenderFilter(gender: string | null | undefined, selectedGenders: string[]): boolean {
    if (selectedGenders.length === 0) return true;

    const normalizedGender = (gender ?? "").trim();

    return selectedGenders.some((selected) => {
        if (selected === OTHER_GENDER_LABEL) {
            const isUnknown =
                normalizedGender === "不明" || normalizedGender.startsWith("不明（");
            return !STANDARD_GENDERS.includes(normalizedGender) && !isUnknown;
        }

        if (selected === "不明") {
            return normalizedGender === "不明" || normalizedGender.startsWith("不明（");
        }

        return normalizedGender === selected;
    });
}

function matchesRangeFilter(
    targetNum: number | null,
    isEnabled: boolean,
    minStr: string,
    maxStr: string
): boolean {
    if (!isEnabled) return true;
    if (targetNum === null) return false;
    if (minStr !== "" && targetNum < Number(minStr)) return false;
    if (maxStr !== "" && targetNum > Number(maxStr)) return false;
    return true;
}

export function countActiveDetailFilters(filters: DetailFilterState): number {
    return (
        filters.selectedWorks.length +
        filters.selectedGenders.length +
        filters.selectedCategories.length +
        (filters.isAgeFilterEnabled ? 1 : 0) +
        (filters.isRealAgeFilterEnabled ? 1 : 0) +
        (filters.isHeightFilterEnabled ? 1 : 0) +
        filters.selectedBirthMonths.length
    );
}

export function applyDetailFilters(
    characters: Character[],
    filters: DetailFilterState,
    charaWorksMap: Map<string, string[]>
): Character[] {
    const {
        selectedWorks,
        selectedGenders,
        selectedCategories,
        isAgeFilterEnabled,
        minAge,
        maxAge,
        isRealAgeFilterEnabled,
        minRealAge,
        maxRealAge,
        isHeightFilterEnabled,
        minHeight,
        maxHeight,
        selectedBirthMonths,
    } = filters;

    return characters.filter((chara) => {
        if (selectedWorks.length > 0) {
            const charaTitles = charaWorksMap.get(chara.id) || [];
            const hasWork = selectedWorks.some((w) => charaTitles.includes(w));
            if (!hasWork) return false;
        }

        if (!matchesGenderFilter(chara.gender, selectedGenders)) {
            return false;
        }

        if (selectedCategories.length > 0) {
            if (!chara.theme_category || !selectedCategories.includes(chara.theme_category)) {
                return false;
            }
        }

        const charaAgeNum = extractNumber(chara.age);
        if (!matchesRangeFilter(charaAgeNum, isAgeFilterEnabled, minAge, maxAge)) {
            return false;
        }

        const charaRealAgeNum = extractNumber(chara.real_age);
        if (!matchesRangeFilter(charaRealAgeNum, isRealAgeFilterEnabled, minRealAge, maxRealAge)) {
            return false;
        }

        const charaHeightNum =
            typeof chara.height === "number"
                ? chara.height
                : extractNumber(chara.height ?? undefined);
        if (!matchesRangeFilter(charaHeightNum, isHeightFilterEnabled, minHeight, maxHeight)) {
            return false;
        }

        if (selectedBirthMonths.length > 0) {
            if (!chara.birthday || chara.birthday.length < 2) return false;
            const monthNum = parseInt(chara.birthday.slice(0, 2), 10).toString();
            if (!selectedBirthMonths.includes(monthNum)) return false;
        }

        return true;
    });
}