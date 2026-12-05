// src/app/works/page.tsx
'use client';

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useFetchAllWorks } from "./hooks/useFetchAllWorks";
import { useFetchWorkCharacters } from "./hooks/useFetchWorkCharacters";
import { usePersistedWorksViewState } from "./hooks/usePersistedWorksViewState";
import LoadingScreen from "../components/LoadingScreen";
import { TH_CENTER, TD_CENTER } from "@/app/components/StyleDesign";
import { sortWorks } from "./utils/sortWorksUtils";
import { applyWorkFilters, WorkFilterState } from "./utils/workFilterUtils";
import { createWorkTableColumns } from "./components/workTableColumns";
import WorkToolbar from "./components/WorkToolbar";
import FloatingActionBar, {
    FLOATING_ACTION_ICONS,
    FLOATING_ACTION_LABELS,
    type FloatingActionItem
} from "@/app/components/FloatingActionBar";
import { useAuth } from "@/hooks/useAuth";
import {
    filterWorksBySearch,
    hasCharacterSearchTarget,
    hasGlossarySearchTarget,
} from "./utils/workSearchUtils";
import { useAuthActionModal } from "@/hooks/useAuthActionModal";
import { exportDataToJson } from "../utils/exportJsonUtils";
import { exportDataToCsv } from "../utils/exportCsvUtils";
import ExportModal from "../components/ExportModal";

export default function WorksPage() {
    const router = useRouter();
    const { isAdmin } = useAuth();
    const { allWorks, isLoading } = useFetchAllWorks();
    const { workCharactersMap } = useFetchWorkCharacters();

    const {
        searchQuery,
        setSearchQuery,
        selectedTargets,
        setSelectedTargets,
        sortField,
        setSortField,
        sortOrder,
        setSortOrder,
        workFilters,
        setWorkFilters,
        resetFilters: handleResetFilter,
    } = usePersistedWorksViewState();

    const [randomKey, setRandomKey] = useState(0);

    const hasQuery = searchQuery.trim().length > 0;
    const isCharacterColumnVisible = hasQuery && hasCharacterSearchTarget(selectedTargets);
    const isGlossaryColumnVisible = hasQuery && hasGlossarySearchTarget(selectedTargets);

    const effectiveWorkFilters = useMemo<WorkFilterState>(
        () =>
            isAdmin
                ? workFilters
                : {
                    ...workFilters,
                    selectedVisibility: [],
                },
        [workFilters, isAdmin]
    );

    const displayedWorks = useMemo(() => {
        // 0. 一般ユーザー（非管理者）には非公開作品を表示しない
        const visibleWorks = isAdmin
            ? allWorks
            : allWorks.filter((work) => work.show_work !== false);

        // 1. 検索機能の適用
        const searched = filterWorksBySearch(
            visibleWorks,
            searchQuery,
            selectedTargets,
            workCharactersMap
        );

        // 2. 公開状態フィルターの適用
        const filtered = applyWorkFilters(searched, effectiveWorkFilters);

        // 3. 並べ替えの適用
        return sortWorks(filtered, sortField, sortOrder, randomKey);
    }, [
        isAdmin,
        allWorks,
        searchQuery,
        selectedTargets,
        workCharactersMap,
        effectiveWorkFilters,
        sortField,
        sortOrder,
        randomKey,
    ]);

    const visibleTableColumns = useMemo(() => {
        return createWorkTableColumns({
            isCharacterColumnVisible,
            isGlossaryColumnVisible,
            searchQuery,
            selectedTargets,
            workCharactersMap,
        }).filter((col) => col.show);
    }, [
        isCharacterColumnVisible,
        isGlossaryColumnVisible,
        searchQuery,
        selectedTargets,
        workCharactersMap,
    ]);

    // ==================================
    const handleExportJson = () => {
        exportDataToJson({
            entityType: "work",
            target: displayedWorks,
            worksPool: allWorks,
            workCharactersMap,
        });
    };

    const handleExportCsv = () => {
        exportDataToCsv({
            entityType: "work",
            target: displayedWorks,
            worksPool: allWorks,
            workCharactersMap,
        });
    };

    // 編集権限（isAdmin）があるときだけ「作品追加」を表示
    const { authItem, logoutConfirmModal } = useAuthActionModal();
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const floatingActionItems: FloatingActionItem[] = [
        ...(authItem ? [authItem] : []),
        ...(isAdmin
            ? [
                {
                    id: "export-works",
                    label: FLOATING_ACTION_LABELS.export,
                    title: "表示中の作品一覧を出力",
                    variant: "default" as const,
                    icon: FLOATING_ACTION_ICONS.export,
                    onClick: () => setIsExportModalOpen(true),
                },
                {
                    id: "create-work",
                    label: "作品追加",
                    title: "作品を新規追加する",
                    variant: "add" as const,
                    icon: FLOATING_ACTION_ICONS.add,
                    onClick: () => router.push("/works/new"),
                },
            ]
            : []),
        {
            id: "go-to-characters",
            label: "キャラ一覧",
            title: "キャラ一覧へ移動",
            variant: "default" as const,
            icon: FLOATING_ACTION_ICONS.change,
            onClick: () => router.push("/characters"),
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

    // ===================================
    if (isLoading) {
        return <LoadingScreen message="作品データを読み込み中..." />;
    }

    return (
        <div className="min-h-screen w-full bg-white text-black">
            <main className="p-4 pb-20 md:p-6 md:pb-20 max-w-7xl mx-auto w-full overflow-x-hidden text-black bg-white">
                <h1 className="text-xl text-slate-800 font-bold mt-1 mb-6">作品一覧 ({displayedWorks.length}作品)</h1>

                <WorkToolbar
                    isAdmin={isAdmin}
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    selectedTargets={selectedTargets}
                    setSelectedTargets={setSelectedTargets}
                    sortField={sortField}
                    setSortField={setSortField}
                    sortOrder={sortOrder}
                    setSortOrder={setSortOrder}
                    setRandomKey={setRandomKey}
                    workFilters={workFilters}
                    setWorkFilters={setWorkFilters}
                    onResetFilter={handleResetFilter}
                />

                {/* テーブル表示 */}
                <div className="border rounded-xl shadow-sm bg-white w-full overflow-x-auto">
                    <table className="w-full border-collapse min-w-[800px]">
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
                            {displayedWorks.map((item) => (
                                <tr
                                    key={item.id}
                                    onClick={() => router.push(`/works/${item.id}`)}
                                    className="hover:bg-gray-50 cursor-pointer transition"
                                >
                                    {visibleTableColumns.map((col) => (
                                        <td key={col.key} className={col.tdClassName || TD_CENTER}>
                                            {col.render(item)}
                                        </td>
                                    ))}
                                </tr>
                            ))}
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
                    title="作品データの出力"
                    message="表示中の作品一覧をどの形式で保存しますか？"
                    onClose={() => setIsExportModalOpen(false)}
                    onExportCsv={handleExportCsv}
                    onExportJson={handleExportJson}
                />
            </main>
        </div>
    );
}