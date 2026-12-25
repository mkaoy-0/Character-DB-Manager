// src/app/characters/utils/filterUtils.ts
import { Character } from "@/app/types/dataTypes";
import { extractNumber } from "./ageUtils";

export type RangeFilterValue = {
    enabled: boolean;
    min: string;
    max: string;
};

export type VisibilityOption = "public" | "private";

const EMPTY_RANGE: RangeFilterValue = {
    enabled: false,
    min: "",
    max: "",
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
    range: RangeFilterValue | undefined
): boolean {
    if (!range?.enabled) return true;
    if (targetNum === null) return false;
    if (range.min !== "" && targetNum < Number(range.min)) return false;
    if (range.max !== "" && targetNum > Number(range.max)) return false;
    return true;
}

function isVisibilityFilterActive(selectedVisibility: VisibilityOption[] | undefined): boolean {
    return Boolean(selectedVisibility && selectedVisibility.length > 0);
}

function matchesVisibilityFilter(
    chara: Character,
    selectedVisibility: VisibilityOption[] | undefined
): boolean {
    if (!selectedVisibility || selectedVisibility.length === 0) return true;
    const hasPublic = selectedVisibility.includes("public");
    const hasPrivate = selectedVisibility.includes("private");

    // どっちも選択されていない、または両方選択されている場合はすべて表示
    if (hasPublic === hasPrivate) return true;

    const isPublic = chara.show_character !== false;
    return hasPublic ? isPublic : !isPublic;
}

export type FilterMatchContext = {
    charaWorksMap: Map<string, string[]>;
    charaWorkIdsMap?: Map<string, Set<string>>;
    workTitleToIdsMap?: Map<string, Set<string>>;
};

export type FilterFieldDef<K extends string, V> = {
    key: K;
    defaultValue: V;
    isActive: (value: V) => boolean;
    matches: (chara: Character, value: V, ctx: FilterMatchContext) => boolean;
};

function defineFilterField<K extends string, V>(def: FilterFieldDef<K, V>): FilterFieldDef<K, V> {
    return def;
}

