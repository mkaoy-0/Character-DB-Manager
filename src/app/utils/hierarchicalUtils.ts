// src/app/utils/hierarchicalUtils.ts
import type { HierarchicalChild, HierarchicalEntry } from '@/app/types/dataTypes';

// 子要素の配列を安全に正規化
export function normalizeHierarchicalChildren(raw: unknown): HierarchicalChild[] {
    if (!Array.isArray(raw)) return [];
    return raw
        .filter((child): child is { term?: unknown; description?: unknown } =>
            typeof child === 'object' && child !== null
        )
        .map((child) => ({
            term: child.term == null ? '' : String(child.term),
            description: child.description == null ? '' : String(child.description),
        }));
}

// glossary 用正規化（配列形式・旧 Record<string, string> 両対応）
export function normalizeGlossaryList(raw: unknown): HierarchicalEntry[] {
    if (!raw) return [];

    if (Array.isArray(raw)) {
        return raw
            .filter((item): item is { term?: unknown; description?: unknown; children?: unknown } =>
                typeof item === 'object' && item !== null
            )
            .map((item) => ({
                term: item.term == null ? '' : String(item.term),
                description: item.description == null ? '' : String(item.description),
                children: normalizeHierarchicalChildren(item.children),
            }));
    }

    if (typeof raw === 'object') {
        return Object.entries(raw as Record<string, unknown>).map(([term, description]) => ({
            term,
            description: description == null ? '' : String(description),
            children: [],
        }));
    }

    return [];
}

// details 用正規化（配列形式・旧文字列 TEXT 両対応）
export function normalizeDetailsList(raw: unknown): HierarchicalEntry[] {
    if (!raw) return [];

    if (Array.isArray(raw)) {
        return raw
            .filter((item): item is { term?: unknown; description?: unknown; children?: unknown } =>
                typeof item === 'object' && item !== null
            )
            .map((item) => ({
                term: item.term == null ? '' : String(item.term),
                description: item.description == null ? '' : String(item.description),
                children: normalizeHierarchicalChildren(item.children),
            }));
    }

    if (typeof raw === 'string') {
        const trimmed = raw.trim();
        if (!trimmed) return [];
        return [
            {
                term: '詳細',
                description: raw,
                children: [],
            },
        ];
    }

    return [];
}
