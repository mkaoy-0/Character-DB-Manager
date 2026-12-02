// src/app/characters/page.tsx
'use client';

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useFetchAllChara } from "./hooks/useFetchAllChara";
import LoadingScreen from "../components/LoadingScreen";
import { Character, CharacterWorks, Work } from "../types/dataTypes";
import { TH_CENTER, TD_CENTER } from "@/app/components/StyleDesign";
import { ColumnVisibility } from "./components/FilterPanel";
import { applyDetailFilters } from "./utils/filterUtils";
import { sortCharacters, SortField, SortOrder } from "./utils/sortUtils";
import FloatingActionBar from "../components/FloatingActionBar";
import {
    filterCharactersBySearch,
    hasRelationshipSearchTarget,
    INITIAL_SEARCH_SELECTION,
    SearchSelectionState,
} from "./utils/searchUtils";
import CharacterToolbar from "./components/CharacterToolbar";
import { createCharacterTableColumns } from "./components/CharacterTableColumns";
import { useAuth } from "@/hooks/useAuth";
import AuthTopBar from "@/components/AuthTopBar";

const GENDER_OPTIONS = ["男", "女", "不明", "その他"];

export default function CharactersPage() {
    const router = useRouter();
    const { isAdmin } = useAuth();

    const { allCharas, allCharaWorks, allWorks, isLoading } = useFetchAllChara() as {
        allCharas: Character[],
        allCharaWorks: CharacterWorks[],
        allWorks: Work[],
        isLoading: boolean
    };

    // 検索用ステート
    const [searchQuery, setSearchQuery] = useState("");
    const [searchSelection, setSearchSelection] = useState<SearchSelectionState>(
        INITIAL_SEARCH_SELECTION
    );

    // 検索条件（関係性検索中かどうか）の判定を定義
    const isRelationshipSearch =
        searchQuery.trim().length > 0 && hasRelationshipSearchTarget(searchSelection);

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
        const searched = filterCharactersBySearch(
            allCharas,
            searchQuery,
            searchSelection,
            charaWorksMap
        );

        // 2. 各種詳細フィルターの適用（filterUtils）
        const filtered = applyDetailFilters(searched, {
            selectedWorks,
            selectedGenders,
            selectedCategories,
            isAgeFilterEnabled,
            minAge,
            maxAge,
            isRealAgeFilterEnabled,
            minRealAge,
            maxRealAge,
            isHeightFilterEnabled,
            minHeight,
            maxHeight,
            selectedBirthMonths,
            charaWorksMap,
        });

        // 3. 並べ替えの適用（sortUtils）
        return sortCharacters(filtered, sortField, sortOrder, randomKey);
    }, [
        allCharas, searchQuery, searchSelection, selectedWorks, selectedGenders, selectedCategories,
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

    const visibleTableColumns = createCharacterTableColumns({
        visibleColumns,
        isRelationshipSearch,
        searchQuery,
        searchSelection,
        sortField,
    }).filter((col) => col.show);

    // ========================
    // 編集権限（isAdmin）があるときだけ「作品追加」を表示
    const floatingActionItems = useMemo(() => {
        const items = [];

        if (isAdmin) {
            items.push({
                id: "create-character",
                label: "キャラ追加",
                title: "キャラを新規追加する",
                variant: "primary" as const,
                icon: (
                    <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 4v12M4 10h12" />
                    </svg>
                ),
                onClick: () => router.push("/characters/new"),
            });
        }

        items.push({
            id: "go-to-works",
            label: "作品一覧",
            title: "作品一覧へ移動",
            variant: "default" as const,
            icon: (
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 4l3 3-3 3M16 7H7M7 16l-3-3 3-3M4 13h9" />
                </svg>
            ),
            onClick: () => router.push("/works"),
        });
        items.push({
            id: "go-to-top",
            label: "トップページ",
            title: "トップページへ移動",
            variant: "default" as const,
            icon: (
                <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5L10 4l7 6.5V17a1 1 0 01-1 1h-3.5v-4.5h-5V18H4a1 1 0 01-1-1v-6.5z" />
            </svg>
            ),
            onClick: () => router.push("/"),
        });

        return items;
    }, [isAdmin, router]);

    // ==================================
    if (isLoading) {
        return <LoadingScreen message="キャラクターデータを読み込み中..." />;
    }

    return (
        <div className="relative min-h-screen w-full bg-white text-black">
            <div className="absolute top-3 right-4 md:right-6 z-20">
                <AuthTopBar />
            </div>
            <main className="p-4 pb-20 md:p-6 max-w-7xl mx-auto w-full overflow-x-hidden text-black bg-white">
                <h1 className="text-xl text-slate-800 font-bold mt-1 mb-6">キャラクター一覧 ({filteredCharas.length}人)</h1>

                {/* 検索 ＆ 並べ替え ＆ フィルターコントロールエリア */}
                <CharacterToolbar
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    searchSelection={searchSelection}
                    setSearchSelection={setSearchSelection}
                    sortField={sortField}
                    setSortField={setSortField}
                    sortOrder={sortOrder}
                    setSortOrder={setSortOrder}
                    randomKey={randomKey}
                    setRandomKey={setRandomKey}
                    workOptions={workOptions}
                    genderOptions={GENDER_OPTIONS}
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
                                {visibleTableColumns.map((col) => (
                                    <th key={col.key} className={`${TH_CENTER}`}>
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
                                        {visibleTableColumns.map((col) => (
                                            <td key={col.key} className={col.tdClassName || TD_CENTER}>
                                                {col.render(chara, titles)}
                                            </td>
                                        ))}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {/* ============================== */}
                {/* 右下に常時追従するフローティングメニュー */}
                {/* ============================== */}
                <FloatingActionBar items={floatingActionItems} />
            </main>
        </div>
    );
}