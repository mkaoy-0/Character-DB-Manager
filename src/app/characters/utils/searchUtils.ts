// src/app/characters/components/searchUtils.ts
import { Character } from "@/app/types/dataTypes";

export type FieldSearchTarget =
    | "name"
    | "real_name"
    | "likes"
    | "dislikes"
    | "skills"
    | "first_person"
    | "second_person"
    | "work"
    | "theme_color"
    | "gender";

export type RelationshipSearchTarget =
    | "relationship_target"
    | "relationship_name";

export type SearchTarget = FieldSearchTarget | RelationshipSearchTarget;

export type SearchTargetOption = {
    value: SearchTarget;
    label: string;
};

// 「すべて」選択時に検索対象となる通常項目（関係性は別途選択）
export const ALL_FIELD_SEARCH_TARGETS: FieldSearchTarget[] = [
    "name",
    "real_name",
    "gender",
    "theme_color",
    "likes",
    "dislikes",
    "skills",
    "first_person",
    "second_person",
    "work",
];

export const FIELD_SEARCH_TARGET_OPTIONS: SearchTargetOption[] = [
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

export const RELATIONSHIP_SEARCH_TARGET_OPTIONS: {
    value: RelationshipSearchTarget;
    label: string;
}[] = [
        { value: "relationship_target", label: "相手名" },
        { value: "relationship_name", label: "関係性名" },
    ];

const SEARCH_TARGET_LABEL_MAP: Record<SearchTarget, string> = {
    name: "名前",
    real_name: "本名",
    gender: "性別",
    theme_color: "テーマカラー",
    likes: "好きなもの",
    dislikes: "嫌いなもの",
    skills: "特技",
    first_person: "一人称",
    second_person: "二人称",
    work: "作品名",
    relationship_target: "関係性(相手名)",
    relationship_name: "関係性(関係性名)",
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
        return Array.from(new Set<SearchTarget>([...ALL_FIELD_SEARCH_TARGETS, ...selection.targets]));
    }
    if (selection.targets.length === 0) {
        return [...ALL_FIELD_SEARCH_TARGETS];
    }
    return selection.targets;
}

/**
 * 関係性検索が有効かどうかを判定する
 */
export function hasRelationshipSearchTarget(selection: SearchSelectionState): boolean {
    return selection.targets.some(
        (t) => t === "relationship_target" || t === "relationship_name"
    );
}

function matchesSingleTarget(
    chara: Character,
    lowerQuery: string,
    target: SearchTarget,
    charaWorksMap: Map<string, string[]>
): boolean {
    switch (target) {
        case "name":
            return Boolean(
                chara.name?.toLowerCase().includes(lowerQuery) ||
                chara.kana?.toLowerCase().includes(lowerQuery)
            );
        case "real_name":
            return Boolean(
                chara.real_name?.toLowerCase().includes(lowerQuery) ||
                chara.real_name_kana?.toLowerCase().includes(lowerQuery)
            );
        case "likes":
            return Array.isArray(chara.likes) && chara.likes.some((item) => item.toLowerCase().includes(lowerQuery));
        case "dislikes":
            return Array.isArray(chara.dislikes) && chara.dislikes.some((item) => item.toLowerCase().includes(lowerQuery));
        case "skills":
            return Array.isArray(chara.skills) && chara.skills.some((item) => item.toLowerCase().includes(lowerQuery));
        case "first_person":
            return Boolean(chara.first_person?.toLowerCase().includes(lowerQuery));
        case "second_person":
            return Boolean(chara.second_person?.toLowerCase().includes(lowerQuery));
        case "work": {
            const titles = charaWorksMap.get(chara.id) || [];
            return titles.some((title) => title.toLowerCase().includes(lowerQuery));
        }
        case "theme_color":
            return Boolean(chara.theme_color?.toLowerCase().includes(lowerQuery));
        case "gender":
            return Boolean(chara.gender?.toLowerCase().includes(lowerQuery));
        case "relationship_target":
            return (
                Array.isArray(chara.relationships) &&
                chara.relationships.some((rel: any) => {
                    if (!rel || typeof rel !== "object") return false;
                    const charaName = rel?.charaName;
                    return typeof charaName === "string" && charaName.toLowerCase().includes(lowerQuery);
                })
            );
        case "relationship_name":
            return (
                Array.isArray(chara.relationships) &&
                chara.relationships.some((rel: any) => {
                    if (!rel || typeof rel !== "object") return false;
                    const relationType = rel?.relationType;
                    if (Array.isArray(relationType)) {
                        return relationType.some((t: any) => typeof t === "string" && t.toLowerCase().includes(lowerQuery));
                    }
                    return typeof relationType === "string" && relationType.toLowerCase().includes(lowerQuery);
                })
            );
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
    const lowerQuery = query.toLowerCase().trim();
    const effectiveTargets = resolveEffectiveSearchTargets(selection);

    return charas.filter((chara) =>
        effectiveTargets.some((target) =>
            matchesSingleTarget(chara, lowerQuery, target, charaWorksMap)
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
): any[] {
    if (!query.trim() || !Array.isArray(chara.relationships)) return [];
    const lowerQuery = query.toLowerCase().trim();

    const includeTarget = selection.targets.includes("relationship_target");
    const includeName = selection.targets.includes("relationship_name");
    if (!includeTarget && !includeName) return [];

    return chara.relationships.filter((rel: any) => {
        if (!rel || typeof rel !== "object") return false;
        const charaName = rel?.charaName || "";
        const relationType = rel?.relationType;

        const matchTarget =
            includeTarget && typeof charaName === "string" && charaName.toLowerCase().includes(lowerQuery);
        const matchType =
            includeName &&
            (Array.isArray(relationType)
                ? relationType.some((t: any) => typeof t === "string" && t.toLowerCase().includes(lowerQuery))
                : typeof relationType === "string" && relationType.toLowerCase().includes(lowerQuery));

        return matchTarget || matchType;
    });
}