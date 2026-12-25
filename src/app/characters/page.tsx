// src/app/characters/page.tsx
'use client';

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useFetchAllChara } from "./hooks/useFetchAllChara";
import LoadingScreen from "../components/LoadingScreen";
import { Character, CharacterWorks, Work } from "../types/dataTypes";
import { TH_CENTER, TD_CENTER } from "@/app/components/StyleDesign";
import { applyDetailFilters, DetailFilterState } from "./utils/filterUtils";
import { sortCharacters } from "./utils/sortUtils";
import FloatingActionBar, {
    FLOATING_ACTION_ICONS,
    type FloatingActionItem,
    FLOATING_ACTION_LABELS,
} from "../components/FloatingActionBar";
import {
    filterCharactersBySearch,
    hasRelationshipSearchTarget,
} from "./utils/searchUtils";
import CharacterToolbar from "./components/CharacterToolbar";
import { createCharacterTableColumns } from "./components/CharacterTableColumns";
import { usePersistedCharactersViewState } from "./hooks/usePersistedCharactersViewState";
import { useAuth } from "@/hooks/useAuth";
import { useAuthActionModal } from "@/hooks/useAuthActionModal";
import { exportDataToJson } from "../utils/exportJsonUtils";
import { exportDataToCsv } from "../utils/exportCsvUtils";
import ExportModal from "../components/ExportModal";

const GENDER_OPTIONS = ["男", "女", "不明", "その他"];

type WorkSummary = {
    id: string;
    title: string;
    kana?: string | null;
    abbreviation?: string | null;
};

function getWorkDisplayLabel(work: WorkSummary): string {
    const abbr = work.abbreviation?.trim();
    if (abbr) return abbr;
    const title = work.title?.trim();
    if (title) return title;
    return String(work.id);
}

