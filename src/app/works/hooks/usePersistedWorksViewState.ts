// src/app/works/hooks/usePersistedWorksViewState.ts
'use client';

import { useCallback, useMemo } from "react";
import { usePersistedViewState } from "@/app/hooks/usePersistedViewState";
import { WorkSortField, SortOrder } from "../utils/sortWorksUtils";
import { DEFAULT_WORK_SEARCH_TARGETS, WorkSearchTarget } from "../utils/workSearchUtils";

export type WorksPersistedState = {
    searchQuery: string;
    selectedTargets: WorkSearchTarget[];
    sortField: WorkSortField;
    sortOrder: SortOrder;
};

const WORKS_STORAGE_KEY = "works_list_view_state_v1";

const WORKS_DEFAULTS: WorksPersistedState = {
    searchQuery: "",
    selectedTargets: DEFAULT_WORK_SEARCH_TARGETS,
    sortField: "release_date",
    sortOrder: "asc",
};

export function usePersistedWorksViewState() {
    const { state, setField, resetState, isHydrated } = usePersistedViewState(
        WORKS_STORAGE_KEY,
        WORKS_DEFAULTS
    );

    const setSearchQuery = useCallback(
        (q: string) => setField("searchQuery", q),
        [setField]
    );
    const setSelectedTargets = useCallback(
        (targets: WorkSearchTarget[] | ((prev: WorkSearchTarget[]) => WorkSearchTarget[])) =>
            setField("selectedTargets", targets),
        [setField]
    );
    const setSortField = useCallback(
        (field: WorkSortField) => setField("sortField", field),
        [setField]
    );
    const setSortOrder = useCallback(
        (order: SortOrder | ((prev: SortOrder) => SortOrder)) =>
            setField("sortOrder", order),
        [setField]
    );

    const resetAll = useCallback(() => resetState(), [resetState]);

    return useMemo(
        () => ({
            isHydrated,
            searchQuery: state.searchQuery,
            setSearchQuery,
            selectedTargets: state.selectedTargets,
            setSelectedTargets,
            sortField: state.sortField,
            setSortField,
            sortOrder: state.sortOrder,
            setSortOrder,
            resetAll,
        }),
        [
            isHydrated,
            state.searchQuery,
            setSearchQuery,
            state.selectedTargets,
            setSelectedTargets,
            state.sortField,
            setSortField,
            state.sortOrder,
            setSortOrder,
            resetAll,
        ]
    );
}