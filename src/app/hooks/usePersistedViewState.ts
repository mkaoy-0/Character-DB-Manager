// src/app/hooks/usePersistedViewState.ts
'use client';

import { useCallback, useEffect, useState } from "react";

export function usePersistedViewState<T extends Record<string, unknown>>(
    storageKey: string,
    defaults: T
) {
    const [state, setState] = useState<T>(defaults);
    const [isHydrated, setIsHydrated] = useState(false);

    // 初回マウント時に localStorage から復元
    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(storageKey);
            if (raw) {
                const parsed = JSON.parse(raw) as Partial<T>;
                if (parsed && typeof parsed === "object") {
                    setState((prev) => ({ ...prev, ...parsed }));
                }
            }
        } catch (e) {
            console.error(`Failed to load persisted state (${storageKey}):`, e);
        } finally {
            setIsHydrated(true);
        }
    }, [storageKey]);

    // 復元完了後に state が変わったら保存
    useEffect(() => {
        if (!isHydrated) return;
        try {
            window.localStorage.setItem(storageKey, JSON.stringify(state));
        } catch (e) {
            console.error(`Failed to save persisted state (${storageKey}):`, e);
        }
    }, [isHydrated, storageKey, state]);

    // 個別フィールド更新ヘルパー（useState の setXxx と同じ感覚で使える）
    const setField = useCallback(<K extends keyof T>(key: K, value: T[K] | ((prev: T[K]) => T[K])) => {
        setState((prev) => {
            const nextValue =
                typeof value === "function"
                    ? (value as (prevVal: T[K]) => T[K])(prev[key])
                    : value;
            return { ...prev, [key]: nextValue };
        });
    }, []);

    // 指定キーだけ、または全項目を初期値に戻す
    const resetState = useCallback(
        (keys?: (keyof T)[]) => {
            if (!keys || keys.length === 0) {
                setState(defaults);
                return;
            }
            setState((prev) => {
                const next = { ...prev };
                for (const key of keys) {
                    next[key] = defaults[key];
                }
                return next;
            });
        },
        [defaults]
    );

    return {
        state,
        setState,
        setField,
        resetState,
        isHydrated,
    };
}