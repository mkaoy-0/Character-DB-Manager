// src/app/characters/utils/searchUtils.ts
import { Character } from "@/app/types/dataTypes";
import { normalizeDetailsList } from "@/app/characters/config/charaFields";
import { normalizeText } from "@/app/utils/normalizeTextUtils";

export type FieldSearchTarget =
    | "name"
    | "real_name"
    | "gender"
    | "first_person"
    | "second_person"
    | "likes"
    | "dislikes"
    | "skills"
    | "theme_color"
    | "work";

export type RelationshipSearchTarget =
    | "relationship_target"
    | "relationship_name";

export type OptionalSearchTarget =
    | "introduction"
    | "details"
    | "sample_voices"
    | "custom_field_term"
    | "custom_field_description"
    | "relationship_description"
    | "relationship_thoughts";

export type SearchTarget =
    | FieldSearchTarget
    | RelationshipSearchTarget
    | OptionalSearchTarget;

export type SearchTargetOption<T extends SearchTarget = SearchTarget> = {
    value: T;
    label: string;
};

/** 「すべて」行選択時に検索対象となる既存10項目 */
export const ALL_FIELD_SEARCH_TARGETS: FieldSearchTarget[] = [
    "name",
    "real_name",
    "gender",
    "first_person",
    "second_person",
    "likes",
    "dislikes",
    "skills",
    "theme_color",
    "work",
];

export const FIELD_SEARCH_TARGET_OPTIONS: SearchTargetOption<FieldSearchTarget>[] = [
    { value: "name", label: "名前" },
    { value: "real_name", label: "本名" },
    { value: "gender", label: "性別" },
    { value: "first_person", label: "一人称" },
    { value: "second_person", label: "二人称" },
    { value: "likes", label: "好きなもの" },
    { value: "dislikes", label: "嫌いなもの" },
    { value: "skills", label: "特技" },
    { value: "theme_color", label: "テーマカラー" },
    { value: "work", label: "作品名" },
];

export const RELATIONSHIP_SEARCH_TARGET_OPTIONS: SearchTargetOption<RelationshipSearchTarget>[] = [
    { value: "relationship_target", label: "相手名" },
    { value: "relationship_name", label: "関係性名" },
];

export const OPTIONAL_SEARCH_TARGET_OPTIONS: SearchTargetOption<OptionalSearchTarget>[] = [
    { value: "introduction", label: "紹介文" },
    { value: "details", label: "詳細" },
    { value: "sample_voices", label: "サンプルボイス" },
    { value: "custom_field_term", label: "固有項目（項目名）" },
    { value: "custom_field_description", label: "固有項目（説明）" },
    { value: "relationship_description", label: "関係性（説明）" },
    { value: "relationship_thoughts", label: "関係性（心情）" },
];

export const RELATIONSHIP_SEARCH_TARGETS: RelationshipSearchTarget[] =
    RELATIONSHIP_SEARCH_TARGET_OPTIONS.map((opt) => opt.value);

export const OPTIONAL_SEARCH_TARGETS: OptionalSearchTarget[] =
    OPTIONAL_SEARCH_TARGET_OPTIONS.map((opt) => opt.value);

/** 「全選択」ボタンで選択される文字通りの全19項目 */
export const EVERY_SEARCH_TARGETS: SearchTarget[] = [
    ...ALL_FIELD_SEARCH_TARGETS,
    ...RELATIONSHIP_SEARCH_TARGETS,
    ...OPTIONAL_SEARCH_TARGETS,
];

const SEARCH_TARGET_LABEL_MAP: Record<SearchTarget, string> = {
    name: "名前",
    real_name: "本名",
    gender: "性別",
    first_person: "一人称",
    second_person: "二人称",
    likes: "好きなもの",
    dislikes: "嫌いなもの",
    skills: "特技",
    theme_color: "テーマカラー",
    work: "作品名",
    relationship_target: "関係性(相手名)",
    relationship_name: "関係性(関係性名)",
    relationship_description: "関係性(説明)",
    relationship_thoughts: "関係性(どう思ってるか)",
    introduction: "紹介文",
    details: "詳細",
    sample_voices: "サンプルボイス",
    custom_field_term: "カスタム項目名",
    custom_field_description: "カスタム内容",
};

