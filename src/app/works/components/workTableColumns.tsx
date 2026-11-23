// src/app/works/components/workTableColumns.tsx
import { ReactNode } from "react";
import { Work } from "@/app/types/dataTypes";
import * as Style_allChara from "@/app/characters/components/Style_allChara";
import { formatReleaseDate } from "@/app/works/utils/releaseDateUtils";
import { formatDateTime } from "@/app/characters/utils/dateUtils";
import {
    getMatchedGlossaryKeys,
    getMatchedWorkCharacters,
    WorkSearchTarget,
} from "../utils/workSearchUtils";
import { WorkCharacterSummary } from "../hooks/useFetchWorkCharacters";

export type WorkTableColumn = {
    key: string;
    label: string;
    show: boolean;
    tdClassName?: string;
    render: (work: Work) => ReactNode;
};

type CreateWorkTableColumnsParams = {
    isCharacterColumnVisible: boolean;
    isGlossaryColumnVisible: boolean;
    searchQuery: string;
    selectedTargets: WorkSearchTarget[];
    workCharactersMap: Map<string, WorkCharacterSummary[]>;
};

export function createWorkTableColumns({
    isCharacterColumnVisible,
    isGlossaryColumnVisible,
    searchQuery,
    selectedTargets,
    workCharactersMap,
}: CreateWorkTableColumnsParams): WorkTableColumn[] {
    return [
        {
            key: "logo",
            label: "ロゴ",
            show: true,
            tdClassName: Style_allChara.TD_CENTER,
            render: (work: Work) => {
                if (!work.logo || work.logo.trim() === "") {
                    return null;
                }
                return (
                    <img
                        src={work.logo}
                        alt={work.title}
                        className="w-14 h-14 object-contain mx-auto"
                        loading="lazy"
                    />
                );
            },
        },
        {
            key: "title",
            label: "作品名",
            show: true,
            tdClassName: Style_allChara.TD_LEFT,
            render: (work: Work) => (
                <>
                    <div className="font-bold">{work.title}</div>
                    {work.kana && work.kana.trim() !== "" && work.kana !== work.title && (
                        <div className={Style_allChara.ELEMENT_TEXT(500)}>{work.kana}</div>
                    )}
                </>
            ),
        },
        {
            key: "characters",
            label: "登場キャラ",
            show: isCharacterColumnVisible,
            tdClassName: Style_allChara.TD_LEFT,
            render: (work: Work) => {
                const matchedChars = getMatchedWorkCharacters(
                    work.id,
                    searchQuery,
                    selectedTargets,
                    workCharactersMap
                );
                if (matchedChars.length === 0) {
                    return <span className={Style_allChara.ELEMENT_TEXT(400)}>-</span>;
                }
                return (
                    <div className="flex flex-col gap-1">
                        {matchedChars.map((chara) => {
                            const iconSrc =
                                chara.imageUrl && chara.imageUrl.trim() !== ""
                                    ? chara.imageUrl
                                    : "/no-image.png";

                            return (
                                <div
                                    key={chara.id}
                                    className="w-56 py-[2px] pl-1.5 rounded-md bg-white border border-gray-200 flex items-center gap-3"
                                >
                                    <img
                                        src={iconSrc}
                                        alt={chara.name}
                                        className="w-12 h-12 rounded-none object-cover shrink-0 bg-gray-100"
                                        loading="lazy"
                                    />
                                    <span className="text-xs font-medium text-gray-800 break-words leading-snug">
                                        {chara.name}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                );
            },
        },
        {
            key: "glossary",
            label: "用語",
            show: isGlossaryColumnVisible,
            tdClassName: Style_allChara.TD_CENTER,
            render: (work: Work) => {
                const matchedKeys = getMatchedGlossaryKeys(work, searchQuery, selectedTargets);
                if (matchedKeys.length === 0) {
                    return <span className={Style_allChara.ELEMENT_TEXT(400)}>-</span>;
                }
                return Style_allChara.renderTagList(matchedKeys);
            },
        },
        {
            key: "releaseDate",
            label: "発足日",
            show: true,
            tdClassName: Style_allChara.TD_CENTER,
            render: (work: Work) => (
                <span className="text-gray-700">{formatReleaseDate(work.release_date)}</span>
            ),
        },
        {
            key: "timestamps",
            label: "更新 / 作成日時",
            show: true,
            tdClassName: Style_allChara.TD_CENTER,
            render: (work: Work) => (
                <div
                    className={`${Style_allChara.ELEMENT_TEXT(400)} flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-center`}
                >
                    <div className="whitespace-nowrap">
                        <span className="text-[10px] mr-1">更新:</span>
                        {formatDateTime(work.updated_at)}
                    </div>
                    <div className="whitespace-nowrap">
                        <span className="text-[10px] mr-1">作成:</span>
                        {formatDateTime(work.created_at)}
                    </div>
                </div>
            ),
        },
    ];
}