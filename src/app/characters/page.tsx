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
import { sortCharacters, SortField, SortOrder } from "./components/sortUtils";

const renderTagList = (items?: string[]) => {
    if (!items || items.length === 0) {
        return <span className="text-gray-400 text-xs">-</span>;
    }
    return (
        <div className="flex flex-wrap justify-center gap-1 max-w-[160px] mx-auto">
            {items.map((item, idx) => (
                <span key={idx} className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full whitespace-nowrap">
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
            className={`text-xs px-2.5 py-1 rounded-md border border-black/10 shadow-sm inline-block font-medium whitespace-nowrap ${isMono ? "font-mono" : ""}`}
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

    // ★ 並べ替え用のステート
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

    // 身長フィルター用ステート
    const [isHeightFilterEnabled, setIsHeightFilterEnabled] = useState(false);
    const [minHeight, setMinHeight] = useState("");
    const [maxHeight, setMaxHeight] = useState("");

    // 誕生月フィルター用ステート
    const [selectedBirthMonths, setSelectedBirthMonths] = useState<string[]>([]);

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
    
    // 性別の選択肢（固定4つ）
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
        const filtered = allCharas.filter((chara) => {
            const matchName = chara.name?.toLowerCase().includes(searchQuery.toLowerCase());
            if (!matchName) return false;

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

        // ★ 専用ソートスクリプトによる並べ替えの適用
        return sortCharacters(filtered, sortField, sortOrder, randomKey);
    }, [
        allCharas, searchQuery, selectedWorks, selectedGenders, selectedCategories,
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

    if (isLoading) {
        return <LoadingScreen message="キャラクターデータを読み込み中..." />;
    }

    return (
        <main className="p-4 md:p-6 max-w-7xl mx-auto w-full overflow-x-hidden text-black">
            <h1 className="text-2xl font-bold mb-6">キャラクター一覧 ({filteredCharas.length}人)</h1>

            {/* 検索・並べ替えコントロール */}
            <div className="flex flex-col md:flex-row gap-4 mb-4 items-center justify-between">
                <input
                    type="text"
                    placeholder="キャラクター名で検索..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="border px-4 py-2 rounded-lg w-full max-w-md bg-white text-black"
                />

                {/* ★ 並べ替え用ドロップダウン ＆ 昇順降順/ランダムボタン */}
                <div className="flex items-center gap-2 w-full md:w-auto">
                    <select
                        value={sortField}
                        onChange={(e) => setSortField(e.target.value as SortField)}
                        className="border px-3 py-2 rounded-lg bg-white text-black text-sm"
                    >
                        <option value="name">名前順</option>
                        <option value="real_name">本名順</option>
                        <option value="age">年齢順</option>
                        <option value="real_age">実年齢順</option>
                        <option value="height">身長順</option>
                        <option value="birthday">誕生日順</option>
                        <option value="created_at">作成日時順</option>
                        <option value="updated_at">更新日時順</option>
                        <option value="random">ランダム</option>
                    </select>

                    {sortField !== "random" ? (
                        <button
                            type="button"
                            onClick={() => setSortOrder(prev => prev === "asc" ? "desc" : "asc")}
                            className="border px-3 py-2 rounded-lg bg-white text-black text-sm hover:bg-gray-50 transition shrink-0"
                            title="昇順 / 降順を切り替え"
                        >
                            {sortOrder === "asc" ? "昇順 ▲" : "降順 ▼"}
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setRandomKey(prev => prev + 1)}
                            className="border px-3 py-2 rounded-lg bg-blue-50 text-blue-600 text-sm hover:bg-blue-100 transition shrink-0 font-medium"
                            title="もう一度シャッフル"
                        >
                            🔀 再シャッフル
                        </button>
                    )}
                </div>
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
                            <th className={`${Style_allChara.TH_CENTER} w-16 whitespace-nowrap`}>アイコン</th>
                            <th className={`${Style_allChara.TH_LEFT} w-40 whitespace-nowrap`}>名前</th>

                            {visibleColumns.works && <th className={`${Style_allChara.TH_CENTER} w-44 whitespace-nowrap`}>作品タグ</th>}
                            {visibleColumns.gender && <th className={`${Style_allChara.TH_CENTER} w-20 whitespace-nowrap`}>性別</th>}
                            {visibleColumns.age && <th className={`${Style_allChara.TH_CENTER} w-28 whitespace-nowrap`}>年齢 / 実年齢</th>}
                            {visibleColumns.height && <th className={`${Style_allChara.TH_CENTER} w-24 whitespace-nowrap`}>身長</th>}
                            {visibleColumns.birthday && <th className={`${Style_allChara.TH_CENTER} w-28 whitespace-nowrap`}>誕生日</th>}
                            {visibleColumns.firstPerson && <th className={`${Style_allChara.TH_CENTER} w-24 whitespace-nowrap`}>一人称</th>}
                            {visibleColumns.secondPerson && <th className={`${Style_allChara.TH_CENTER} w-24 whitespace-nowrap`}>二人称</th>}
                            {visibleColumns.likes && <th className={`${Style_allChara.TH_CENTER} w-36 whitespace-nowrap`}>好きなもの</th>}
                            {visibleColumns.dislikes && <th className={`${Style_allChara.TH_CENTER} w-36 whitespace-nowrap`}>嫌いなもの</th>}
                            {visibleColumns.skills && <th className={`${Style_allChara.TH_CENTER} w-36 whitespace-nowrap`}>特技</th>}
                            {visibleColumns.relationships && <th className={`${Style_allChara.TH_CENTER} w-24 whitespace-nowrap`}>関係性数</th>}
                            {visibleColumns.themeColor && <th className={`${Style_allChara.TH_CENTER} w-32 whitespace-nowrap`}>テーマカラー</th>}
                            {visibleColumns.themeCategory && <th className={`${Style_allChara.TH_CENTER} w-32 whitespace-nowrap`}>テーマカテゴリ</th>}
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
                                    <td className="p-3 text-center whitespace-nowrap">
                                        <img
                                            src={chara.image_urls?.[0] || "/no-image.png"}
                                            alt={chara.name}
                                            className="w-10 h-10 object-cover rounded-full mx-auto"
                                            loading="lazy"
                                        />
                                    </td>
                                    <td className={`${Style_allChara.TD_LEFT} whitespace-nowrap`}>
                                        <div className="font-bold">{chara.name}</div>
                                        <div className="text-xs text-gray-500">{chara.real_name || ""}</div>
                                    </td>

                                    {visibleColumns.works && (
                                        <td className={`${Style_allChara.TD_CENTER} whitespace-nowrap`}>
                                            {renderTagList(titles)}
                                        </td>
                                    )}

                                    {visibleColumns.gender && (
                                        <td className={`${Style_allChara.TD_CENTER} whitespace-nowrap`}>
                                            <span className="text-gray-700">{chara.gender || "-"}</span>
                                        </td>
                                    )}

                                    {visibleColumns.age && (
                                        <td className={`${Style_allChara.TD_CENTER} whitespace-nowrap`}>
                                            <div>{chara.age || "-"}</div>
                                            {chara.real_age && chara.real_age !== chara.age && (
                                                <div className="text-xs text-gray-500">（{chara.real_age}）</div>
                                            )}
                                        </td>
                                    )}

                                    {visibleColumns.height && (
                                        <td className={`${Style_allChara.TD_CENTER} whitespace-nowrap`}>
                                            {chara.height ? `${chara.height} cm` : "-"}
                                        </td>
                                    )}

                                    {visibleColumns.birthday && (
                                        <td className={`${Style_allChara.TD_CENTER} whitespace-nowrap`}>
                                            {formatBirthday(chara.birthday || "") || "-"}
                                        </td>
                                    )}

                                    {visibleColumns.firstPerson && (
                                        <td className={`${Style_allChara.TD_CENTER} text-xs text-gray-600 whitespace-nowrap`}>
                                            {chara.first_person || "-"}
                                        </td>
                                    )}

                                    {visibleColumns.secondPerson && (
                                        <td className={`${Style_allChara.TD_CENTER} text-xs text-gray-600 whitespace-nowrap`}>
                                            {chara.second_person || "-"}
                                        </td>
                                    )}

                                    {visibleColumns.likes && (
                                        <td className={`${Style_allChara.TD_CENTER} whitespace-nowrap`}>
                                            {renderTagList(chara.likes)}
                                        </td>
                                    )}

                                    {visibleColumns.dislikes && (
                                        <td className={`${Style_allChara.TD_CENTER} whitespace-nowrap`}>
                                            {renderTagList(chara.dislikes)}
                                        </td>
                                    )}

                                    {visibleColumns.skills && (
                                        <td className={`${Style_allChara.TD_CENTER} whitespace-nowrap`}>
                                            {renderTagList(chara.skills)}
                                        </td>
                                    )}

                                    {visibleColumns.relationships && (
                                        <td className={`${Style_allChara.TD_CENTER} whitespace-nowrap`}>
                                            <span className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded-md font-medium">
                                                {chara.relationships?.length ? `${chara.relationships.length}件` : "0件"}
                                            </span>
                                        </td>
                                    )}

                                    {visibleColumns.themeColor && (
                                        <td className={`${Style_allChara.TD_CENTER} whitespace-nowrap`}>
                                            {chara.theme_color ? (
                                                renderColorBadge(chara.theme_color, chara.theme_color, true)
                                            ) : (
                                                <span className="text-gray-400 text-xs">-</span>
                                            )}
                                        </td>
                                    )}

                                    {visibleColumns.themeCategory && (
                                        <td className={`${Style_allChara.TD_CENTER} whitespace-nowrap`}>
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