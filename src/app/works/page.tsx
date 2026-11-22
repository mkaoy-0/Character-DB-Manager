// src/app/works/page.tsx
'use client';

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useFetchAllWorks } from "./hooks/useFetchAllWorks";
import LoadingScreen from "../components/LoadingScreen";
import * as Style_allChara from "@/app/characters/components/Style_allChara";
import { sortWorksByReleaseDateAsc } from "./utils/sortWorksUtils";
import { createWorkTableColumns } from "./components/workTableColumns";

export default function WorksPage() {
    const router = useRouter();
    const { allWorks, isLoading } = useFetchAllWorks();

    const sortedWorks = useMemo(() => {
        return sortWorksByReleaseDateAsc(allWorks);
    }, [allWorks]);

    const visibleTableColumns = useMemo(() => {
        return createWorkTableColumns().filter((col) => col.show);
    }, []);

    if (isLoading) {
        return <LoadingScreen message="作品データを読み込み中..." />;
    }

    return (
        <main className="p-4 md:p-6 max-w-7xl mx-auto w-full overflow-x-hidden text-black bg-white">
            <h1 className="text-2xl font-bold mb-6">作品一覧 ({sortedWorks.length}作品)</h1>

            {/* テーブル表示 */}
            <div className="border rounded-xl shadow-sm bg-white w-full overflow-x-auto">
                <table className="w-full border-collapse min-w-[800px]">
                    <thead>
                        <tr className="border-b bg-gray-50 text-gray-700 text-sm">
                            {visibleTableColumns.map((col) => (
                                <th key={col.key} className={`${Style_allChara.TH_CENTER}`}>
                                    {col.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-sm text-black">
                        {sortedWorks.map((item) => (
                            <tr
                                key={item.id}
                                onClick={() => router.push(`/works/${item.id}`)}
                                className="hover:bg-gray-50 cursor-pointer transition"
                            >
                                {visibleTableColumns.map((col) => (
                                    <td key={col.key} className={col.tdClassName || Style_allChara.TD_CENTER}>
                                        {col.render(item)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </main>
    );
}