// src/app/works/utils/workFilterUtils.ts
import { Work } from "@/app/types/dataTypes";

export type WorkVisibilityOption = "public" | "private";

export type WorkFilterState = {
    selectedVisibility: WorkVisibilityOption[];
};

export const INITIAL_WORK_FILTERS: WorkFilterState = {
    selectedVisibility: [],
};

export function isWorkVisibilityFilterActive(
    selectedVisibility: WorkVisibilityOption[] | undefined
): boolean {
    if (!selectedVisibility || selectedVisibility.length === 0) return false;
    const hasPublic = selectedVisibility.includes("public");
    const hasPrivate = selectedVisibility.includes("private");
    return hasPublic !== hasPrivate;
}

export function matchesWorkVisibilityFilter(
    work: Work,
    selectedVisibility: WorkVisibilityOption[] | undefined
): boolean {
    if (!selectedVisibility || selectedVisibility.length === 0) return true;
    const hasPublic = selectedVisibility.includes("public");
    const hasPrivate = selectedVisibility.includes("private");

    // 未選択または両方選択の場合はすべて表示
    if (hasPublic === hasPrivate) return true;

    const isPublic = work.show_work !== false;
    return hasPublic ? isPublic : !isPublic;
}

export function countActiveWorkFilters(filters: WorkFilterState): number {
    return isWorkVisibilityFilterActive(filters.selectedVisibility) ? 1 : 0;
}

export function applyWorkFilters(works: Work[], filters: WorkFilterState): Work[] {
    return works.filter((work) => matchesWorkVisibilityFilter(work, filters.selectedVisibility));
}