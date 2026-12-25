// src/app/characters/utils/searchUtils.ts
import { Character } from "@/app/types/dataTypes";
import { normalizeDetailsList } from "@/app/characters/config/charaFields";
import { normalizeText } from "@/app/utils/normalizeTextUtils";

// 検索ターゲット定義の共通型（ここをマスターにして型・選択肢・ラベルを自動派生させる）
type TargetDef<K extends string> = {
    value: K;
    label: string;
};

// 基本フィールド定義（年齢4項目＋誕生日を追加した全15項目）
const FIELD_TARGET_DEFS = [
    { value: "name", label: "名前" },
    { value: "real_name", label: "本名" },
    { value: "age", label: "年齢" },
    { value: "real_age", label: "実年齢" },
    { value: "apparent_age", label: "見た目年齢" },
    { value: "death_age", label: "享年" },
    { value: "birthday", label: "誕生日" },
    { value: "gender", label: "性別" },
    { value: "first_person", label: "一人称" },
    { value: "second_person", label: "二人称" },
    { value: "likes", label: "好きなもの" },
    { value: "dislikes", label: "嫌いなもの" },
    { value: "skills", label: "特技" },
    { value: "theme_color", label: "テーマカラー" },
    { value: "work", label: "作品名" },
] as const satisfies readonly TargetDef<string>[];

// 関係性フィールド定義
const RELATIONSHIP_TARGET_DEFS = [
    { value: "relationship_target", label: "相手名" },
    { value: "relationship_name", label: "関係性名" },
] as const satisfies readonly TargetDef<string>[];

// オプションフィールド定義
const OPTIONAL_TARGET_DEFS = [
    { value: "introduction", label: "紹介文" },
    { value: "details", label: "詳細" },
    { value: "sample_voices", label: "サンプルボイス" },
    { value: "custom_field_term", label: "キャラ固有項目（項目名）" },
    { value: "custom_field_description", label: "キャラ固有項目（説明）" },
    { value: "relationship_description", label: "関係性（説明）" },
    { value: "relationship_thoughts", label: "関係性（心情）" },
] as const satisfies readonly TargetDef<string>[];

// マスター配列から各ターゲット型を自動導出
export type FieldSearchTarget = (typeof FIELD_TARGET_DEFS)[number]["value"];
export type RelationshipSearchTarget = (typeof RELATIONSHIP_TARGET_DEFS)[number]["value"];
export type OptionalSearchTarget = (typeof OPTIONAL_TARGET_DEFS)[number]["value"];
export type SearchTarget =
    | FieldSearchTarget
    | RelationshipSearchTarget
    | OptionalSearchTarget;

export type SearchTargetOption<T extends SearchTarget = SearchTarget> = {
    value: T;
    label: string;
};

// 既存互換のためキー配列とオプション配列をマスターから生成
export const ALL_FIELD_SEARCH_TARGETS: FieldSearchTarget[] =
    FIELD_TARGET_DEFS.map((d) => d.value);

export const FIELD_SEARCH_TARGET_OPTIONS: SearchTargetOption<FieldSearchTarget>[] =
    FIELD_TARGET_DEFS.map((d) => ({ value: d.value, label: d.label }));

export const RELATIONSHIP_SEARCH_TARGET_OPTIONS: SearchTargetOption<RelationshipSearchTarget>[] =
    RELATIONSHIP_TARGET_DEFS.map((d) => ({ value: d.value, label: d.label }));

export const OPTIONAL_SEARCH_TARGET_OPTIONS: SearchTargetOption<OptionalSearchTarget>[] =
    OPTIONAL_TARGET_DEFS.map((d) => ({ value: d.value, label: d.label }));

export const RELATIONSHIP_SEARCH_TARGETS: RelationshipSearchTarget[] =
    RELATIONSHIP_TARGET_DEFS.map((d) => d.value);

export const OPTIONAL_SEARCH_TARGETS: OptionalSearchTarget[] =
    OPTIONAL_TARGET_DEFS.map((d) => d.value);

/** 「全選択」ボタンで選択される文字通りの全項目 */
export const EVERY_SEARCH_TARGETS: SearchTarget[] = [
    ...ALL_FIELD_SEARCH_TARGETS,
    ...RELATIONSHIP_SEARCH_TARGETS,
    ...OPTIONAL_SEARCH_TARGETS,
];

// ラベル表記は一旦 OPTIONS 側に統一してマスターから自動生成
const ALL_TARGET_DEFS: readonly TargetDef<SearchTarget>[] = [
    ...FIELD_TARGET_DEFS,
    ...RELATIONSHIP_TARGET_DEFS,
    ...OPTIONAL_TARGET_DEFS,
];

