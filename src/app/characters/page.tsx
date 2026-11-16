// src/app/characters/page.tsx
'use client';

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useFetchAllChara } from "./hooks/useFetchAllChara";
import LoadingScreen from "../components/LoadingScreen";
import { Character, CharacterWorks, Work } from "../types/dataTypes";
import * as Style_allChara from "@/app/characters/components/Style_allChara";
import { formatBirthday } from "./components/FomatBirthday";
import { COLOR_MAP } from "@/app/types/colorMap";
import { getContrastTextColor } from "./components/colorPicker";
import FilterPanel, { ColumnVisibility } from "./components/FilterPanel";
import { extractNumber } from "./components/ageUtils";

const renderTagList = (items?: string[]) => {
    if (!items || items.length === 0) {
        return <span className="text-gray-400 text-xs">-</span>;
    }
    return (
        <div className="flex flex-wrap justify-center gap-1 max-w-[160px] mx-auto">
            {items.map((item, idx) => (
                <span key={idx} className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">
                    {item}
                </span>
            ))}
        </div>
    );
};

const renderColorBadge = (label: string, bgColor: string, isMono = false) => {
    const textColor = getContrastTextColor(bgColor);
    return (
        <span
            className={`text-xs px-2.5 py-1 rounded-md border border-black/10 shadow-sm inline-block font-medium ${isMono ? "font-mono" : ""}`}
            style={{
                backgroundColor: bgColor,
                color: textColor,
            }}
        >
            {label}
        </span>
    );
};

