// src/app/characters/components/searchUtils.ts
import { Character } from "@/app/types/dataTypes";

export type SearchTarget = 
    | "all"
    | "name"
    | "real_name"
    | "likes"
    | "dislikes"
    | "skills"
    | "first_person"
    | "second_person"
    | "work"
    | "relationship_target"
    | "relationship_name"
    | "theme_color"
    | "gender";

/**
 * 検索ターゲットとクエリに基づいてキャラクターを絞り込む関数
 */
export function filterCharactersBySearch(
    charas: Character[],
    query: string,
    target: SearchTarget,
    charaWorksMap: Map<string, string[]>
): Character[] {
    if (!query.trim()) return charas;
    const lowerQuery = query.toLowerCase().trim();

    return charas.filter((chara) => {
        switch (target) {
            case "name":
                return (
                    chara.name?.toLowerCase().includes(lowerQuery) ||
                    chara.kana?.toLowerCase().includes(lowerQuery)
                );
            case "real_name":
                return (
                    chara.real_name?.toLowerCase().includes(lowerQuery) ||
                    chara.real_name_kana?.toLowerCase().includes(lowerQuery)
                );
            case "likes":
                return Array.isArray(chara.likes) && chara.likes.some(item => item.toLowerCase().includes(lowerQuery));
            case "dislikes":
                return Array.isArray(chara.dislikes) && chara.dislikes.some(item => item.toLowerCase().includes(lowerQuery));
            case "skills":
                return Array.isArray(chara.skills) && chara.skills.some(item => item.toLowerCase().includes(lowerQuery));
            case "first_person":
                return chara.first_person?.toLowerCase().includes(lowerQuery) || false;
            case "second_person":
                return chara.second_person?.toLowerCase().includes(lowerQuery) || false;
            case "work": {
                const titles = charaWorksMap.get(chara.id) || [];
                return titles.some(title => title.toLowerCase().includes(lowerQuery));
            }
            case "theme_color":
                return chara.theme_color?.toLowerCase().includes(lowerQuery) || false;
            case "gender":
                return chara.gender?.toLowerCase().includes(lowerQuery) || false;
            case "relationship_target": {
                return Array.isArray(chara.relationships) && chara.relationships.some((rel: any) => {
                    if (!rel || typeof rel !== "object") return false;
                    const charaName = rel?.charaName;
                    return typeof charaName === "string" && charaName.toLowerCase().includes(lowerQuery);
                });
            }
            case "relationship_name": {
                return Array.isArray(chara.relationships) && chara.relationships.some((rel: any) => {
                    if (!rel || typeof rel !== "object") return false;
                    const relationType = rel?.relationType;
                    
                    if (Array.isArray(relationType)) {
                        return relationType.some((t: any) => typeof t === "string" && t.toLowerCase().includes(lowerQuery));
                    }
                    return typeof relationType === "string" && relationType.toLowerCase().includes(lowerQuery);
                });
            }
            case "all":
            default: {
                const matchName = chara.name?.toLowerCase().includes(lowerQuery) || chara.kana?.toLowerCase().includes(lowerQuery);
                const matchRealName = chara.real_name?.toLowerCase().includes(lowerQuery) || chara.real_name_kana?.toLowerCase().includes(lowerQuery);
                const matchLikes = Array.isArray(chara.likes) && chara.likes.some(item => item.toLowerCase().includes(lowerQuery));
                const matchDislikes = Array.isArray(chara.dislikes) && chara.dislikes.some(item => item.toLowerCase().includes(lowerQuery));
                const matchSkills = Array.isArray(chara.skills) && chara.skills.some(item => item.toLowerCase().includes(lowerQuery));
                const matchFirst = chara.first_person?.toLowerCase().includes(lowerQuery);
                const matchSecond = chara.second_person?.toLowerCase().includes(lowerQuery);
                const matchColor = chara.theme_color?.toLowerCase().includes(lowerQuery);
                const matchGender = chara.gender?.toLowerCase().includes(lowerQuery);
                
                const titles = charaWorksMap.get(chara.id) || [];
                const matchWork = titles.some(title => title.toLowerCase().includes(lowerQuery));

                const matchRel = Array.isArray(chara.relationships) && chara.relationships.some((rel: any) => {
                    if (!rel || typeof rel !== "object") return false;
                    const charaName = rel?.charaName;
                    const relationType = rel?.relationType;

                    const matchTargetName = typeof charaName === "string" && charaName.toLowerCase().includes(lowerQuery);
                    
                    const matchRelType = Array.isArray(relationType)
                        ? relationType.some((t: any) => typeof t === "string" && t.toLowerCase().includes(lowerQuery))
                        : (typeof relationType === "string" && relationType.toLowerCase().includes(lowerQuery));

                    return matchTargetName || matchRelType;
                });

                return Boolean(
                    matchName || matchRealName || matchLikes || matchDislikes ||
                    matchSkills || matchFirst || matchSecond || matchColor || matchGender || matchWork || matchRel
                );
            }
        }
    });
}

/**
 * 検索クエリにヒットした関係性アイテムのリストを抽出するヘルパー
 */
export function getMatchedRelationships(chara: Character, query: string, target: SearchTarget): any[] {
    if (!query.trim() || !Array.isArray(chara.relationships)) return [];
    const lowerQuery = query.toLowerCase().trim();

    return chara.relationships.filter((rel: any) => {
        if (!rel || typeof rel !== "object") return false;
        const charaName = rel?.charaName || "";
        const relationType = rel?.relationType;

        const matchTarget = typeof charaName === "string" && charaName.toLowerCase().includes(lowerQuery);
        const matchType = Array.isArray(relationType)
            ? relationType.some((t: any) => typeof t === "string" && t.toLowerCase().includes(lowerQuery))
            : (typeof relationType === "string" && relationType.toLowerCase().includes(lowerQuery));

        if (target === "relationship_target") return matchTarget;
        if (target === "relationship_name") return matchType;
        if (target === "all") return matchTarget || matchType;

        // 他のフィールド（名前や趣味など）で検索されている場合は、関係性の詳細表示は出さない（あるいは必要に応じて調整）
        return false;
    });
}