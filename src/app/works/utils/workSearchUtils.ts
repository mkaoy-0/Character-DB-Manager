// src/app/works/utils/workSearchUtils.ts
import { HierarchicalEntry, Work } from "@/app/types/dataTypes";
import { normalizeText } from "@/app/utils/normalizeTextUtils";
import { formatReleaseDate } from "@/app/works/utils/releaseDateUtils";
import { WorkCharacterSummary } from "../hooks/useFetchWorkCharacters";

// glossary は term / description / children を一括検索するため統合
export type WorkSearchTarget =
    | "title"
    | "glossary"
    | "character"
    | "release_date"
    | "synopsis"
    | "overview"
    | "details";

export type WorkSearchTargetOption = {
    value: WorkSearchTarget;
    label: string;
};

export const BASIC_WORK_SEARCH_TARGET_OPTIONS: WorkSearchTargetOption[] = [
    { value: "title", label: "作品名" },
    { value: "release_date", label: "発足日" },
    { value: "character", label: "登場キャラ" },
];

export const LONG_TEXT_WORK_SEARCH_TARGET_OPTIONS: WorkSearchTargetOption[] = [
    { value: "glossary", label: "用語" },
    { value: "synopsis", label: "あらすじ" },
    { value: "overview", label: "概要" },
    { value: "details", label: "詳細" },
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
    glossary: "用語",
    synopsis: "あらすじ",
    overview: "概要",
    details: "詳細",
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

// 階層配列（親＋子）または旧オブジェクトから全テキストを抽出
function extractHierarchicalEntries(raw: unknown): HierarchicalEntry[] {
    if (!raw || typeof raw !== "object") {
        return [];
    }

    if (Array.isArray(raw)) {
        return raw
            .filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
            .map((item) => {
                const children = Array.isArray(item.children)
                    ? item.children
                        .filter((child): child is Record<string, unknown> => !!child && typeof child === "object")
                        .map((child) => ({
                            term: typeof child.term === "string" ? child.term : "",
                            description: typeof child.description === "string" ? child.description : "",
                        }))
                    : [];

                return {
                    term: typeof item.term === "string" ? item.term : "",
                    description: typeof item.description === "string" ? item.description : "",
                    children,
                };
            });
    }

    // 移行中の旧 Record<string, string> 互換
    return Object.entries(raw as Record<string, unknown>).map(([term, desc]) => ({
        term,
        description: typeof desc === "string" ? desc : "",
        children: [],
    }));
}

function matchesHierarchicalEntry(entry: HierarchicalEntry, normalizedQuery: string): boolean {
    if (
        includesNormalized(entry.term, normalizedQuery) ||
        includesNormalized(entry.description, normalizedQuery)
    ) {
        return true;
    }

    return entry.children.some(
        (child) =>
            includesNormalized(child.term, normalizedQuery) ||
            includesNormalized(child.description, normalizedQuery)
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
 * 既存互換用：ヒットした用語名（term）一覧を返す（親＋子）
 */
export function getMatchedGlossaryKeys(
    work: Work,
    query: string,
    selectedTargets: WorkSearchTarget[]
): string[] {
    if (!query.trim() || !hasGlossarySearchTarget(selectedTargets)) {
        return [];
    }

    const normalizedQuery = normalizeText(query.trim());
    const entries = extractHierarchicalEntries(work.glossary);
    const matchedTerms: string[] = [];

    for (const entry of entries) {
        if (
            includesNormalized(entry.term, normalizedQuery) ||
            includesNormalized(entry.description, normalizedQuery)
        ) {
            if (entry.term) matchedTerms.push(entry.term);
        }
        for (const child of entry.children) {
            if (
                includesNormalized(child.term, normalizedQuery) ||
                includesNormalized(child.description, normalizedQuery)
            ) {
                if (child.term) matchedTerms.push(child.term);
            }
        }
    }

    return Array.from(new Set(matchedTerms));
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
        case "glossary":
            return extractHierarchicalEntries(work.glossary).some((entry) =>
                matchesHierarchicalEntry(entry, normalizedQuery)
            );
        case "synopsis":
            return includesNormalized(work.synopsis, normalizedQuery);
        case "overview":
            return includesNormalized(work.overview, normalizedQuery);
        case "details":
            if (typeof work.details === "string") {
                return includesNormalized(work.details, normalizedQuery);
            }
            return extractHierarchicalEntries(work.details).some((entry) =>
                matchesHierarchicalEntry(entry, normalizedQuery)
            );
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
