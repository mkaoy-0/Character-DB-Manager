// src/app/hooks/useImageSessionTracker.ts

'use client';

import { useState, useRef, useCallback } from 'react';
import { deleteImagesFromSupabase } from '@/app/hooks/useImageUpload';

// 空文字や空白のみのURLを除外し、重複を排除する
function normalizeUrls(urls: (string | null | undefined)[]): string[] {
    const result: string[] = [];
    const seen = new Set<string>();

    for (const url of urls) {
        if (typeof url !== 'string') continue;
        const trimmed = url.trim();
        if (!trimmed || seen.has(trimmed)) continue;
        seen.add(trimmed);
        result.push(trimmed);
    }

    return result;
}

// 順序に依存せず同一のURL集合かを判定する（initSession の不要な再発火防止用）
function isSameUrlSet(a: Set<string>, b: string[]): boolean {
    if (a.size !== b.length) return false;
    for (const url of b) {
        if (!a.has(url)) return false;
    }
    return true;
}

export interface ImageSessionTracker {
    addedUrls: string[];
    deletedUrls: string[];
    // 編集画面の初期データ取得完了時に呼ぶ（基準スナップショットを確定。force=trueで強制再初期化）
    initSession: (initialUrls: (string | null | undefined)[], force?: boolean) => void;
    // 配列枠（image_urls）の更新を通知し、追加・削除を自動追跡する
    syncUrlList: (nextUrls: (string | null | undefined)[], prevUrls: (string | null | undefined)[]) => void;
    // 単一枠（fullbody / logo）の更新を通知し、差し替え・削除・追加を追跡する
    syncSingleUrl: (nextUrl: string | null | undefined, prevUrl: string | null | undefined) => void;
    // 保存成功時：deletedUrls と「追加後に外されたURL」を一括削除し、現在のURL群を新しい基準として確定する
    commitOnSaveSuccess: (currentUrls: (string | null | undefined)[]) => Promise<void>;
    // 破棄時（キャンセル／戻る）：セッション中に追加したURL（途中で消したもの含む）を一括削除する
    discardOnCancel: () => Promise<void>;
    // 状態のみリセットする（必要に応じて）
    resetSession: () => void;
}

