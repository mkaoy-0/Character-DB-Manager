// src/app/works/components/workTableColumns.tsx
import { ReactNode } from "react";
import { Work } from "@/app/types/dataTypes";
import * as Style_allChara from "@/app/characters/components/Style_allChara";
import { formatReleaseDate } from "@/app/works/utils/releaseDateUtils";
import { formatDateTime } from "@/app/characters/utils/dateUtils";

export type WorkTableColumn = {
    key: string;
    label: string;
    show: boolean;
    tdClassName?: string;
    render: (work: Work) => ReactNode;
};

export function createWorkTableColumns(): WorkTableColumn[] {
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
                <div className={`${Style_allChara.ELEMENT_TEXT(400)} space-y-0.5 text-left`}>
                    <div>
                        <span className="text-[10px] mr-1">更新:</span>
                        {formatDateTime(work.updated_at)}
                    </div>
                    <div>
                        <span className="text-[10px] mr-1">作成:</span>
                        {formatDateTime(work.created_at)}
                    </div>
                </div>
            ),
        },
    ];
}