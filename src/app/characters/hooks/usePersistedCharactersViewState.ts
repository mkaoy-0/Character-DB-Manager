// src/app/characters/hooks/usePersistedCharactersViewState.ts
'use client';

import { useCallback, useMemo } from "react";
import { usePersistedViewState } from "@/app/hooks/usePersistedViewState";
import { SortField, SortOrder } from "../utils/sortUtils";
import { INITIAL_SEARCH_SELECTION, SearchSelectionState } from "../utils/searchUtils";
import { ColumnVisibility } from "../components/FilterPanel";
import { DetailFilterState, INITIAL_DETAIL_FILTERS } from "../utils/filterUtils";

export type CharactersPersistedState = {
    searchQuery: string;
    searchSelection: SearchSelectionState;
    sortField: SortField;
    sortOrder: SortOrder;
    detailFilters: DetailFilterState;
    visibleColumns: ColumnVisibility;
};

const CHARACTERS_STORAGE_KEY = "characters_list_view_state_v1";

const CHARACTERS_DEFAULTS: CharactersPersistedState = {
    searchQuery: "",
    searchSelection: INITIAL_SEARCH_SELECTION,
    sortField: "name",
    sortOrder: "asc",
    detailFilters: INITIAL_DETAIL_FILTERS,
    visibleColumns: {
        works: true,
        gender: true,
        age: true,
        height: true,
        birthday: true,
        firstPerson: true,
        secondPerson: true,
        likes: true,
        dislikes: true,
        skills: true,
        relationships: true,
        themeColor: true,
        themeCategory: true,
        timestamps: true,
    },
};

export function usePersistedCharactersViewState() {
    const { state, setField, resetState, isHydrated } = usePersistedViewState(
        CHARACTERS_STORAGE_KEY,
        CHARACTERS_DEFAULTS
    );

    const setSearchQuery = useCallback((v: string) => setField("searchQuery", v), [setField]);
    const setSearchSelection = useCallback(
        (v: SearchSelectionState | ((prev: SearchSelectionState) => SearchSelectionState)) =>
            setField("searchSelection", v),
        [setField]
    );
    const setSortField = useCallback((v: SortField) => setField("sortField", v), [setField]);
    const setSortOrder = useCallback(
        (v: SortOrder | ((prev: SortOrder) => SortOrder)) => setField("sortOrder", v),
        [setField]
    );

    const setDetailFilters = useCallback(
        (v: DetailFilterState | ((prev: DetailFilterState) => DetailFilterState)) =>
            setField("detailFilters", v),
        [setField]
    );

    const setVisibleColumns = useCallback(
        (v: ColumnVisibility | ((prev: ColumnVisibility) => ColumnVisibility)) =>
            setField("visibleColumns", v),
        [setField]
    );

    const resetFilters = useCallback(() => resetState(["detailFilters"]), [resetState]);

    const detailFilters = useMemo<DetailFilterState>(
        () => ({
            ...INITIAL_DETAIL_FILTERS,
            ...(state.detailFilters ?? {}),
        }),
        [state.detailFilters]
    );

    return useMemo(
        () => ({
            isHydrated,
            searchQuery: state.searchQuery,
            setSearchQuery,
            searchSelection: state.searchSelection,
            setSearchSelection,
            sortField: state.sortField,
            setSortField,
            sortOrder: state.sortOrder,
            setSortOrder,
            detailFilters: detailFilters,
            setDetailFilters,
            visibleColumns: state.visibleColumns,
            setVisibleColumns,
            resetFilters,
        }),
        [
            isHydrated,
            state,
            setSearchQuery,
            setSearchSelection,
            setSortField,
            setSortOrder,
            setDetailFilters,
            setVisibleColumns,
            resetFilters,
        ]
    );
}