export const DETAIL_FILTER_DEFS = [
    defineFilterField({
        key: "selectedWorks",
        defaultValue: [] as string[],
        isActive: (v) => v.length > 0,
        matches: (chara, selectedWorks, { charaWorksMap, charaWorkIdsMap, workTitleToIdsMap }) => {
            if (selectedWorks.length === 0) return true;

            if (charaWorkIdsMap && workTitleToIdsMap) {
                const charaWorkIds = charaWorkIdsMap.get(chara.id);
                if (!charaWorkIds || charaWorkIds.size === 0) return false;

                return selectedWorks.some((selectedTitle) => {
                    const matchedIds = workTitleToIdsMap.get(selectedTitle);
                    if (!matchedIds) return false;
                    for (const workId of matchedIds) {
                        if (charaWorkIds.has(workId)) return true;
                    }
                    return false;
                });
            }

            const charaTitles = charaWorksMap.get(chara.id) || [];
            return selectedWorks.some((w) => charaTitles.includes(w));
        },
    }),
    defineFilterField({
        key: "selectedGenders",
        defaultValue: [] as string[],
        isActive: (v) => v.length > 0,
        matches: (chara, selectedGenders) => matchesGenderFilter(chara.gender, selectedGenders),
    }),
    defineFilterField({
        key: "selectedCategories",
        defaultValue: [] as string[],
        isActive: (v) => v.length > 0,
        matches: (chara, selectedCategories) => {
            if (selectedCategories.length === 0) return true;
            return Boolean(chara.theme_category && selectedCategories.includes(chara.theme_category));
        },
    }),
    defineFilterField({
        key: "ageRange",
        defaultValue: EMPTY_RANGE,
        isActive: (v) => Boolean(v?.enabled),
        matches: (chara, range) => matchesRangeFilter(extractNumber(chara.age), range),
    }),
    defineFilterField({
        key: "realAgeRange",
        defaultValue: EMPTY_RANGE,
        isActive: (v) => Boolean(v?.enabled),
        matches: (chara, range) => matchesRangeFilter(extractNumber(chara.real_age), range),
    }),
    defineFilterField({
        key: "apparentAgeRange",
        defaultValue: EMPTY_RANGE,
        isActive: (v) => Boolean(v?.enabled),
        matches: (chara, range) => matchesRangeFilter(extractNumber(chara.apparent_age), range),
    }),
    defineFilterField({
        key: "deathAgeRange",
        defaultValue: EMPTY_RANGE,
        isActive: (v) => Boolean(v?.enabled),
        matches: (chara, range) => matchesRangeFilter(extractNumber(chara.death_age), range),
    }),
    defineFilterField({
        key: "heightRange",
        defaultValue: EMPTY_RANGE,
        isActive: (v) => Boolean(v?.enabled),
        matches: (chara, range) => {
            const num =
                typeof chara.height === "number"
                    ? chara.height
                    : extractNumber(chara.height ?? undefined);
            return matchesRangeFilter(num, range);
        },
    }),
    defineFilterField({
        key: "selectedBirthMonths",
        defaultValue: [] as string[],
        isActive: (v) => v.length > 0,
        matches: (chara, selectedBirthMonths) => {
            if (selectedBirthMonths.length === 0) return true;
            if (!chara.birthday || chara.birthday.length < 2) return false;
            const monthNum = parseInt(chara.birthday.slice(0, 2), 10).toString();
            return selectedBirthMonths.includes(monthNum);
        },
    }),
    defineFilterField({
        key: "selectedVisibility",
        defaultValue: [] as VisibilityOption[],
        isActive: (v) => isVisibilityFilterActive(v),
        matches: (chara, selectedVisibility) => matchesVisibilityFilter(chara, selectedVisibility),
    }),
] as const;

export type DetailFilterDef = (typeof DETAIL_FILTER_DEFS)[number];
export type DetailFilterKey = DetailFilterDef["key"];

export type DetailFilterState = {
    [D in DetailFilterDef as D["key"]]: D["defaultValue"];
};

export const INITIAL_DETAIL_FILTERS = Object.fromEntries(
    DETAIL_FILTER_DEFS.map((def) => [def.key, def.defaultValue])
) as DetailFilterState;

export function isDetailFilterActive<K extends DetailFilterKey>(
    filters: DetailFilterState,
    key: K
): boolean {
    const def = DETAIL_FILTER_DEFS.find((d) => d.key === key) as
        | FilterFieldDef<K, DetailFilterState[K]>
        | undefined;
    if (!def) return false;
    return def.isActive(filters[key]);
}

export function countActiveDetailFilters(filters: DetailFilterState): number {
    let count = 0;
    for (const def of DETAIL_FILTER_DEFS) {
        const fieldDef = def as FilterFieldDef<DetailFilterKey, DetailFilterState[DetailFilterKey]>;
        if (fieldDef.isActive(filters[fieldDef.key])) {
            count += 1;
        }
    }
    return count;
}

export function applyDetailFilters(
    characters: Character[],
    filters: DetailFilterState,
    charaWorksMap: Map<string, string[]>,
    extraContext?: Omit<FilterMatchContext, "charaWorksMap">
): Character[] {
    const ctx: FilterMatchContext = {
        charaWorksMap,
        charaWorkIdsMap: extraContext?.charaWorkIdsMap,
        workTitleToIdsMap: extraContext?.workTitleToIdsMap,
    };

    return characters.filter((chara) => {
        for (const def of DETAIL_FILTER_DEFS) {
            const fieldDef = def as FilterFieldDef<DetailFilterKey, DetailFilterState[DetailFilterKey]>;
            if (!fieldDef.matches(chara, filters[fieldDef.key], ctx)) {
                return false;
            }
        }
        return true;
    });
}