const SEARCH_TARGET_LABEL_MAP = Object.fromEntries(
    ALL_TARGET_DEFS.map((d) => [d.value, d.label])
) as Record<SearchTarget, string>;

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

// 年齢検索用に「歳 / 才」の有無を吸収した比較候補を生成する
function buildAgeSearchCandidates(value: string): string[] {
    const normalized = normalizeText(value).trim();
    if (!normalized) return [];

    const stripped = normalized.replace(/(歳|才)$/g, "").trim();
    const candidates = new Set<string>([normalized]);
    if (stripped) {
        candidates.add(stripped);
        candidates.add(`${stripped}歳`);
        candidates.add(`${stripped}才`);
    }
    return Array.from(candidates);
}

// 年齢4項目（年齢・実年齢・見た目年齢・享年）の相互ヒット判定
function matchesAgeField(source: unknown, normalizedQuery: string): boolean {
    if (typeof source !== "string" || !source.trim()) return false;

    const sourceCandidates = buildAgeSearchCandidates(source);
    const queryCandidates = buildAgeSearchCandidates(normalizedQuery);

    return sourceCandidates.some((src) =>
        queryCandidates.some((q) => src.includes(q) || q.includes(src))
    );
}

// mmdd の連結文字列は桁またぎ誤爆の原因になるため candidates から外す
function buildBirthdaySearchCandidates(birthday: unknown): { mmdd: string; labels: string[] } | null {
    if (typeof birthday !== "string") return null;
    const digits = birthday.replace(/\D/g, "");
    if (digits.length < 4) return null;

    const mmdd = digits.slice(0, 4);
    const monthNum = parseInt(mmdd.slice(0, 2), 10);
    const dayNum = parseInt(mmdd.slice(2, 4), 10);
    if (Number.isNaN(monthNum) || Number.isNaN(dayNum)) return null;

    const labels = [
        `${monthNum}月${dayNum}日`,
        `${mmdd.slice(0, 2)}月${mmdd.slice(2, 4)}日`,
        `${monthNum}/${dayNum}`,
        `${mmdd.slice(0, 2)}/${mmdd.slice(2, 4)}`,
    ].map((c) => normalizeText(c));

    return { mmdd, labels };
}

function matchesSingleTarget(
    chara: Character,
    normalizedQuery: string,
    target: SearchTarget,
    charaWorksMap: Map<string, string[]>,
    charaWorkSearchMap?: Map<string, string[]>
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
        // 年齢4項目の検索（DBが "20" でも検索語が "20歳" でもヒット）
        case "age":
            return matchesAgeField(chara.age, normalizedQuery);
        case "real_age":
            return matchesAgeField(chara.real_age, normalizedQuery);
        case "apparent_age":
            return matchesAgeField(chara.apparent_age, normalizedQuery);
        case "death_age":
            return matchesAgeField(chara.death_age, normalizedQuery);
        // 誕生日の検索（MMDD と 〇月〇日 / 〇/〇 の両方に対応）
        case "birthday": {
            const parsed = buildBirthdaySearchCandidates(chara.birthday);
            if (!parsed) {
                return includesNormalized(chara.birthday, normalizedQuery);
            }
            // 4桁の数字クエリ（例: "1105"）は MMDD 完全一致で判定して桁またぎ誤爆を防ぐ
            const queryDigits = normalizedQuery.replace(/\D/g, "");
            if (/^\d{4}$/.test(normalizedQuery) && queryDigits === parsed.mmdd) {
                return true;
            }
            // それ以外（例: "05", "11/05", "11月5日"）は表記候補に対して部分一致
            return parsed.labels.some((label) => label.includes(normalizedQuery));
        }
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
            const candidates =
                charaWorkSearchMap?.get(chara.id) ?? charaWorksMap.get(chara.id) ?? [];
            return candidates.some((title) => includesNormalized(title, normalizedQuery));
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
    charaWorksMap: Map<string, string[]>,
    charaWorkSearchMap?: Map<string, string[]>
): Character[] {
    if (!query.trim()) return charas;
    const normalizedQuery = normalizeText(query.trim());
    const effectiveTargets = resolveEffectiveSearchTargets(selection);

    return charas.filter((chara) =>
        effectiveTargets.some((target) =>
            matchesSingleTarget(
                chara,
                normalizedQuery,
                target,
                charaWorksMap,
                charaWorkSearchMap
            )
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
