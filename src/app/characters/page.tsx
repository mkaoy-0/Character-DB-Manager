// src/app/characters/page.tsx
'use client';

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useFetchAllChara } from "./hooks/useFetchAllChara";
import LoadingScreen from "../components/LoadingScreen";
import { Character, CharacterWorks, Work } from "../types/dataTypes";
import * as Style_allChara from "@/app/characters/components/Style_allChara";
import { formatBirthday } from "./utils/birthdayUtils";
import { COLOR_MAP } from "@/app/types/colorMap";
import { getContrastTextColor } from "./components/colorPicker";
import FilterPanel, { ColumnVisibility } from "./components/FilterPanel";
import { extractNumber } from "./utils/ageUtils";
import { sortCharacters, SortField, SortOrder } from "./utils/sortUtils";
import { filterCharactersBySearch, getMatchedRelationships, SearchTarget } from "./utils/searchUtils";
import CharacterToolbar from "./components/CharacterToolbar";
import { formatDateTime } from "./utils/dateUtils";

export default function CharactersPage() {
    const router = useRouter();

    const { allCharas, allCharaWorks, allWorks, isLoading } = useFetchAllChara() as {
        allCharas: Character[],
        allCharaWorks: CharacterWorks[],
        allWorks: Work[],
        isLoading: boolean
    };

    // 検索用ステート
    const [searchQuery, setSearchQuery] = useState("");
    const [searchTarget, setSearchTarget] = useState<SearchTarget>("all");

    // 検索条件（関係性検索中かどうか）の判定を定義
    const isRelationshipSearch =
        searchQuery.trim().length > 0 &&
        (searchTarget === "relationship_target" || searchTarget === "relationship_name");

    // 並べ替え用ステート
    const [sortField, setSortField] = useState<SortField>("name");
    const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
    const [randomKey, setRandomKey] = useState(0);

    // フィルター用ステート
    const [selectedWorks, setSelectedWorks] = useState<string[]>([]);
    const [selectedGenders, setSelectedGenders] = useState<string[]>([]);
    const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

    const [isAgeFilterEnabled, setIsAgeFilterEnabled] = useState(false);
    const [minAge, setMinAge] = useState("");
    const [maxAge, setMaxAge] = useState("");

    const [isRealAgeFilterEnabled, setIsRealAgeFilterEnabled] = useState(false);
    const [minRealAge, setMinRealAge] = useState("");
    const [maxRealAge, setMaxRealAge] = useState("");

    const [isHeightFilterEnabled, setIsHeightFilterEnabled] = useState(false);
    const [minHeight, setMinHeight] = useState("");
    const [maxHeight, setMaxHeight] = useState("");

    const [selectedBirthMonths, setSelectedBirthMonths] = useState<string[]>([]);

    // 表示列切り替え用状態
    const [visibleColumns, setVisibleColumns] = useState<ColumnVisibility>({
        works: true,
        gender: true,
        age: true,
        height: true,
        birthday: true,
        firstPerson: true,
        secondPerson: true,
        likes: true,
        dislikes: true,
        skills: true,
        relationships: true,
        themeColor: true,
        themeCategory: true,
        timestamps: true,
    });

    const workOptions = useMemo(() => allWorks?.map(w => w.title) || [], [allWorks]);
    const genderOptions = ["男", "女", "不明", "その他"];

    const workMap = useMemo(() => {
        if (!allWorks) return new Map<string, string>();
        return new Map(allWorks.map(w => [w.id, w.title]));
    }, [allWorks]);

    const charaWorksMap = useMemo(() => {
        if (!allCharaWorks) return new Map<string, string[]>();
        const map = new Map<string, string[]>();

        allCharaWorks.forEach(cw => {
            const workTitle = workMap.get(cw.work_id);
            if (workTitle) {
                const existing = map.get(cw.character_id) || [];
                existing.push(workTitle);
                map.set(cw.character_id, existing);
            }
        });
        return map;
    }, [allCharaWorks, workMap]);

    const filteredCharas = useMemo(() => {
        // 1. 検索機能の適用（searchUtils）
        const searched = filterCharactersBySearch(allCharas, searchQuery, searchTarget, charaWorksMap);

        // 2. 各種詳細フィルターの適用
        const filtered = searched.filter((chara) => {
            if (selectedWorks.length > 0) {
                const charaTitles = charaWorksMap.get(chara.id) || [];
                const hasWork = selectedWorks.some(w => charaTitles.includes(w));
                if (!hasWork) return false;
            }

            if (selectedGenders.length > 0) {
                if (!chara.gender || !selectedGenders.includes(chara.gender)) return false;
            }

            if (selectedCategories.length > 0) {
                if (!chara.theme_category || !selectedCategories.includes(chara.theme_category)) return false;
            }

            if (isAgeFilterEnabled) {
                const charaAgeNum = extractNumber(chara.age);
                if (charaAgeNum === null) return false;
                if (minAge !== "" && charaAgeNum < Number(minAge)) return false;
                if (maxAge !== "" && charaAgeNum > Number(maxAge)) return false;
            }

            if (isRealAgeFilterEnabled) {
                const charaRealAgeNum = extractNumber(chara.real_age);
                if (charaRealAgeNum === null) return false;
                if (minRealAge !== "" && charaRealAgeNum < Number(minRealAge)) return false;
                if (maxRealAge !== "" && charaRealAgeNum > Number(maxRealAge)) return false;
            }

            if (isHeightFilterEnabled) {
                const charaHeightNum = typeof chara.height === 'number'
                    ? chara.height
                    : extractNumber(chara.height ?? undefined);
                if (charaHeightNum === null) return false;
                if (minHeight !== "" && charaHeightNum < Number(minHeight)) return false;
                if (maxHeight !== "" && charaHeightNum > Number(maxHeight)) return false;
            }

            if (selectedBirthMonths.length > 0) {
                if (!chara.birthday || chara.birthday.length < 2) return false;
                const monthNum = parseInt(chara.birthday.slice(0, 2), 10).toString();
                if (!selectedBirthMonths.includes(monthNum)) return false;
            }

            return true;
        });

        // 3. 並べ替えの適用（sortUtils）
        return sortCharacters(filtered, sortField, sortOrder, randomKey);
    }, [
        allCharas, searchQuery, searchTarget, selectedWorks, selectedGenders, selectedCategories,
        isAgeFilterEnabled, minAge, maxAge, isRealAgeFilterEnabled, minRealAge, maxRealAge,
        isHeightFilterEnabled, minHeight, maxHeight, selectedBirthMonths,
        sortField, sortOrder, randomKey, charaWorksMap
    ]);

    const handleResetFilter = () => {
        setSelectedWorks([]);
        setSelectedGenders([]);
        setSelectedCategories([]);
        setIsAgeFilterEnabled(false);
        setMinAge("");
        setMaxAge("");
        setIsRealAgeFilterEnabled(false);
        setMinRealAge("");
        setMaxRealAge("");
        setIsHeightFilterEnabled(false);
        setMinHeight("");
        setMaxHeight("");
        setSelectedBirthMonths([]);
    };


    // キャラクター一覧テーブルのカラム設定配列
    const tableColumns = [
        {
            key: "icon",
            label: "アイコン",
            show: true,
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
            render: (chara: Character) => {
                const matchedRels = getMatchedRelationships(chara, searchQuery, searchTarget);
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
            key: "works",
            label: "登場作品",
            show: visibleColumns.works,
            render: (chara: Character, titles: string[]) => Style_allChara.renderTagList(titles),
        },
        {
            key: "gender",
            label: "性別",
            show: visibleColumns.gender,
            render: (chara: Character) => <span className="text-gray-700">{chara.gender || "-"}</span>,
        },
        {
            key: "age",
            label: "年齢",
            show: visibleColumns.age,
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
            render: (chara: Character) => (chara.height ? `${chara.height} cm` : "-"),
        },
        {
            key: "birthday",
            label: "誕生日",
            show: visibleColumns.birthday,
            render: (chara: Character) => formatBirthday(chara.birthday || "") || "-",
        },
        {
            key: "firstPerson",
            label: "一人称",
            show: visibleColumns.firstPerson,
            render: (chara: Character) => <span className={Style_allChara.ELEMENT_TEXT(600)}>{chara.first_person || "-"}</span>,
        },
        {
            key: "secondPerson",
            label: "二人称",
            show: visibleColumns.secondPerson,
            render: (chara: Character) => <span className={Style_allChara.ELEMENT_TEXT(600)}>{chara.second_person || "-"}</span>,
        },
        {
            key: "likes",
            label: "好きなもの",
            show: visibleColumns.likes,
            render: (chara: Character) => Style_allChara.renderTagList(chara.likes),
        },
        {
            key: "dislikes",
            label: "嫌いなもの",
            show: visibleColumns.dislikes,
            render: (chara: Character) => Style_allChara.renderTagList(chara.dislikes),
        },
        {
            key: "skills",
            label: "特技",
            show: visibleColumns.skills,
            render: (chara: Character) => Style_allChara.renderTagList(chara.skills),
        },
        {
            key: "themeColor",
            label: "イメージカラー",
            show: visibleColumns.themeColor,
            render: (chara: Character) =>
                chara.theme_color ? Style_allChara.renderColorBadge(chara.theme_color, chara.theme_color, true) : <span className={Style_allChara.ELEMENT_TEXT(400)}>-</span>,
        },
        {
            key: "themeCategory",
            label: "色分類",
            show: visibleColumns.themeCategory,
            render: (chara: Character) =>
                chara.theme_category && COLOR_MAP[chara.theme_category] ? (
                    Style_allChara.renderColorBadge(chara.theme_category, COLOR_MAP[chara.theme_category], false)
                ) : (
                    <span className={Style_allChara.ELEMENT_TEXT(400)}>-</span>
                ),
        },
        {
            key: "timestamps",
            label: "更新 / 作成日時",
            show: visibleColumns.timestamps,
            render: (chara: Character) => (
                <div className={`${Style_allChara.ELEMENT_TEXT(400)} space-y-0.5 text-left`}>
                    <div>
                        <span className="text-[10px] mr-1">更新:</span>
                        {formatDateTime(chara.updated_at)}
                    </div>
                    <div>
                        <span className="text-[10px] mr-1">作成:</span>
                        {formatDateTime(chara.created_at)}
                    </div>
                </div>
            ),
        },
    ];

    // ======================================
    if (isLoading) {
        return <LoadingScreen message="キャラクターデータを読み込み中..." />;
    }

    return (
        <main className="p-4 md:p-6 max-w-7xl mx-auto w-full overflow-x-hidden text-black">
            <h1 className="text-2xl font-bold mb-6">キャラクター一覧 ({filteredCharas.length}人)</h1>

            {/* 検索 ＆ 並べ替えコントロールエリア */}
            <CharacterToolbar
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                searchTarget={searchTarget}
                setSearchTarget={setSearchTarget}
                sortField={sortField}
                setSortField={setSortField}
                sortOrder={sortOrder}
                setSortOrder={setSortOrder}
                randomKey={randomKey}
                setRandomKey={setRandomKey}
            />

            {/* フィルターパネル */}
            <FilterPanel
                workOptions={workOptions}
                genderOptions={genderOptions}
                selectedWorks={selectedWorks}
                setSelectedWorks={setSelectedWorks}
                selectedGenders={selectedGenders}
                setSelectedGenders={setSelectedGenders}
                selectedCategories={selectedCategories}
                setSelectedCategories={setSelectedCategories}
                isAgeFilterEnabled={isAgeFilterEnabled}
                setIsAgeFilterEnabled={setIsAgeFilterEnabled}
                minAge={minAge}
                setMinAge={setMinAge}
                maxAge={maxAge}
                setMaxAge={setMaxAge}
                isRealAgeFilterEnabled={isRealAgeFilterEnabled}
                setIsRealAgeFilterEnabled={setIsRealAgeFilterEnabled}
                minRealAge={minRealAge}
                setMinRealAge={setMinRealAge}
                maxRealAge={maxRealAge}
                setMaxRealAge={setMaxRealAge}
                isHeightFilterEnabled={isHeightFilterEnabled}
                setIsHeightFilterEnabled={setIsHeightFilterEnabled}
                minHeight={minHeight}
                setMinHeight={setMinHeight}
                maxHeight={maxHeight}
                setMaxHeight={setMaxHeight}
                selectedBirthMonths={selectedBirthMonths}
                setSelectedBirthMonths={setSelectedBirthMonths}
                visibleColumns={visibleColumns}
                setVisibleColumns={setVisibleColumns}
                onResetFilter={handleResetFilter}
            />

            {/* テーブル表示 */}
            <div className="border rounded-xl shadow-sm bg-white w-full overflow-x-auto">
                <table className="w-full border-collapse min-w-[1200px]">
                    <thead>
                        <tr className="border-b bg-gray-50 text-gray-700 text-sm">
                            {tableColumns
                                .filter((col) => col.show)
                                .map((col) => (
                                    <th key={col.key} className={`${Style_allChara.TH_CENTER}`}>
                                        {col.label}
                                    </th>
                                ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-sm text-black">
                        {filteredCharas.map((chara) => {
                            const titles = charaWorksMap.get(chara.id) || [];
                            return (
                                <tr
                                    key={chara.id}
                                    onClick={() => router.push(`/characters/${chara.id}`)}
                                    className="hover:bg-gray-50 cursor-pointer transition"
                                >
                                    {tableColumns
                                        .filter((col) => col.show)
                                        .map((col) => {
                                            const tdAlign = col.key === "name" ? Style_allChara.TD_LEFT : Style_allChara.TD_CENTER;
                                            const extraBg = col.key === "relationship" ? "bg-blue-50/10 py-2" : "";
                                            return (
                                                <td key={col.key} className={`${tdAlign} ${extraBg}`}>
                                                    {col.render(chara, titles)}
                                                </td>
                                            );
                                        })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </main>
    );
}