export function getSearchTargetLabel(target: SearchTarget): string {
    return SEARCH_TARGET_LABEL_MAP[target] ?? target;
}

export type SearchSelectionState = {
    isAll: boolean;
    targets: SearchTarget[];
};

export const INITIAL_SEARCH_SELECTION: SearchSelectionState = {
    isAll: true,
    targets: [],
};

/**
 * 実際に検索判定へ使うターゲット一覧を解決する
 */
export function resolveEffectiveSearchTargets(selection: SearchSelectionState): SearchTarget[] {
    if (selection.isAll) {
        return Array.from(
            new Set<SearchTarget>([...ALL_FIELD_SEARCH_TARGETS, ...selection.targets])
        );
    }
    if (selection.targets.length === 0) {
        return [...ALL_FIELD_SEARCH_TARGETS];
    }
    return Array.from(new Set<SearchTarget>(selection.targets));
}

/**
 * 関係性検索のいずれかが有効かどうかを判定する
 */
export function hasRelationshipSearchTarget(selection: SearchSelectionState): boolean {
    const effective = resolveEffectiveSearchTargets(selection);
    return RELATIONSHIP_SEARCH_TARGETS.some((t) => effective.includes(t));
}

/**
 * 検索クエリが「本名（real_name / real_name_kana）」にヒットしているか判定する
 */
export function isRealNameMatched(
    chara: Character,
    query: string,
    selection: SearchSelectionState
): boolean {
    if (!query.trim()) return false;
    const effectiveTargets = resolveEffectiveSearchTargets(selection);
    if (!effectiveTargets.includes("real_name")) return false;

    const normalizedQuery = normalizeText(query.trim());
    return (
        includesNormalized(chara.real_name, normalizedQuery) ||
        includesNormalized(chara.real_name_kana, normalizedQuery)
    );
}

function includesNormalized(source: unknown, normalizedQuery: string): boolean {
    return typeof source === "string" && normalizeText(source).includes(normalizedQuery);
}

