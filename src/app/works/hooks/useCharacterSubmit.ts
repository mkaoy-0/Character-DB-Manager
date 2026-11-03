'use client';

import { useState } from "react";
import * as workService from "@/app/services/workService";

type UseCharacterSubmitProps = {
    workId: string | null;
    custom_keysArray: string[];
    onSuccess: () => Promise<void>;
};

export function useCharacterSubmit({ workId, custom_keysArray, onSuccess }: UseCharacterSubmitProps) {
    // 新規キャラ追加用の入力State
    const [newCharaName, setNewCharaName] = useState<string>('');

    // キャラ追加
    const handleCharacterSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCharaName.trim() || !workId) return;

        try {
            // すでに同じ名前のキャラがDBに存在するかチェック
            const result = await workService.checkExistingCharaByName(newCharaName);
            if (!result.success) return;

            let targetCharaId = result.existingChara?.id;
            let existingCustomFields: Record<string, string> = result.existingChara?.custom_fields || {};

            // 存在しない場合は新規作成
            if (!targetCharaId) {
                const newChara = await workService.createNewCharaFromWorkPage(newCharaName, custom_keysArray);
                targetCharaId = newChara.id;
            } else {
                // 存在する場合はそのキャラのカスタム項目を更新
                await workService.updateCharaCustomFieldByWorkPage(targetCharaId, existingCustomFields, custom_keysArray);
            }

            // 中間テーブルに紐づけ登録
            await workService.insertChara_WorkByworkId(workId, targetCharaId);

            // 入力欄クリア、画面のキャラ一覧を再取得して反映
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
    };
}