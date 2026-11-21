'use client';

import { useState } from "react";
import * as workService from "@/app/services/workService";

type UseCharacterSubmitProps = {
    workId: string | null;
    custom_keysArray: string[];
    onSuccess: () => void | Promise<void>;
};

export type CandidateCharacter = {
    id: string;
    name: string;
    kana?: string | null;
};

export function useCharacterSubmit({ workId, custom_keysArray, onSuccess }: UseCharacterSubmitProps) {
    const [newCharaName, setNewCharaName] = useState<string>('');

    // 候補クリックで既存キャラを紐づける
    const handleSelectExistingCharacter = async (chara: CandidateCharacter) => {
        if (!workId) return;

        try {
            const result = await workService.checkExistingCharaByName(chara.name);
            const targetCharaId = result.existingChara?.id ?? chara.id;
            const existingCustomFields: Record<string, string> = result.existingChara?.custom_fields || {};

            await workService.updateCharaCustomFieldByWorkPage(
                targetCharaId,
                existingCustomFields,
                custom_keysArray
            );
            await workService.insertChara_WorkByworkId(workId, targetCharaId);

            setNewCharaName('');
            await onSuccess();
        } catch (error: any) {
            console.error("既存キャラ紐づけエラー:", error.message);
            alert("キャラクターの紐づけに失敗");
        }
    };

    // キャラ追加（既存のまま）
    const handleCharacterSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCharaName.trim() || !workId) return;

        try {
            const result = await workService.checkExistingCharaByName(newCharaName);
            if (!result.success) return;

            let targetCharaId = result.existingChara?.id;
            let existingCustomFields: Record<string, string> = result.existingChara?.custom_fields || {};

            if (!targetCharaId) {
                const newChara = await workService.createNewCharaFromWorkPage(newCharaName, custom_keysArray);
                targetCharaId = newChara.id;
            } else {
                await workService.updateCharaCustomFieldByWorkPage(targetCharaId, existingCustomFields, custom_keysArray);
            }

            await workService.insertChara_WorkByworkId(workId, targetCharaId);

            setNewCharaName('');
            await onSuccess();
        } catch (error: any) {
            console.error("キャラ追加エラー:", error.message);
            alert("キャラの追加に失敗");
        }
    };

    return {
        newCharaName,
        setNewCharaName,
        handleCharacterSubmit,
        handleSelectExistingCharacter,
    };
}