function matchesSingleTarget(
    chara: Character,
    normalizedQuery: string,
    target: SearchTarget,
    charaWorksMap: Map<string, string[]>
): boolean {
    switch (target) {
        case "name":
            return (
                includesNormalized(chara.name, normalizedQuery) ||
                includesNormalized(chara.kana, normalizedQuery)
            );
        case "real_name":
            return (
                includesNormalized(chara.real_name, normalizedQuery) ||
                includesNormalized(chara.real_name_kana, normalizedQuery)
            );
        case "likes":
            return (
                Array.isArray(chara.likes) &&
                chara.likes.some((item) => includesNormalized(item, normalizedQuery))
            );
        case "dislikes":
            return (
                Array.isArray(chara.dislikes) &&
                chara.dislikes.some((item) => includesNormalized(item, normalizedQuery))
            );
        case "skills":
            return (
                Array.isArray(chara.skills) &&
                chara.skills.some((item) => includesNormalized(item, normalizedQuery))
            );
        case "first_person":
            return includesNormalized(chara.first_person, normalizedQuery);
        case "second_person":
            return includesNormalized(chara.second_person, normalizedQuery);
        case "work": {
            const titles = charaWorksMap.get(chara.id) || [];
            return titles.some((title) => includesNormalized(title, normalizedQuery));
        }
        case "theme_color":
            return includesNormalized(chara.theme_color, normalizedQuery);
        case "gender":
            return includesNormalized(chara.gender, normalizedQuery);
        case "relationship_target":
            return (
                Array.isArray(chara.relationships) &&
                chara.relationships.some((rel) => {
                    if (!rel || typeof rel !== "object") return false;
                    return includesNormalized(rel.charaName, normalizedQuery);
                })
            );
        case "relationship_name":
            return (
                Array.isArray(chara.relationships) &&
                chara.relationships.some((rel) => {
                    if (!rel || typeof rel !== "object") return false;
                    const relationType = rel.relationType;
                    if (Array.isArray(relationType)) {
                        return relationType.some((t) => includesNormalized(t, normalizedQuery));
                    }
                    return includesNormalized(relationType, normalizedQuery);
                })
            );
        case "relationship_description":
            return (
                Array.isArray(chara.relationships) &&
                chara.relationships.some((rel) => {
                    if (!rel || typeof rel !== "object") return false;
                    return includesNormalized(rel.description, normalizedQuery);
                })
            );
        case "relationship_thoughts":
            return (
                Array.isArray(chara.relationships) &&
                chara.relationships.some((rel) => {
                    if (!rel || typeof rel !== "object") return false;
                    return includesNormalized(rel.thoughts, normalizedQuery);
                })
            );
        case "introduction":
            return includesNormalized(chara.introduction, normalizedQuery);
        case "details": {
            const entries = normalizeDetailsList(chara.details);
            return entries.some(
                (entry) =>
                    includesNormalized(entry.term, normalizedQuery) ||
                    includesNormalized(entry.description, normalizedQuery) ||
                    (Array.isArray(entry.children) &&
                        entry.children.some(
                            (child) =>
                                includesNormalized(child.term, normalizedQuery) ||
                                includesNormalized(child.description, normalizedQuery)
                        ))
            );
        }
        case "sample_voices":
            return (
                Array.isArray(chara.sample_voices) &&
                chara.sample_voices.some((voice) => includesNormalized(voice, normalizedQuery))
            );
        case "custom_field_term": {
            if (!chara.custom_fields || typeof chara.custom_fields !== "object") {
                return false;
            }
            return Object.keys(chara.custom_fields).some((term) =>
                includesNormalized(term, normalizedQuery)
            );
        }
        case "custom_field_description": {
            if (!chara.custom_fields || typeof chara.custom_fields !== "object") {
                return false;
            }
            return Object.values(chara.custom_fields).some((desc) =>
                includesNormalized(desc, normalizedQuery)
            );
        }
        default:
            return false;
    }
}

/**
 * 選択された複数の検索ターゲット（OR条件）とクエリに基づいてキャラクターを絞り込む関数
 */
export function filterCharactersBySearch(
    charas: Character[],
    query: string,
    selection: SearchSelectionState,
    charaWorksMap: Map<string, string[]>
): Character[] {
    if (!query.trim()) return charas;
    const normalizedQuery = normalizeText(query.trim());
    const effectiveTargets = resolveEffectiveSearchTargets(selection);

    return charas.filter((chara) =>
        effectiveTargets.some((target) =>
            matchesSingleTarget(chara, normalizedQuery, target, charaWorksMap)
        )
    );
}

/**
 * 検索クエリにヒットした関係性アイテムのリストを抽出するヘルパー
 */
export function getMatchedRelationships(
    chara: Character,
    query: string,
    selection: SearchSelectionState
): NonNullable<Character["relationships"]> {
    if (!query.trim() || !Array.isArray(chara.relationships)) return [];
    const normalizedQuery = normalizeText(query.trim());
    const effective = resolveEffectiveSearchTargets(selection);

    const includeTarget = effective.includes("relationship_target");
    const includeName = effective.includes("relationship_name");
    const includeDescription = effective.includes("relationship_description");
    const includeThoughts = effective.includes("relationship_thoughts");

    if (!includeTarget && !includeName && !includeDescription && !includeThoughts) {
        return [];
    }

    return chara.relationships.filter((rel) => {
        if (!rel || typeof rel !== "object") return false;

        const matchTarget =
            includeTarget && includesNormalized(rel.charaName, normalizedQuery);

        const relationType = rel.relationType;
        const matchType =
            includeName &&
            (Array.isArray(relationType)
                ? relationType.some((t) => includesNormalized(t, normalizedQuery))
                : includesNormalized(relationType, normalizedQuery));

        const matchDescription =
            includeDescription && includesNormalized(rel.description, normalizedQuery);

        const matchThoughts =
            includeThoughts && includesNormalized(rel.thoughts, normalizedQuery);

        return matchTarget || matchType || matchDescription || matchThoughts;
    });
}