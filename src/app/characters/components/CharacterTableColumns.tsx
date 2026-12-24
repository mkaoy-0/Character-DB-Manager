// src/app/characters/components/characterTableColumns.tsx
import { ReactNode } from "react";
import { Character } from "@/app/types/dataTypes";
import { TD_CENTER, TD_LEFT, ELEMENT_TEXT, renderTagList_table, renderColorBadge, HiddenIcon } from "@/app/components/StyleDesign";
import { formatBirthday } from "../utils/birthdayUtils";
import { COLOR_MAP } from "@/app/types/colorMap";
import { getMatchedRelationships, isRealNameMatched, SearchSelectionState } from "../utils/searchUtils";
import { SortField } from "../utils/sortUtils";
import { formatDateTime } from "../../utils/dateUtils";
import { ColumnVisibility } from "./FilterPanel";
import { RenderGenderDisplay } from "./RenderGenderDisplay";
import { formatAgeSuffix } from "../utils/ageUtils";

export type CharacterTableColumn = {
    key: string;
    label: string;
    show: boolean;
    tdClassName?: string;
    render: (chara: Character, titles: string[]) => ReactNode;
};

type CreateCharacterTableColumnsParams = {
    visibleColumns: ColumnVisibility;
    isRelationshipSearch: boolean;
    searchQuery: string;
    searchSelection: SearchSelectionState;
    sortField: SortField;
};

// 年齢カラム下部に表示する補足年齢（実・見・享）を組み立てる
function buildSubAgeItems(chara: Character): string[] {
    const baseFormatted = formatAgeSuffix(chara.age)?.trim() || "";
    const baseRaw = chara.age?.trim() || "";

    const defs: { label: string; value?: string | null }[] = [
        { label: "実", value: chara.real_age },
        { label: "見", value: chara.apparent_age },
        { label: "享", value: chara.death_age },
    ];

    const items: string[] = [];

    for (const { label, value } of defs) {
        const raw = value?.trim();
        if (!raw) continue;

        const formatted = formatAgeSuffix(raw)?.trim() || raw;
        // 年齢と同一（生値または接尾辞整形後が一致）なら非表示
        if (raw === baseRaw || (baseFormatted && formatted === baseFormatted)) {
            continue;
        }
        items.push(`${label}:${formatted}`);
    }

    return items;
}

