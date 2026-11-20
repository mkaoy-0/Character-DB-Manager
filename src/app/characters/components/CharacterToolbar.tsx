// src/app/characters/components/CharacterToolbar.tsx
'use client';

import { useEffect, useState } from "react";
import {
    getSearchTargetLabel,
    INITIAL_SEARCH_SELECTION,
    FIELD_SEARCH_TARGET_OPTIONS,
    RELATIONSHIP_SEARCH_TARGET_OPTIONS,
    SearchSelectionState,
    SearchTarget,
} from "../utils/searchUtils";
import { SortField, SortOrder } from "../utils/sortUtils";

// モーダルを閉じたときに並べる検索対象タグの最大数（超えた分は "+N" で省略）
export const MAX_VISIBLE_SEARCH_TAGS = 3;

const RELATIONSHIP_TARGETS: SearchTarget[] = [
    "relationship_target",
    "relationship_name",
];

function isRelationshipTarget(target: SearchTarget): boolean {
    return target === "relationship_target" || target === "relationship_name";
}

type CharacterToolbarProps = {
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    searchSelection: SearchSelectionState;
    setSearchSelection: React.Dispatch<React.SetStateAction<SearchSelectionState>>;
    sortField: SortField;
    setSortField: (field: SortField) => void;
    sortOrder: SortOrder;
    setSortOrder: React.Dispatch<React.SetStateAction<SortOrder>>;
    randomKey: number;
    setRandomKey: React.Dispatch<React.SetStateAction<number>>;
};

