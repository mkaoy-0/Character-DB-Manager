// src/app/hooks/useDeleteEntity.ts

import { useState } from 'react';
import { deleteImagesFromSupabase } from './useImageUpload';
import { deleteChara_WorksByWorkId, deleteWork } from '@/app/services/workService';
import { deleteChara_WorksByCharaId, deleteChara } from '@/app/services/characterService';

export type DeleteTarget =
    | {
          type: 'work';
          id: string;
          logo?: string | null;
          image_urls?: string[] | null;
      }
    | {
          type: 'character';
          id: string;
          image_url_fullbody?: string | null;
          image_urls?: string[] | null;
      };

function collectImageUrls(target: DeleteTarget): string[] {
    const rawUrls: Array<string | null | undefined> =
        target.type === 'work'
            ? [target.logo, ...(target.image_urls ?? [])]
            : [target.image_url_fullbody, ...(target.image_urls ?? [])];

    const validUrls = rawUrls.filter(
        (url): url is string => typeof url === 'string' && url.trim().length > 0
    );

    return Array.from(new Set(validUrls));
}

async function deleteDatabaseRecords(target: DeleteTarget): Promise<void> {
    if (target.type === 'work') {
        await deleteChara_WorksByWorkId(target.id);
        await deleteWork(target.id);
        return;
    }

    // キャラ側
    await deleteChara_WorksByCharaId(target.id);
    await deleteChara(target.id);
}

export function useDeleteEntity() {
    const [isDeleting, setIsDeleting] = useState(false);

    const deleteEntity = async (target: DeleteTarget): Promise<void> => {
        if (isDeleting) return;

        setIsDeleting(true);
        try {
            // 1. DB側の関連＆本体を削除
            await deleteDatabaseRecords(target);

            // 2. 紐づいていた画像を Storage から削除
            const imageUrls = collectImageUrls(target);
            if (imageUrls.length > 0) {
                try {
                    await deleteImagesFromSupabase(imageUrls);
                } catch (storageError) {
                    // DB削除は完了しているため、画像削除失敗はログに残す形にしておく
                    console.error('Storage画像削除に失敗しましたが、DB削除は完了しています:', storageError);
                }
            }
        } finally {
            setIsDeleting(false);
        }
    };

    return {
        deleteEntity,
        isDeleting,
    };
}