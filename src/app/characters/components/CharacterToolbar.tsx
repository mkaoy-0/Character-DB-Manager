// src/app/characters/components/CharacterToolbar.tsx
'use client';

import { SearchTarget } from "../utils/searchUtils";
import { SortField, SortOrder } from "../utils/sortUtils";

type CharacterToolbarProps = {
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    searchTarget: SearchTarget;
    setSearchTarget: (target: SearchTarget) => void;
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
    searchTarget,
    setSearchTarget,
    sortField,
    setSortField,
    sortOrder,
    setSortOrder,
    randomKey,
    setRandomKey,
}: CharacterToolbarProps) {
    return (
        <div className="flex flex-col md:flex-row gap-4 mb-4 items-center justify-between">
            {/* 検索ターゲット選択 ＋ 検索入力 */}
            <div className="flex items-center gap-2 w-full max-w-lg">
                <select
                    value={searchTarget}
                    onChange={(e) => setSearchTarget(e.target.value as SearchTarget)}
                    className="border px-3 py-2 rounded-lg bg-white text-black text-sm shrink-0"
                >
                    <option value="all">すべて</option>
                    <option value="name">名前</option>
                    <option value="real_name">本名</option>
                    <option value="gender">性別</option>
                    <option value="theme_color">テーマカラー</option>
                    <option value="likes">好きなもの</option>
                    <option value="dislikes">嫌いなもの</option>
                    <option value="skills">特技</option>
                    <option value="first_person">一人称</option>
                    <option value="second_person">二人称</option>
                    <option value="work">作品名</option>
                    <option value="relationship_target">関係性(相手名)</option>
                    <option value="relationship_name">関係性(間柄)</option>
                </select>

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
    );
}