export default function CharactersPage() {
    const router = useRouter();
    const { isAdmin } = useAuth();

    const { allCharas, allCharaWorks, allWorks, isLoading } = useFetchAllChara() as {
        allCharas: Character[],
        allCharaWorks: CharacterWorks[],
        allWorks: WorkSummary[],
        isLoading: boolean
    };

    const [randomKey, setRandomKey] = useState(0);

    const {
        searchQuery, setSearchQuery,
        searchSelection, setSearchSelection,
        sortField, setSortField,
        sortOrder, setSortOrder,
        detailFilters, setDetailFilters,
        visibleColumns, setVisibleColumns,
        resetFilters: handleResetFilter,
    } = usePersistedCharactersViewState();

    // 検索条件（関係性検索中かどうか）の判定を定義
    const isRelationshipSearch =
        searchQuery.trim().length > 0 && hasRelationshipSearchTarget(searchSelection);

    // フィルター選択肢は正式タイトル（title）で統一
    const workOptions = useMemo(() => {
        if (!allWorks) return [];
        const titles = allWorks
            .map((w) => w.title?.trim())
            .filter((title): title is string => Boolean(title));
        return Array.from(new Set(titles));
    }, [allWorks]);

    // 表示用 Map（テーブル列・紐づけ表示：略称優先）
    const workMap = useMemo(() => {
        if (!allWorks) return new Map<string, string>();
        return new Map(allWorks.map((w) => [String(w.id), getWorkDisplayLabel(w)]));
    }, [allWorks]);

    // 正式タイトル -> 作品ID集合（フィルター逆引き用）
    const workTitleToIdsMap = useMemo(() => {
        const map = new Map<string, Set<string>>();
        for (const w of allWorks ?? []) {
            const title = w.title?.trim();
            if (!title) continue;
            const set = map.get(title) ?? new Set<string>();
            set.add(String(w.id));
            map.set(title, set);
        }
        return map;
    }, [allWorks]);

    // 作品ID -> 検索対象文字列（正式タイトル・かな・略称）
    const workSearchCandidatesMap = useMemo(() => {
        const map = new Map<string, string[]>();
        for (const w of allWorks ?? []) {
            const candidates = [w.title, w.kana, w.abbreviation]
                .filter((v): v is string => typeof v === "string" && v.trim().length > 0);
            map.set(String(w.id), candidates);
        }
        return map;
    }, [allWorks]);

    const charaWorksMap = useMemo(() => {
        if (!allCharaWorks) return new Map<string, string[]>();
        const map = new Map<string, string[]>();

        allCharaWorks.forEach(cw => {
            const workLabel = workMap.get(String(cw.work_id));
            if (workLabel) {
                const existing = map.get(cw.character_id) || [];
                existing.push(workLabel);
                map.set(cw.character_id, existing);
            }
        });
        return map;
    }, [allCharaWorks, workMap]);

    // キャラID -> 紐づく作品ID集合（フィルター照合用）
    const charaWorkIdsMap = useMemo(() => {
        const map = new Map<string, Set<string>>();
        for (const cw of allCharaWorks ?? []) {
            const set = map.get(cw.character_id) ?? new Set<string>();
            set.add(String(cw.work_id));
            map.set(cw.character_id, set);
        }
        return map;
    }, [allCharaWorks]);

    // キャラID -> 検索用作品候補（正式タイトル・かな・略称）
    const charaWorkSearchMap = useMemo(() => {
        const map = new Map<string, string[]>();
        for (const cw of allCharaWorks ?? []) {
            const candidates = workSearchCandidatesMap.get(String(cw.work_id));
            if (!candidates || candidates.length === 0) continue;
            const existing = map.get(cw.character_id) ?? [];
            existing.push(...candidates);
            map.set(cw.character_id, existing);
        }
        return map;
    }, [allCharaWorks, workSearchCandidatesMap]);

    const effectiveDetailFilters = useMemo<DetailFilterState>(
        () =>
            isAdmin
                ? detailFilters
                : {
                    ...detailFilters,
                    visibility: "all",
                },
        [detailFilters, isAdmin]
    );

    const filteredCharas = useMemo(() => {
        // 0. 一般ユーザー（非管理者）には非公開キャラクターを表示しない
        const visibleCharas = isAdmin
            ? allCharas
            : allCharas.filter((chara) => chara.show_character !== false);

        // 1. 検索機能の適用（searchUtils）
        const searched = filterCharactersBySearch(
            visibleCharas,
            searchQuery,
            searchSelection,
            charaWorksMap,
            charaWorkSearchMap
        );

        // 2. 各種詳細フィルターの適用（filterUtils）
        const filtered = applyDetailFilters(searched, effectiveDetailFilters, charaWorksMap, {
            charaWorkIdsMap,
            workTitleToIdsMap,
        });

        // 3. 並べ替えの適用（sortUtils）
        return sortCharacters(filtered, sortField, sortOrder, randomKey);
    }, [
        isAdmin,
        allCharas,
        searchQuery,
        searchSelection,
        effectiveDetailFilters,
        sortField,
        sortOrder,
        randomKey,
        charaWorksMap,
        charaWorkSearchMap,
        charaWorkIdsMap,
        workTitleToIdsMap,
    ]);

    const visibleTableColumns = createCharacterTableColumns({
        visibleColumns,
        isRelationshipSearch,
        searchQuery,
        searchSelection,
        sortField,
    }).filter((col) => col.show);

    // =============================
    const handleExportJson = () => {
        exportDataToJson({
            entityType: "character",
            target: filteredCharas,
            charactersPool: allCharas,
            charaWorks: allCharaWorks,
        });
    };

    const handleExportCsv = () => {
        exportDataToCsv({
            entityType: "character",
            target: filteredCharas,
            charactersPool: allCharas,
            charaWorks: allCharaWorks,
            works: allWorks as unknown as Work[],
        });
    };
    // ========================
    // 編集権限（isAdmin）があるときだけ「キャラ追加」を表示
    const { authItem, logoutConfirmModal } = useAuthActionModal(); // ログインボタン用
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const floatingActionItems: FloatingActionItem[] = [
        ...(authItem ? [authItem] : []),
        ...(isAdmin
            ? [
                {
                    id: "export-characters",
                    label: FLOATING_ACTION_LABELS.export,
                    title: "表示中のキャラ一覧を出力",
                    variant: "default" as const,
                    icon: FLOATING_ACTION_ICONS.export,
                    onClick: () => setIsExportModalOpen(true),
                },
                {
                    id: "create-character",
                    label: "キャラ追加",
                    title: "キャラを新規追加する",
                    variant: "add" as const,
                    icon: FLOATING_ACTION_ICONS.add,
                    onClick: () => router.push("/characters/new"),
                },
            ]
            : []),
        {
            id: "go-to-works",
            label: "作品一覧",
            title: "作品一覧へ移動",
            variant: "default" as const,
            icon: FLOATING_ACTION_ICONS.change,
            onClick: () => router.push("/works"),
        },
        {
            id: "go-to-top",
            label: FLOATING_ACTION_LABELS.home,
            title: "トップページへ移動",
            variant: "default" as const,
            icon: FLOATING_ACTION_ICONS.home,
            onClick: () => router.push("/"),
        },
    ];

    // ==================================
    if (isLoading) {
        return <LoadingScreen message="キャラクターデータを読み込み中..." />;
    }

    return (
        <div className="min-h-screen w-full bg-white text-black">
            <main className="p-4 pb-20 md:p-6 md:pb-20 max-w-7xl mx-auto w-full overflow-x-hidden text-black bg-white">
                <h1 className="text-xl text-slate-800 font-bold mt-1 mb-6">キャラクター一覧 ({filteredCharas.length}人)</h1>

                {/* 検索 ＆ 並べ替え ＆ フィルターコントロールエリア */}
                <CharacterToolbar
                    isAdmin={isAdmin}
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
                    detailFilters={detailFilters}
                    setDetailFilters={setDetailFilters}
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
                {logoutConfirmModal}

                <ExportModal
                    isOpen={isExportModalOpen}
                    title="キャラクターデータの出力"
                    message="表示中のキャラ一覧をどの形式で保存しますか？"
                    onClose={() => setIsExportModalOpen(false)}
                    onExportCsv={handleExportCsv}
                    onExportJson={handleExportJson}
                />
            </main>
        </div>
    );
}