export function useImageSessionTracker(): ImageSessionTracker {
    // 画面を開いた時点（または直近の保存成功時点）の基準URL集合
    const baselineSetRef = useRef<Set<string>>(new Set());
    // セッション中に追加されたURLを「途中で削除されても」保持する集合（追加→削除→破棄の回収用）
    const sessionUploadedRef = useRef<Set<string>>(new Set());
    // initSession がすでに完了しているか（同一参照・再レンダリング時のリセット防止用）
    const isInitializedRef = useRef<boolean>(false);
    // 破棄・保存の二重実行を防ぐガード
    const isCleaningRef = useRef<boolean>(false);

    // 現在の画面上に残っている「初期になかった追加URL」（参照・デバッグ用）
    const [addedUrls, setAddedUrls] = useState<string[]>([]);
    // 今回の編集セッション中に外されたURL（初期にあったもの）
    const [deletedUrls, setDeletedUrls] = useState<string[]>([]);

    // 内部ヘルパ：追加・削除セットへURLを反映する
    const applyDiff = useCallback((added: string[], removed: string[]) => {
        const cleanAdded = normalizeUrls(added);
        const cleanRemoved = normalizeUrls(removed);

        if (cleanAdded.length === 0 && cleanRemoved.length === 0) return;

        // 初期基準にないURLは、後で消されても保存時/破棄時の回収対象として記録
        for (const url of cleanAdded) {
            if (!baselineSetRef.current.has(url)) {
                sessionUploadedRef.current.add(url);
            }
        }

        setAddedUrls((prevAdded) => {
            const nextSet = new Set(prevAdded);

            for (const url of cleanAdded) {
                if (!baselineSetRef.current.has(url)) {
                    nextSet.add(url);
                }
            }
            for (const url of cleanRemoved) {
                nextSet.delete(url);
            }

            return Array.from(nextSet);
        });

        setDeletedUrls((prevDeleted) => {
            const nextSet = new Set(prevDeleted);

            // 削除されたURLのうち、初期から存在していたものだけを保存時削除候補へ
            for (const url of cleanRemoved) {
                if (baselineSetRef.current.has(url)) {
                    nextSet.add(url);
                }
            }
            // 再追加されたURLは deleted 側から外す
            for (const url of cleanAdded) {
                nextSet.delete(url);
            }

            return Array.from(nextSet);
        });
    }, []);

    // 初期ロード完了時に基準をセット
    const initSession = useCallback(
        (initialUrls: (string | null | undefined)[], force = false) => {
            const normalized = normalizeUrls(initialUrls);

            // 初期化済みかつ基準URL集合が同じなら、sessionUploadedRef を壊さないようスキップ
            if (
                !force &&
                isInitializedRef.current &&
                isSameUrlSet(baselineSetRef.current, normalized)
            ) {
                return;
            }

            baselineSetRef.current = new Set(normalized);
            // セッション開始（または強制再初期化）時にアップロード履歴もクリア
            sessionUploadedRef.current = new Set();
            isInitializedRef.current = true;
            setAddedUrls([]);
            setDeletedUrls([]);
            isCleaningRef.current = false;
        },
        []
    );

    // 配列枠（image_urls）の差分検知
    const syncUrlList = useCallback(
        (nextUrls: (string | null | undefined)[], prevUrls: (string | null | undefined)[]) => {
            const prevSet = new Set(normalizeUrls(prevUrls));
            const nextSet = new Set(normalizeUrls(nextUrls));

            const added = Array.from(nextSet).filter((u) => !prevSet.has(u));
            const removed = Array.from(prevSet).filter((u) => !nextSet.has(u));

            applyDiff(added, removed);
        },
        [applyDiff]
    );

    // 単一枠（image_url_fullbody / logo）の差分検知
    const syncSingleUrl = useCallback(
        (nextUrl: string | null | undefined, prevUrl: string | null | undefined) => {
            const prevClean = typeof prevUrl === 'string' ? prevUrl.trim() : '';
            const nextClean = typeof nextUrl === 'string' ? nextUrl.trim() : '';

            if (prevClean === nextClean) return;

            const added = nextClean ? [nextClean] : [];
            const removed = prevClean ? [prevClean] : [];

            applyDiff(added, removed);
        },
        [applyDiff]
    );

    // 保存成功時：削除対象（deletedUrls ＋ セッション追加分のうち未使用URL）をまとめてStorage削除し、基準を更新
    const commitOnSaveSuccess = useCallback(
        async (currentUrls: (string | null | undefined)[]) => {
            // 関数冒頭で二重実行ガードを立て、finally で必ず解除する
            if (isCleaningRef.current) return;
            isCleaningRef.current = true;

            try {
                const normalizedCurrent = normalizeUrls(currentUrls);
                const currentSet = new Set(normalizedCurrent);

                // 初期から消えたURL + セッション中に追加して最終的に残っていないURL
                const unusedUploadedUrls = Array.from(sessionUploadedRef.current).filter(
                    (url) => !currentSet.has(url)
                );
                const targets = normalizeUrls([...deletedUrls, ...unusedUploadedUrls]);

                if (targets.length > 0) {
                    try {
                        await deleteImagesFromSupabase(targets);
                        console.log('保存時：不要画像のストレージ削除完了:', targets);
                    } catch (error) {
                        console.error('保存時：不要画像のストレージ削除に失敗しました:', error);
                    }
                }

                // 同画面で連続保存する場合に備え、現在値を新基準にして追跡をリセット
                baselineSetRef.current = new Set(normalizedCurrent);
                sessionUploadedRef.current = new Set();
                isInitializedRef.current = true;
                setAddedUrls([]);
                setDeletedUrls([]);
            } finally {
                isCleaningRef.current = false;
            }
        },
        [deletedUrls]
    );

    // 破棄時：セッション中に追加したURL（途中で消したもの含む）をまとめてStorage削除してリセット
    const discardOnCancel = useCallback(async () => {
        // 関数冒頭で二重実行ガードを立て、finally で必ず解除する
        if (isCleaningRef.current) return;
        isCleaningRef.current = true;

        try {
            // addedUrls だけでなく sessionUploadedRef 全体を回収
            const targets = normalizeUrls([
                ...Array.from(sessionUploadedRef.current),
                ...addedUrls,
            ]);

            if (targets.length > 0) {
                try {
                    await deleteImagesFromSupabase(targets);
                    console.log('破棄時：追加画像のストレージ削除完了:', targets);
                } catch (error) {
                    console.error('破棄時：追加画像のストレージ削除に失敗しました:', error);
                }
            }

            sessionUploadedRef.current = new Set();
            setAddedUrls([]);
            setDeletedUrls([]);
        } finally {
            isCleaningRef.current = false;
        }
    }, [addedUrls]);

    const resetSession = useCallback(() => {
        baselineSetRef.current = new Set();
        sessionUploadedRef.current = new Set();
        isInitializedRef.current = false;
        setAddedUrls([]);
        setDeletedUrls([]);
        isCleaningRef.current = false;
    }, []);

    return {
        addedUrls,
        deletedUrls,
        initSession,
        syncUrlList,
        syncSingleUrl,
        commitOnSaveSuccess,
        discardOnCancel,
        resetSession,
    };
}
