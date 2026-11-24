// src/app/characters/hooks/useCharacterWork.ts

'use client';

import { useState } from "react";

type CustomItem = {
    term: string;
    description: string;
};

type UseCharacterWorkProps = {
    allWorks: any[];
    customFields: CustomItem[];
    setCustomFields: Function;
};

export function useCharacterWork({ allWorks, customFields, setCustomFields }: UseCharacterWorkProps) {
    const [selectedWorkIds, setSelectedWorkIds] = useState<string[]>([]);

    // 選んだ作品のカスタム項目を自動連動
    const handleWorkChange = (workId: string) => {
        let nextSelectedWorkIds = [...selectedWorkIds];

        if (nextSelectedWorkIds.includes(workId)) {
            nextSelectedWorkIds = nextSelectedWorkIds.filter(id => id !== workId);
        } else {
            nextSelectedWorkIds.push(workId);
        }

        // 今チェックが外された作品のカスタム項目を重複なしで全て集める
        const removedWorkIds = selectedWorkIds.filter(id => !nextSelectedWorkIds.includes(id));
        const removedKeysSet = new Set<string>();
        removedWorkIds.forEach(id => {
            const targetWork = allWorks.find(w => w.id === id);
            if (targetWork && targetWork.default_custom_keys) {
                targetWork.default_custom_keys.forEach((key: string) => {
                    removedKeysSet.add(key);
                });
            }
        });
        
        setSelectedWorkIds(nextSelectedWorkIds);

        // 現在選択中の全作品のカスタム項目を重複なしで全て集める
        const activeDefaultKeysSet = new Set<string>();
        nextSelectedWorkIds.forEach(id => {
            const targetWork = allWorks.find(w => w.id === id);
            if (targetWork && targetWork.default_custom_keys) {
                targetWork.default_custom_keys.forEach((key: string) => {
                    activeDefaultKeysSet.add(key);
                });
            }
        });

        // 現在入力されているカスタム項目の値（description）を一時的に保存しておく
        const currentValuesMap = new Map<string, string>();
        customFields.forEach(field => {
            if (field.term) {
                currentValuesMap.set(field.term, field.description);
            }
        });

        // 新しいカスタム項目のリストを組み立てる
        const newFields: CustomItem[] = [];

        // アクティブなデフォルト追加項目（と説明文）を順に追加
        activeDefaultKeysSet.forEach(key => {
            newFields.push({
                term: key,
                description: currentValuesMap.get(key) || '',
            });
        });

        // デフォルト項目の他に手動で追加されたもの、削除した項目のうち他のアクティブな作品も持っている項目があれば残す
        currentValuesMap.forEach((desc, term) => {
            if (activeDefaultKeysSet.has(term)) return;

            const isRemovedExclusiveKey = removedKeysSet.has(term) && !activeDefaultKeysSet.has(term);
            if (!isRemovedExclusiveKey) {
                newFields.push({
                    term,
                    description: desc
                });
            }
        });
        setCustomFields(newFields);
    };

    return {
        selectedWorkIds,
        setSelectedWorkIds,
        handleWorkChange,
    };
}