export default function CharacterToolbar({
    searchQuery,
    setSearchQuery,
    searchSelection,
    setSearchSelection,
    sortField,
    setSortField,
    sortOrder,
    setSortOrder,
    randomKey,
    setRandomKey,
}: CharacterToolbarProps) {
    const [mounted, setMounted] = useState(false);
    const [isOpenModal, setIsOpenModal] = useState(false);
    const [isRelationshipOpen, setIsRelationshipOpen] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (isOpenModal) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpenModal]);

    // 「すべて」ボタンを押したとき
    const handleSelectAll = () => {
        setSearchSelection((prev) => {
            const selectedRelTargets = prev.targets.filter(isRelationshipTarget);
            // 「すべて＋関係性」状態から「すべて」を押したら、「すべて」を外して関係性のみにする
            if (prev.isAll && selectedRelTargets.length > 0) {
                return {
                    isAll: false,
                    targets: selectedRelTargets,
                };
            }
            return INITIAL_SEARCH_SELECTION;
        });
    };

    // 通常項目を押したとき
    const handleToggleFieldTarget = (target: SearchTarget) => {
        setSearchSelection((prev) => {
            // 「すべて」選択中から通常項目を押したら、「すべて」や関係性を外して押した項目だけにする
            if (prev.isAll) {
                return {
                    isAll: false,
                    targets: [target],
                };
            }

            const exists = prev.targets.includes(target);
            const nextTargets = exists
                ? prev.targets.filter((t) => t !== target)
                : [...prev.targets, target];

            if (nextTargets.length === 0) {
                return INITIAL_SEARCH_SELECTION;
            }

            return {
                isAll: false,
                targets: nextTargets,
            };
        });
    };

    // 関係性の子項目（相手名 / 関係性名）を押したとき
    const handleToggleRelationshipChild = (target: SearchTarget) => {
        setSearchSelection((prev) => {
            // 「すべて」選択中なら、「すべて」を維持したまま関係性子項目を追加/切替（「すべて＋関係性」）
            if (prev.isAll) {
                const existsInAll = prev.targets.includes(target);
                const nextTargets = existsInAll
                    ? prev.targets.filter((t) => t !== target)
                    : Array.from(new Set([...prev.targets, target]));

                return {
                    isAll: true,
                    targets: nextTargets,
                };
            }

            const exists = prev.targets.includes(target);
            const nextTargets = exists
                ? prev.targets.filter((t) => t !== target)
                : [...prev.targets, target];

            // 関係性だけ選ばれている状態で外して0件になったら、自動で「すべて」に戻る
            if (nextTargets.length === 0) {
                return INITIAL_SEARCH_SELECTION;
            }

            return {
                isAll: false,
                targets: nextTargets,
            };
        });
    };

    // 「関係性」親行を押したとき（アコーディオン展開＋相手名・関係性名の一括ON/OFF）
    const handleToggleRelationshipGroup = () => {
        const currentRelTargets = searchSelection.targets.filter(isRelationshipTarget);
        const hasBoth = RELATIONSHIP_TARGETS.every((t) => currentRelTargets.includes(t));

        setSearchSelection((prev) => {
            // 「すべて」選択中なら、「すべて」を外さず関係性両方を付与（「すべて＋関係性」）
            if (prev.isAll) {
                const allRelSelected = RELATIONSHIP_TARGETS.every((t) => prev.targets.includes(t));
                const nextTargets = allRelSelected
                    ? prev.targets.filter((t) => !RELATIONSHIP_TARGETS.includes(t))
                    : Array.from(new Set([...prev.targets, ...RELATIONSHIP_TARGETS]));

                return {
                    isAll: true,
                    targets: nextTargets,
                };
            }

            const nextTargets = hasBoth
                ? prev.targets.filter((t) => !RELATIONSHIP_TARGETS.includes(t))
                : Array.from(new Set([...prev.targets, ...RELATIONSHIP_TARGETS]));

            // 「関係性」だけが選択されている状態で外して0件になったら、自動で「すべて」に戻る
            if (nextTargets.length === 0) {
                return INITIAL_SEARCH_SELECTION;
            }

            return {
                isAll: false,
                targets: nextTargets,
            };
        });

        setIsRelationshipOpen(true);
    };

    const selectedRelCount = RELATIONSHIP_SEARCH_TARGET_OPTIONS.filter((opt) =>
        searchSelection.targets.includes(opt.value)
    ).length;

    const toolbarTags: string[] = searchSelection.isAll
        ? [
              "すべて",
              ...searchSelection.targets
                  .filter(isRelationshipTarget)
                  .map((t) => getSearchTargetLabel(t)),
          ]
        : searchSelection.targets.map((t) => getSearchTargetLabel(t));

    const visibleTags = toolbarTags.slice(0, MAX_VISIBLE_SEARCH_TAGS);
    const hiddenTagCount = Math.max(0, toolbarTags.length - MAX_VISIBLE_SEARCH_TAGS);

    return (
        <div className="mb-4">
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
                {/* 検索対象モーダル起動ボタン ＋ 検索入力 */}
                <div className="flex items-center gap-2 w-full max-w-xl">
                    <button
                        type="button"
                        onClick={() => setIsOpenModal(true)}
                        className="border px-3 py-2 rounded-lg bg-white text-black text-sm hover:bg-gray-50 transition shrink-0 font-medium"
                    >
                        検索対象
                    </button>

                    <input
                        type="text"
                        placeholder="キーワードで検索..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="border px-4 py-2 rounded-lg w-full bg-white text-black text-sm"
                    />
                </div>

                {/* 並べ替えコントロール */}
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

            {/* 選択中タグ表示エリア */}
            <div className="flex flex-wrap items-center gap-1.5 mt-2 text-xs">
                <span className="text-gray-500">対象:</span>
                {visibleTags.map((tagLabel, idx) => (
                    <span
                        key={`${tagLabel}-${idx}`}
                        className={`px-2.5 py-0.5 rounded-full border font-medium ${
                            tagLabel === "すべて"
                                ? "bg-blue-50 text-blue-700 border-blue-200"
                                : "bg-gray-100 text-gray-800 border-gray-200"
                        }`}
                    >
                        {tagLabel}
                    </span>
                ))}
                {hiddenTagCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-gray-200 text-gray-700 font-semibold">
                        +{hiddenTagCount}
                    </span>
                )}
            </div>

            {/* 検索対象選択モーダル */}
            {mounted && isOpenModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-sm pointer-events-auto"
                    onClick={() => setIsOpenModal(false)}
                >
                    <div
                        className="bg-white text-black rounded-xl shadow-xl border border-gray-200 w-full max-w-md max-h-[85vh] flex flex-col overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-4 py-3 border-b flex items-center justify-between">
                            <h2 className="font-bold text-base">検索対象を選択</h2>
                            <button
                                type="button"
                                onClick={() => setIsOpenModal(false)}
                                className="text-gray-500 hover:text-black text-sm px-2 py-1"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="p-4 overflow-y-auto space-y-2 text-sm">
                            {/* 「すべて」行 */}
                            <button
                                type="button"
                                onClick={handleSelectAll}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border text-left transition ${
                                    searchSelection.isAll
                                        ? "border-blue-500 bg-blue-50/70 font-semibold text-blue-900"
                                        : "border-gray-200 hover:bg-gray-50"
                                }`}
                            >
                                <span
                                    className={`w-4 h-4 rounded flex items-center justify-center text-xs shrink-0 ${
                                        searchSelection.isAll
                                            ? "bg-blue-600 text-white"
                                            : "border border-gray-400 bg-white"
                                    }`}
                                >
                                    {searchSelection.isAll ? "✓" : ""}
                                </span>
                                <span>すべて</span>
                                <span className="text-[11px] text-gray-500 ml-auto">関係性を除く全項目</span>
                            </button>

                            <div className="border-t border-gray-100 pt-2 space-y-1">
                                {FIELD_SEARCH_TARGET_OPTIONS.map((option) => {
                                    const isDirectSelected =
                                        !searchSelection.isAll && searchSelection.targets.includes(option.value);
                                    const isIncludedByAll = searchSelection.isAll;

                                    return (
                                        <button
                                            key={option.value}
                                            type="button"
                                            onClick={() => handleToggleFieldTarget(option.value)}
                                            className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-left transition ${
                                                isDirectSelected
                                                    ? "bg-blue-50/60 text-black font-medium"
                                                    : isIncludedByAll
                                                    ? "text-gray-700 hover:bg-gray-50"
                                                    : "text-gray-600 hover:bg-gray-50"
                                            }`}
                                        >
                                            {isDirectSelected ? (
                                                <span className="w-4 h-4 rounded bg-blue-600 text-white flex items-center justify-center text-xs shrink-0">
                                                    ✓
                                                </span>
                                            ) : isIncludedByAll ? (
                                                <span className="w-4 h-4 flex items-center justify-center text-blue-500 font-bold text-sm shrink-0">
                                                    ・
                                                </span>
                                            ) : (
                                                <span className="w-4 h-4 rounded border border-gray-300 bg-white shrink-0" />
                                            )}
                                            <span>{option.label}</span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* 「関係性」アコーディオン */}
                            <div className="border-t border-gray-200 pt-2">
                                <div className="flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-gray-50">
                                    <button
                                        type="button"
                                        onClick={handleToggleRelationshipGroup}
                                        className="flex items-center gap-2.5 text-left flex-1"
                                    >
                                        <span
                                            className={`w-4 h-4 rounded flex items-center justify-center text-xs shrink-0 ${
                                                selectedRelCount === 2
                                                    ? "bg-blue-600 text-white"
                                                    : selectedRelCount === 1
                                                    ? "bg-blue-100 text-blue-700 border border-blue-400"
                                                    : "border border-gray-300 bg-white"
                                            }`}
                                        >
                                            {selectedRelCount === 2 ? "✓" : selectedRelCount === 1 ? "−" : ""}
                                        </span>
                                        <span className="font-medium">関係性</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setIsRelationshipOpen((prev) => !prev)}
                                        className="text-xs text-gray-500 hover:text-black px-2 py-1"
                                        aria-expanded={isRelationshipOpen}
                                    >
                                        {isRelationshipOpen ? "▲ 閉じる" : "▼ 開く"}
                                    </button>
                                </div>

                                {isRelationshipOpen && (
                                    <div className="pl-7 pr-3 py-1 space-y-1 bg-gray-50/70 rounded-lg mt-1">
                                        {RELATIONSHIP_SEARCH_TARGET_OPTIONS.map((subOpt) => {
                                            const isSubSelected = searchSelection.targets.includes(subOpt.value);

                                            return (
                                                <button
                                                    key={subOpt.value}
                                                    type="button"
                                                    onClick={() => handleToggleRelationshipChild(subOpt.value)}
                                                    className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded text-left hover:bg-white transition"
                                                >
                                                    <span
                                                        className={`w-4 h-4 rounded flex items-center justify-center text-xs shrink-0 ${
                                                            isSubSelected
                                                                ? "bg-blue-600 text-white"
                                                                : "border border-gray-300 bg-white"
                                                        }`}
                                                    >
                                                        {isSubSelected ? "✓" : ""}
                                                    </span>
                                                    <span>{subOpt.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="px-4 py-3 border-t bg-gray-50 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setIsOpenModal(false)}
                                className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition"
                            >
                                完了
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}