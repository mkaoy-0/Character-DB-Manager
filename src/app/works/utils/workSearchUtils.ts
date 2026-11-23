// src/app/works/utils/workSearchUtils.ts
import { Work } from "@/app/types/dataTypes";
import { normalizeText } from "@/app/utils/normalizeTextUtils";
import { formatReleaseDate } from "@/app/works/utils/releaseDateUtils";
import { WorkCharacterSummary } from "../hooks/useFetchWorkCharacters";

export type WorkSearchTarget =
    | "title"
    | "glossary"
    | "character"
    | "release_date";

export type WorkSearchTargetOption = {
    value: WorkSearchTarget;
    label: string;
};

export const WORK_SEARCH_TARGET_OPTIONS: WorkSearchTargetOption[] = [
    { value: "title", label: "作品名" },
    { value: "glossary", label: "用語" },
    { value: "character", label: "登場キャラ" },
    { value: "release_date", label: "リリース日 / 発足日" },
];

const SEARCH_TARGET_LABEL_MAP: Record<WorkSearchTarget, string> = {
    title: "作品名",
    glossary: "用語",
    character: "登場キャラ",
    release_date: "リリース日 / 発足日",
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

export function hasGlossarySearchTarget(targets: WorkSearchTarget[]): boolean {
    return targets.includes("glossary");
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
 * 検索クエリにヒットした glossary のキー（用語名）一覧を返す
 */
export function getMatchedGlossaryKeys(
    work: Work,
    query: string,
    selectedTargets: WorkSearchTarget[]
): string[] {
    if (!query.trim() || !hasGlossarySearchTarget(selectedTargets)) {
        return [];
    }
    if (!work.glossary || typeof work.glossary !== "object") {
        return [];
    }

    const normalizedQuery = normalizeText(query.trim());
    return Object.keys(work.glossary).filter((term) =>
        includesNormalized(term, normalizedQuery)
    );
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
        case "glossary": {
            if (!work.glossary || typeof work.glossary !== "object") return false;
            return Object.keys(work.glossary).some((term) =>
                includesNormalized(term, normalizedQuery)
            );
        }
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