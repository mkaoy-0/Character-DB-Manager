// src/app/works/utils/workSearchUtils.ts
import { Work } from "@/app/types/dataTypes";
import { normalizeText } from "@/app/utils/normalizeTextUtils";
import { formatReleaseDate } from "@/app/works/utils/releaseDateUtils";
import { WorkCharacterSummary } from "../hooks/useFetchWorkCharacters";

export type WorkSearchTarget =
    | "title"
    | "glossary_term"
    | "character"
    | "release_date"
    | "synopsis"
    | "overview"
    | "details"
    | "glossary_description";

export type WorkSearchTargetOption = {
    value: WorkSearchTarget;
    label: string;
};

export type GlossaryEntry = {
    term: string;
    description: string;
};

export const BASIC_WORK_SEARCH_TARGET_OPTIONS: WorkSearchTargetOption[] = [
    { value: "title", label: "作品名" },
    { value: "release_date", label: "発足日" },
    { value: "character", label: "登場キャラ" },
    { value: "glossary_term", label: "用語（項目）" },
];

export const LONG_TEXT_WORK_SEARCH_TARGET_OPTIONS: WorkSearchTargetOption[] = [
    { value: "synopsis", label: "あらすじ" },
    { value: "overview", label: "概要" },
    { value: "details", label: "詳細" },
    { value: "glossary_description", label: "用語（説明）" },
];

export const WORK_SEARCH_TARGET_OPTIONS: WorkSearchTargetOption[] = [
    ...BASIC_WORK_SEARCH_TARGET_OPTIONS,
    ...LONG_TEXT_WORK_SEARCH_TARGET_OPTIONS,
];

export const LONG_TEXT_WORK_SEARCH_TARGETS: WorkSearchTarget[] =
    LONG_TEXT_WORK_SEARCH_TARGET_OPTIONS.map((opt) => opt.value);

export const ALL_WORK_SEARCH_TARGETS: WorkSearchTarget[] =
    WORK_SEARCH_TARGET_OPTIONS.map((opt) => opt.value);

const SEARCH_TARGET_LABEL_MAP: Record<WorkSearchTarget, string> = {
    title: "作品名",
    release_date: "発足日",
    character: "登場キャラ",
    glossary_term: "用語（項目）",
    synopsis: "あらすじ",
    overview: "概要",
    details: "詳細",
    glossary_description: "用語（説明）",
};

export function getWorkSearchTargetLabel(target: WorkSearchTarget): string {
    return SEARCH_TARGET_LABEL_MAP[target] ?? target;
}

export const DEFAULT_WORK_SEARCH_TARGETS: WorkSearchTarget[] = ["title"];

export function normalizeWorkSearchTargets(targets: WorkSearchTarget[]): WorkSearchTarget[] {
    if (!targets || targets.length === 0) {
        return [...DEFAULT_WORK_SEARCH_TARGETS];
    }
    return Array.from(new Set(targets));
}

export function hasGlossaryTermSearchTarget(targets: WorkSearchTarget[]): boolean {
    return targets.includes("glossary_term");
}

export function hasGlossaryDescriptionSearchTarget(targets: WorkSearchTarget[]): boolean {
    return targets.includes("glossary_description");
}

export function hasGlossarySearchTarget(targets: WorkSearchTarget[]): boolean {
    return (
        hasGlossaryTermSearchTarget(targets) ||
        hasGlossaryDescriptionSearchTarget(targets)
    );
}

export function hasCharacterSearchTarget(targets: WorkSearchTarget[]): boolean {
    return targets.includes("character");
}

function includesNormalized(source: unknown, normalizedQuery: string): boolean {
    return typeof source === "string" && normalizeText(source).includes(normalizedQuery);
}

function isCharacterMatched(chara: WorkCharacterSummary, normalizedQuery: string): boolean {
    return (
        includesNormalized(chara.name, normalizedQuery) ||
        includesNormalized(chara.kana, normalizedQuery)
    );
}

function extractGlossaryEntries(glossary: unknown): GlossaryEntry[] {
    if (!glossary || typeof glossary !== "object") {
        return [];
    }

    if (Array.isArray(glossary)) {
        return glossary
            .filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
            .map((item) => ({
                term: typeof item.term === "string" ? item.term : "",
                description: typeof item.description === "string" ? item.description : "",
            }))
            .filter((entry) => entry.term.length > 0 || entry.description.length > 0);
    }

    return Object.entries(glossary as Record<string, unknown>).map(([term, desc]) => ({
        term,
        description: typeof desc === "string" ? desc : "",
    }));
}

