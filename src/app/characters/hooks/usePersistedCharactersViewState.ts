// src/app/characters/hooks/usePersistedCharactersViewState.ts
'use client';

import { useCallback, useMemo } from "react";
import { usePersistedViewState } from "@/app/hooks/usePersistedViewState";
import { SortField, SortOrder } from "../utils/sortUtils";
import { INITIAL_SEARCH_SELECTION, SearchSelectionState } from "../utils/searchUtils";
import { ColumnVisibility } from "../components/FilterPanel";

export type CharactersPersistedState = {
    searchQuery: string;
    searchSelection: SearchSelectionState;
    sortField: SortField;
    sortOrder: SortOrder;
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
    visibleColumns: ColumnVisibility;
};

const CHARACTERS_STORAGE_KEY = "characters_list_view_state_v1";

const CHARACTERS_DEFAULTS: CharactersPersistedState = {
    searchQuery: "",
    searchSelection: INITIAL_SEARCH_SELECTION,
    sortField: "name",
    sortOrder: "asc",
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

const FILTER_KEYS: (keyof CharactersPersistedState)[] = [
    "selectedWorks",
    "selectedGenders",
    "selectedCategories",
    "isAgeFilterEnabled",
    "minAge",
    "maxAge",
    "isRealAgeFilterEnabled",
    "minRealAge",
    "maxRealAge",
    "isHeightFilterEnabled",
    "minHeight",
    "maxHeight",
    "selectedBirthMonths",
];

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

    const setSelectedWorks = useCallback(
        (v: string[] | ((prev: string[]) => string[])) => setField("selectedWorks", v),
        [setField]
    );
    const setSelectedGenders = useCallback(
        (v: string[] | ((prev: string[]) => string[])) => setField("selectedGenders", v),
        [setField]
    );
    const setSelectedCategories = useCallback(
        (v: string[] | ((prev: string[]) => string[])) => setField("selectedCategories", v),
        [setField]
    );

    const setIsAgeFilterEnabled = useCallback(
        (v: boolean | ((prev: boolean) => boolean)) => setField("isAgeFilterEnabled", v),
        [setField]
    );
    const setMinAge = useCallback((v: string | ((prev: string) => string)) => setField("minAge", v), [setField]);
    const setMaxAge = useCallback((v: string | ((prev: string) => string)) => setField("maxAge", v), [setField]);

    const setIsRealAgeFilterEnabled = useCallback(
        (v: boolean | ((prev: boolean) => boolean)) => setField("isRealAgeFilterEnabled", v),
        [setField]
    );
    const setMinRealAge = useCallback(
        (v: string | ((prev: string) => string)) => setField("minRealAge", v),
        [setField]
    );
    const setMaxRealAge = useCallback(
        (v: string | ((prev: string) => string)) => setField("maxRealAge", v),
        [setField]
    );

    const setIsHeightFilterEnabled = useCallback(
        (v: boolean | ((prev: boolean) => boolean)) => setField("isHeightFilterEnabled", v),
        [setField]
    );
    const setMinHeight = useCallback(
        (v: string | ((prev: string) => string)) => setField("minHeight", v),
        [setField]
    );
    const setMaxHeight = useCallback(
        (v: string | ((prev: string) => string)) => setField("maxHeight", v),
        [setField]
    );

    const setSelectedBirthMonths = useCallback(
        (v: string[] | ((prev: string[]) => string[])) => setField("selectedBirthMonths", v),
        [setField]
    );

    const setVisibleColumns = useCallback(
        (v: ColumnVisibility | ((prev: ColumnVisibility) => ColumnVisibility)) =>
            setField("visibleColumns", v),
        [setField]
    );

    const resetFilters = useCallback(() => resetState(FILTER_KEYS), [resetState]);

    return useMemo(
        () => ({
            isHydrated,
            searchQuery: state.searchQuery, setSearchQuery,
            searchSelection: state.searchSelection, setSearchSelection,
            sortField: state.sortField, setSortField,
            sortOrder: state.sortOrder, setSortOrder,
            selectedWorks: state.selectedWorks, setSelectedWorks,
            selectedGenders: state.selectedGenders, setSelectedGenders,
            selectedCategories: state.selectedCategories, setSelectedCategories,
            isAgeFilterEnabled: state.isAgeFilterEnabled, setIsAgeFilterEnabled,
            minAge: state.minAge, setMinAge,
            maxAge: state.maxAge, setMaxAge,
            isRealAgeFilterEnabled: state.isRealAgeFilterEnabled, setIsRealAgeFilterEnabled,
            minRealAge: state.minRealAge, setMinRealAge,
            maxRealAge: state.maxRealAge, setMaxRealAge,
            isHeightFilterEnabled: state.isHeightFilterEnabled, setIsHeightFilterEnabled,
            minHeight: state.minHeight, setMinHeight,
            maxHeight: state.maxHeight, setMaxHeight,
            selectedBirthMonths: state.selectedBirthMonths, setSelectedBirthMonths,
            visibleColumns: state.visibleColumns, setVisibleColumns,
            resetFilters,
        }),
        [
            isHydrated,
            state,
            setSearchQuery,
            setSearchSelection,
            setSortField,
            setSortOrder,
            setSelectedWorks,
            setSelectedGenders,
            setSelectedCategories,
            setIsAgeFilterEnabled,
            setMinAge,
            setMaxAge,
            setIsRealAgeFilterEnabled,
            setMinRealAge,
            setMaxRealAge,
            setIsHeightFilterEnabled,
            setMinHeight,
            setMaxHeight,
            setSelectedBirthMonths,
            setVisibleColumns,
            resetFilters,
        ]
    );
}