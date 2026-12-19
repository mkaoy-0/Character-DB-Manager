// src/app/utils/visibilityUtils.ts

export type SectionVisibility = {
    // 画面に表示するか（公開中 or 管理者）
    isVisible: boolean;
    // 公開設定はオフだが管理者権限で表示中か
    isHiddenForPublic: boolean;
};

/**
 * コンテンツの有無と公開フラグ・管理者権限から表示状態を判定する
 * @param hasContent コンテンツが存在するか（空でも表示する項目は true を渡す）
 * @param isShown 公開フラグ（show_xxx）
 * @param isAdmin 管理者か
 */
export function getSectionVisibility(
    hasContent: boolean,
    isShown: boolean | undefined | null,
    isAdmin: boolean
): SectionVisibility {
    const shown = Boolean(isShown);
    return {
        isVisible: hasContent && (shown || isAdmin),
        isHiddenForPublic: hasContent && !shown && isAdmin,
    };
}

// テキストが空白以外で存在するか判定するヘルパー
export function hasNonEmptyText(text: string | undefined | null): boolean {
    return Boolean(text && text.trim() !== "");
}

// 配列に1件以上要素があるかを判定する（階層リストなどの有無チェック用）
export function hasItems<T>(items: readonly T[] | undefined | null): boolean {
    return Array.isArray(items) && items.length > 0;
}


// ページ全体の公開状態を判定する（明示的に false のときだけ非公開）
export function getPageVisibility(
    showFlag: boolean | undefined | null,
    isAdmin: boolean
) {
    const isHidden = showFlag === false;
    return {
        // 一般ユーザーをブロックすべきか
        shouldBlock: isHidden && !isAdmin,
        // 管理者向けに「非公開表示中」バナーを出すか
        isHiddenForPublic: isHidden && isAdmin,
    };
}