/**
 * 検索クエリにヒットした登場キャラ一覧を返す
 */
export function getMatchedWorkCharacters(
    workId: string,
    query: string,
    selectedTargets: WorkSearchTarget[],
    workCharactersMap: Map<string, WorkCharacterSummary[]>
): WorkCharacterSummary[] {
    if (!query.trim() || !hasCharacterSearchTarget(selectedTargets)) {
        return [];
    }

    const characters = workCharactersMap.get(workId) ?? [];
    if (characters.length === 0) {
        return [];
    }

    const normalizedQuery = normalizeText(query.trim());
    return characters.filter((chara) => isCharacterMatched(chara, normalizedQuery));
}

/**
 * 検索クエリにヒットした用語（項目）一覧を返す
 */
export function getMatchedGlossaryTerms(
    work: Work,
    query: string,
    selectedTargets: WorkSearchTarget[]
): GlossaryEntry[] {
    if (!query.trim() || !hasGlossaryTermSearchTarget(selectedTargets)) {
        return [];
    }

    const normalizedQuery = normalizeText(query.trim());
    return extractGlossaryEntries(work.glossary).filter((entry) =>
        includesNormalized(entry.term, normalizedQuery)
    );
}

/**
 * 検索クエリにヒットした用語（説明）一覧を返す
 */
export function getMatchedGlossaryDescriptions(
    work: Work,
    query: string,
    selectedTargets: WorkSearchTarget[]
): GlossaryEntry[] {
    if (!query.trim() || !hasGlossaryDescriptionSearchTarget(selectedTargets)) {
        return [];
    }

    const normalizedQuery = normalizeText(query.trim());
    return extractGlossaryEntries(work.glossary).filter((entry) =>
        includesNormalized(entry.description, normalizedQuery)
    );
}

/**
 * 既存互換用：ヒットした用語名（term）一覧を返す
 */
export function getMatchedGlossaryKeys(
    work: Work,
    query: string,
    selectedTargets: WorkSearchTarget[]
): string[] {
    return getMatchedGlossaryTerms(work, query, selectedTargets).map((entry) => entry.term);
}

function matchesSingleTarget(
    work: Work,
    normalizedQuery: string,
    target: WorkSearchTarget,
    workCharactersMap: Map<string, WorkCharacterSummary[]>
): boolean {
    switch (target) {
        case "title":
            return (
                includesNormalized(work.title, normalizedQuery) ||
                includesNormalized(work.kana, normalizedQuery)
            );
        case "glossary_term":
            return extractGlossaryEntries(work.glossary).some((entry) =>
                includesNormalized(entry.term, normalizedQuery)
            );
        case "glossary_description":
            return extractGlossaryEntries(work.glossary).some((entry) =>
                includesNormalized(entry.description, normalizedQuery)
            );
        case "synopsis":
            return includesNormalized(work.synopsis, normalizedQuery);
        case "overview":
            return includesNormalized(work.overview, normalizedQuery);
        case "details":
            return includesNormalized(work.details, normalizedQuery);
        case "release_date": {
            const rawMatch = includesNormalized(work.release_date, normalizedQuery);
            const formattedMatch = includesNormalized(
                formatReleaseDate(work.release_date),
                normalizedQuery
            );
            return rawMatch || formattedMatch;
        }
        case "character": {
            const characters = workCharactersMap.get(work.id) ?? [];
            return characters.some((chara) => isCharacterMatched(chara, normalizedQuery));
        }
        default:
            return false;
    }
}

export function filterWorksBySearch(
    works: Work[],
    query: string,
    selectedTargets: WorkSearchTarget[],
    workCharactersMap: Map<string, WorkCharacterSummary[]> = new Map()
): Work[] {
    if (!query.trim()) return works;

    const normalizedQuery = normalizeText(query.trim());
    const effectiveTargets = normalizeWorkSearchTargets(selectedTargets);

    return works.filter((work) =>
        effectiveTargets.some((target) =>
            matchesSingleTarget(work, normalizedQuery, target, workCharactersMap)
        )
    );
}