export default function CharactersPage() {
    const router = useRouter();

    const { allCharas, allCharaWorks, allWorks, isLoading } = useFetchAllChara() as {
        allCharas: Character[],
        allCharaWorks: CharacterWorks[],
        allWorks: Work[],
        isLoading: boolean
    };

    const [searchQuery, setSearchQuery] = useState("");
    const [sortBy, setSortBy] = useState<"name" | "newest">("name");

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

    // 表示列（カラム）の切り替え用状態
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
    });

    const workOptions = useMemo(() => allWorks?.map(w => w.title) || [], [allWorks]);
    const genderOptions = useMemo(() => {
        const set = new Set<string>();
        allCharas?.forEach(c => { if (c.gender) set.add(c.gender); });
        return Array.from(set);
    }, [allCharas]);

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
        return allCharas
            .filter((chara) => {
                const matchName = chara.name?.toLowerCase().includes(searchQuery.toLowerCase());
                if (!matchName) return false;

                // 作品フィルター
                if (selectedWorks.length > 0) {
                    const charaTitles = charaWorksMap.get(chara.id) || [];
                    const hasWork = selectedWorks.some(w => charaTitles.includes(w));
                    if (!hasWork) return false;
                }

                // 性別フィルター
                if (selectedGenders.length > 0) {
                    if (!chara.gender || !selectedGenders.includes(chara.gender)) return false;
                }

                // テーマカテゴリフィルター
                if (selectedCategories.length > 0) {
                    if (!chara.theme_category || !selectedCategories.includes(chara.theme_category)) return false;
                }

                // 年齢フィルター（チェックが有効な場合のみ）
                if (isAgeFilterEnabled) {
                    const charaAgeNum = extractNumber(chara.age);
                    if (charaAgeNum === null) return false;
                    if (minAge !== "" && charaAgeNum < Number(minAge)) return false;
                    if (maxAge !== "" && charaAgeNum > Number(maxAge)) return false;
                }

                // 実年齢フィルター（チェックが有効な場合のみ）
                if (isRealAgeFilterEnabled) {
                    const charaRealAgeNum = extractNumber(chara.real_age);
                    if (charaRealAgeNum === null) return false;
                    if (minRealAge !== "" && charaRealAgeNum < Number(minRealAge)) return false;
                    if (maxRealAge !== "" && charaRealAgeNum > Number(maxRealAge)) return false;
                }

                return true;
            })
            .sort((a, b) => {
                if (sortBy === "name") {
                    return (a.name || "").localeCompare(b.name || "", "ja");
                }
                return 0;
            });
    }, [allCharas, searchQuery, sortBy, selectedWorks, selectedGenders, selectedCategories, isAgeFilterEnabled, minAge, maxAge, isRealAgeFilterEnabled, minRealAge, maxRealAge, charaWorksMap]);

    // リセット関数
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
    };

    if (isLoading) {
        return <LoadingScreen message="キャラクターデータを読み込み中..." />;
    }

    return (
        /* ★ main タグに overflow-x-hidden を追加し、ページ全体の不要な横スクロールを完全に禁止します */
        <main className="p-6 max-w-7xl mx-auto overflow-x-hidden">
            <h1 className="text-2xl font-bold mb-6 text-black">キャラクター一覧 ({filteredCharas.length}人)</h1>

            {/* 検索・ソートコントロール */}
            <div className="flex flex-col md:flex-row gap-4 mb-4">
                <input
                    type="text"
                    placeholder="キャラクター名で検索..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="border px-4 py-2 rounded-lg w-full max-w-md bg-white text-black"
                />

                <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="border px-4 py-2 rounded-lg bg-white text-black w-40"
                >
                    <option value="name">名前順</option>
                </select>
            </div>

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
                visibleColumns={visibleColumns}
                setVisibleColumns={setVisibleColumns}
                onResetFilter={handleResetFilter}
            />

            {/* テーブル表示 */}
            <div className="border rounded-xl shadow-sm bg-white overflow-x-auto">
                <table className="w-full border-collapse min-w-[1200px]">
                    <thead>
                        <tr className="border-b bg-gray-50 text-gray-700 text-sm">
                            {/* アイコンと名前は常に固定表示 */}
                            <th className={`${Style_allChara.TH_CENTER} w-16`}>アイコン</th>
                            <th className={`${Style_allChara.TH_LEFT} w-40`}>名前</th>

                            {/* 切替可能な列 */}
                            {visibleColumns.works && <th className={`${Style_allChara.TH_CENTER} w-44`}>作品タグ</th>}
                            {visibleColumns.gender && <th className={`${Style_allChara.TH_CENTER} w-20`}>性別</th>}
                            {visibleColumns.age && <th className={`${Style_allChara.TH_CENTER} w-28`}>年齢 / 実年齢</th>}
                            {visibleColumns.height && <th className={`${Style_allChara.TH_CENTER} w-24`}>身長</th>}
                            {visibleColumns.birthday && <th className={`${Style_allChara.TH_CENTER} w-28`}>誕生日</th>}
                            {visibleColumns.firstPerson && <th className={`${Style_allChara.TH_CENTER} w-24`}>一人称</th>}
                            {visibleColumns.secondPerson && <th className={`${Style_allChara.TH_CENTER} w-24`}>二人称</th>}
                            {visibleColumns.likes && <th className={`${Style_allChara.TH_CENTER} w-36`}>好きなもの</th>}
                            {visibleColumns.dislikes && <th className={`${Style_allChara.TH_CENTER} w-36`}>嫌いなもの</th>}
                            {visibleColumns.skills && <th className={`${Style_allChara.TH_CENTER} w-36`}>特技</th>}
                            {visibleColumns.relationships && <th className={`${Style_allChara.TH_CENTER} w-24`}>関係性数</th>}
                            {visibleColumns.themeColor && <th className={`${Style_allChara.TH_CENTER} w-32`}>テーマカラー</th>}
                            {visibleColumns.themeCategory && <th className={`${Style_allChara.TH_CENTER} w-32`}>テーマカテゴリ</th>}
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
                                    {/* アイコンと名前は常に固定表示 */}
                                    <td className="p-3 text-center">
                                        <img
                                            src={chara.image_urls?.[0] || "/no-image.png"}
                                            alt={chara.name}
                                            className="w-10 h-10 object-cover rounded-full mx-auto"
                                            loading="lazy"
                                        />
                                    </td>
                                    <td className={Style_allChara.TD_LEFT}>
                                        <div className="font-bold">{chara.name}</div>
                                        <div className="text-xs text-gray-500">{chara.real_name || ""}</div>
                                    </td>

                                    {/* 切替可能なセル */}
                                    {visibleColumns.works && (
                                        <td className={Style_allChara.TD_CENTER}>
                                            {renderTagList(titles)}
                                        </td>
                                    )}

                                    {visibleColumns.gender && (
                                        <td className={Style_allChara.TD_CENTER}>
                                            <span className="text-gray-700">{chara.gender || "-"}</span>
                                        </td>
                                    )}

                                    {visibleColumns.age && (
                                        <td className={Style_allChara.TD_CENTER}>
                                            <div>{chara.age || "-"}</div>
                                            {chara.real_age && chara.real_age !== chara.age && (
                                                <div className="text-xs text-gray-500">（{chara.real_age}）</div>
                                            )}
                                        </td>
                                    )}

                                    {visibleColumns.height && (
                                        <td className={Style_allChara.TD_CENTER}>
                                            {chara.height ? `${chara.height} cm` : "-"}
                                        </td>
                                    )}

                                    {visibleColumns.birthday && (
                                        <td className={Style_allChara.TD_CENTER}>
                                            {formatBirthday(chara.birthday || "") || "-"}
                                        </td>
                                    )}

                                    {visibleColumns.firstPerson && (
                                        <td className={`${Style_allChara.TD_CENTER} text-xs text-gray-600`}>
                                            {chara.first_person || "-"}
                                        </td>
                                    )}

                                    {visibleColumns.secondPerson && (
                                        <td className={`${Style_allChara.TD_CENTER} text-xs text-gray-600`}>
                                            {chara.second_person || "-"}
                                        </td>
                                    )}

                                    {visibleColumns.likes && (
                                        <td className={Style_allChara.TD_CENTER}>
                                            {renderTagList(chara.likes)}
                                        </td>
                                    )}

                                    {visibleColumns.dislikes && (
                                        <td className={Style_allChara.TD_CENTER}>
                                            {renderTagList(chara.dislikes)}
                                        </td>
                                    )}

                                    {visibleColumns.skills && (
                                        <td className={Style_allChara.TD_CENTER}>
                                            {renderTagList(chara.skills)}
                                        </td>
                                    )}

                                    {visibleColumns.relationships && (
                                        <td className={Style_allChara.TD_CENTER}>
                                            <span className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded-md font-medium">
                                                {chara.relationships?.length ? `${chara.relationships.length}件` : "0件"}
                                            </span>
                                        </td>
                                    )}

                                    {visibleColumns.themeColor && (
                                        <td className={Style_allChara.TD_CENTER}>
                                            {chara.theme_color ? (
                                                renderColorBadge(chara.theme_color, chara.theme_color, true)
                                            ) : (
                                                <span className="text-gray-400 text-xs">-</span>
                                            )}
                                        </td>
                                    )}

                                    {visibleColumns.themeCategory && (
                                        <td className={Style_allChara.TD_CENTER}>
                                            {chara.theme_category && COLOR_MAP[chara.theme_category] ? (
                                                renderColorBadge(
                                                    chara.theme_category,
                                                    COLOR_MAP[chara.theme_category],
                                                    false
                                                )
                                            ) : (
                                                <span className="text-gray-400 text-xs">-</span>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </main>
    );
}