export function createCharacterTableColumns({
    visibleColumns,
    isRelationshipSearch,
    searchQuery,
    searchSelection,
    sortField,
}: CreateCharacterTableColumnsParams): CharacterTableColumn[] {
    return [
        {
            key: "icon",
            label: "アイコン",
            show: true,
            tdClassName: TD_CENTER,
            render: (chara: Character) => (
                <img
                    src={chara.image_urls?.[0] || "/no-image.png"}
                    alt={chara.name}
                    className="w-14 h-14 object-cover mx-auto"
                    loading="lazy"
                />
            ),
        },
        {
            key: "name",
            label: "名前",
            show: true,
            tdClassName: `${TD_LEFT} !whitespace-normal max-w-[230px] min-w-[180px]`,
            render: (chara: Character) => {
                const showRealName =
                    sortField === "real_name" ||
                    isRealNameMatched(chara, searchQuery, searchSelection);
                const subName = showRealName
                    ? (chara.real_name || chara.kana)
                    : chara.kana;

                return (
                    <>
                        <div className="font-bold flex items-center gap-3 flex-wrap">
                            <span>{chara.name}</span>
                            {chara.show_character === false && <HiddenIcon />}
                        </div>
                        {subName && subName !== chara.name && (
                            <div className={ELEMENT_TEXT(500)}>{subName}</div>
                        )}
                    </>
                );
            },
        },
        {
            key: "relationship",
            label: "関係性",
            show: isRelationshipSearch, // 関係性検索中のときだけ表示
            tdClassName: `${TD_CENTER} bg-blue-50/10 py-2`,
            render: (chara: Character) => {
                const matchedRels = getMatchedRelationships(chara, searchQuery, searchSelection);
                if (matchedRels.length === 0) {
                    return <span className={ELEMENT_TEXT(400)}>-</span>;
                }
                return (
                    <div className="flex flex-col gap-1.5 text-left max-w-[220px] mx-auto my-1">
                        {matchedRels.map((rel, idx) => {
                            const typeStr = Array.isArray(rel.relationType)
                                ? rel.relationType.join(", ")
                                : (rel.relationType || "");
                            const avatarUrl = rel.imageUrl && rel.imageUrl.trim() !== "" ? rel.imageUrl : "/no-image.png";
                            return (
                                <div key={idx} className="flex items-center gap-2 bg-white border border-gray-200 p-1.5 rounded-md text-xs shadow-2xs">
                                    <img
                                        src={avatarUrl}
                                        alt={rel.charaName || "相手"}
                                        className="w-7 h-7 object-cover rounded-full shrink-0"
                                        loading="lazy"
                                    />
                                    <div className="overflow-hidden">
                                        <div className="font-bold truncate text-gray-800">{rel.charaName || "名前なし"}</div>
                                        <div className="text-gray-500 truncate text-[10px]">{typeStr}</div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                );
            },
        },
        {
            key: "gender",
            label: "性別",
            show: visibleColumns.gender,
            tdClassName: TD_CENTER,
            render: (chara: Character) => <span className="text-gray-700">{RenderGenderDisplay(chara.gender ?? undefined)}</span>,
        },
        {
            key: "age",
            label: "年齢",
            show: visibleColumns.age,
            tdClassName: `${TD_CENTER} !whitespace-normal max-w-[200px] min-w-[96px]`,
            render: (chara: Character) => {
                // 空欄・年齢と同一の項目を除外して補足リストを生成
                const subAgeItems = buildSubAgeItems(chara);

                return (
                    <>
                        <div>{formatAgeSuffix(chara.age) || "-"}</div>
                        {/* 複数ある場合は1行ずつ改行して表示 */}
                        {subAgeItems.length > 0 && (
                            <div className={`${ELEMENT_TEXT(500)} leading-snug mt-0.5 space-y-0.5`}>
                                {subAgeItems.map((item) => (
                                    <div key={item} className="break-words">
                                        {item}
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                );
            },
        },
        {
            key: "height",
            label: "身長",
            show: visibleColumns.height,
            tdClassName: TD_CENTER,
            render: (chara: Character) => (chara.height ? `${chara.height} cm` : "-"),
        },
        {
            key: "birthday",
            label: "誕生日",
            show: visibleColumns.birthday,
            tdClassName: TD_CENTER,
            render: (chara: Character) => formatBirthday(chara.birthday || "") || "-",
        },
        {
            key: "firstPerson",
            label: "一人称",
            show: visibleColumns.firstPerson,
            tdClassName: TD_CENTER,
            render: (chara: Character) => <span className={ELEMENT_TEXT(600)}>{chara.first_person || "-"}</span>,
        },
        {
            key: "secondPerson",
            label: "二人称",
            show: visibleColumns.secondPerson,
            tdClassName: TD_CENTER,
            render: (chara: Character) => <span className={ELEMENT_TEXT(600)}>{chara.second_person || "-"}</span>,
        },
        {
            key: "likes",
            label: "好きなもの",
            show: visibleColumns.likes,
            tdClassName: TD_CENTER,
            render: (chara: Character) => renderTagList_table(chara.likes ?? undefined),
        },
        {
            key: "dislikes",
            label: "嫌いなもの",
            show: visibleColumns.dislikes,
            tdClassName: TD_CENTER,
            render: (chara: Character) => renderTagList_table(chara.dislikes ?? undefined),
        },
        {
            key: "skills",
            label: "特技",
            show: visibleColumns.skills,
            tdClassName: TD_CENTER,
            render: (chara: Character) => renderTagList_table(chara.skills ?? undefined),
        },
        {
            key: "themeColor",
            label: "イメージカラー",
            show: visibleColumns.themeColor,
            tdClassName: TD_CENTER,
            render: (chara: Character) =>
                chara.theme_color ? renderColorBadge(chara.theme_color, chara.theme_color, true) : <span className={ELEMENT_TEXT(400)}>-</span>,
        },
        {
            key: "themeCategory",
            label: "色分類",
            show: visibleColumns.themeCategory,
            tdClassName: TD_CENTER,
            render: (chara: Character) =>
                chara.theme_category && COLOR_MAP[chara.theme_category] ? (
                    renderColorBadge(chara.theme_category, COLOR_MAP[chara.theme_category], false)
                ) : (
                    <span className={ELEMENT_TEXT(400)}>-</span>
                ),
        },
        {
            key: "works",
            label: "登場作品",
            show: visibleColumns.works,
            tdClassName: TD_CENTER,
            render: (chara: Character, titles: string[]) => renderTagList_table(titles),
        },
        {
            key: "timestamps",
            label: "更新 / 作成日時",
            show: visibleColumns.timestamps,
            tdClassName: TD_CENTER,
            render: (chara: Character) => (
                <div
                    className={`${ELEMENT_TEXT(400)} flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center`}
                >
                    <div className="whitespace-nowrap">
                        <span className="text-[10px] mr-1">更新:</span>
                        {formatDateTime(chara.updated_at)}
                    </div>
                    <div className="whitespace-nowrap">
                        <span className="text-[10px] mr-1">作成:</span>
                        {formatDateTime(chara.created_at)}
                    </div>
                </div>
            ),
        },
    ];
}
