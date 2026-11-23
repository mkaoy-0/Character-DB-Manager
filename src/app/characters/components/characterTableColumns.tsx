// src/app/characters/components/characterTableColumns.tsx
import { ReactNode } from "react";
import { Character } from "@/app/types/dataTypes";
import * as Style_allChara from "@/app/characters/components/Style_allChara";
import { formatBirthday } from "../utils/birthdayUtils";
import { COLOR_MAP } from "@/app/types/colorMap";
import { getMatchedRelationships, SearchSelectionState } from "../utils/searchUtils";
import { formatDateTime } from "../utils/dateUtils";
import { ColumnVisibility } from "./FilterPanel";
import { RenderGenderDisplay } from "./RenderGenderDisplay";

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
};

export function createCharacterTableColumns({
    visibleColumns,
    isRelationshipSearch,
    searchQuery,
    searchSelection,
}: CreateCharacterTableColumnsParams): CharacterTableColumn[] {
    return [
        {
            key: "icon",
            label: "アイコン",
            show: true,
            tdClassName: Style_allChara.TD_CENTER,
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
            tdClassName: Style_allChara.TD_LEFT,
            render: (chara: Character) => (
                <>
                    <div className="font-bold">{chara.name}</div>
                    {chara.real_name && chara.real_name !== chara.name && (
                        <div className={Style_allChara.ELEMENT_TEXT(500)}>{chara.real_name}</div>
                    )}
                </>
            ),
        },
        {
            key: "relationship",
            label: "関係性",
            show: isRelationshipSearch, // 関係性検索中のときだけ表示
            tdClassName: `${Style_allChara.TD_CENTER} bg-blue-50/10 py-2`,
            render: (chara: Character) => {
                const matchedRels = getMatchedRelationships(chara, searchQuery, searchSelection);
                if (matchedRels.length === 0) {
                    return <span className={Style_allChara.ELEMENT_TEXT(400)}>-</span>;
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
            tdClassName: Style_allChara.TD_CENTER,
            render: (chara: Character) => <span className="text-gray-700">{RenderGenderDisplay(chara.gender)}</span>,
        },
        {
            key: "age",
            label: "年齢",
            show: visibleColumns.age,
            tdClassName: Style_allChara.TD_CENTER,
            render: (chara: Character) => (
                <>
                    <div>{chara.age || "-"}</div>
                    {chara.real_age && chara.real_age !== chara.age && (
                        <div className={Style_allChara.ELEMENT_TEXT(500)}>（{chara.real_age}）</div>
                    )}
                </>
            ),
        },
        {
            key: "height",
            label: "身長",
            show: visibleColumns.height,
            tdClassName: Style_allChara.TD_CENTER,
            render: (chara: Character) => (chara.height ? `${chara.height} cm` : "-"),
        },
        {
            key: "birthday",
            label: "誕生日",
            show: visibleColumns.birthday,
            tdClassName: Style_allChara.TD_CENTER,
            render: (chara: Character) => formatBirthday(chara.birthday || "") || "-",
        },
        {
            key: "firstPerson",
            label: "一人称",
            show: visibleColumns.firstPerson,
            tdClassName: Style_allChara.TD_CENTER,
            render: (chara: Character) => <span className={Style_allChara.ELEMENT_TEXT(600)}>{chara.first_person || "-"}</span>,
        },
        {
            key: "secondPerson",
            label: "二人称",
            show: visibleColumns.secondPerson,
            tdClassName: Style_allChara.TD_CENTER,
            render: (chara: Character) => <span className={Style_allChara.ELEMENT_TEXT(600)}>{chara.second_person || "-"}</span>,
        },
        {
            key: "likes",
            label: "好きなもの",
            show: visibleColumns.likes,
            tdClassName: Style_allChara.TD_CENTER,
            render: (chara: Character) => Style_allChara.renderTagList(chara.likes),
        },
        {
            key: "dislikes",
            label: "嫌いなもの",
            show: visibleColumns.dislikes,
            tdClassName: Style_allChara.TD_CENTER,
            render: (chara: Character) => Style_allChara.renderTagList(chara.dislikes),
        },
        {
            key: "skills",
            label: "特技",
            show: visibleColumns.skills,
            tdClassName: Style_allChara.TD_CENTER,
            render: (chara: Character) => Style_allChara.renderTagList(chara.skills),
        },
        {
            key: "themeColor",
            label: "イメージカラー",
            show: visibleColumns.themeColor,
            tdClassName: Style_allChara.TD_CENTER,
            render: (chara: Character) =>
                chara.theme_color ? Style_allChara.renderColorBadge(chara.theme_color, chara.theme_color, true) : <span className={Style_allChara.ELEMENT_TEXT(400)}>-</span>,
        },
        {
            key: "themeCategory",
            label: "色分類",
            show: visibleColumns.themeCategory,
            tdClassName: Style_allChara.TD_CENTER,
            render: (chara: Character) =>
                chara.theme_category && COLOR_MAP[chara.theme_category] ? (
                    Style_allChara.renderColorBadge(chara.theme_category, COLOR_MAP[chara.theme_category], false)
                ) : (
                    <span className={Style_allChara.ELEMENT_TEXT(400)}>-</span>
                ),
        },
        {
            key: "works",
            label: "登場作品",
            show: visibleColumns.works,
            tdClassName: Style_allChara.TD_CENTER,
            render: (chara: Character, titles: string[]) => Style_allChara.renderTagList(titles),
        },
        {
            key: "timestamps",
            label: "更新 / 作成日時",
            show: visibleColumns.timestamps,
            tdClassName: Style_allChara.TD_CENTER,
            render: (chara: Character) => (
                <div
                    className={`${Style_allChara.ELEMENT_TEXT(400)} flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center`}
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