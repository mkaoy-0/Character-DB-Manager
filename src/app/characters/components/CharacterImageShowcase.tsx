// src/app/characters/components/CharacterImageShowcase.tsx

'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import ImageGallery from '@/app/components/ImageGallery';
import FullbodyUploader from './FullbodyUploader';

// 選択中アイテムの型（立ち絵か、image_urls由来のメイン/サブ画像か）
type SelectedImage =
    | { kind: 'fullbody'; url: string }
    | { kind: 'main'; url: string; index: number };

interface CharacterImageShowcaseProps {
    // DBから取得した画像URL一覧（先頭をメイン、以降をサブとして扱う）
    imageUrls?: string[] | null;
    // DBから取得した立ち絵URL（未設定・空文字ならなし扱い）
    fullbodyUrl?: string | null;
    // メイン表示枠に適用する既存クラス
    mainImageStyle: string;
}

// 全サムネイル共通のサイズ・枠クラス（立ち絵／メイン／サブを同じ大きさで揃える）
const THUMB_BOX_CLASS = 'relative shrink-0 w-14 h-14 rounded-lg overflow-hidden border transition-all cursor-pointer';
// 横スクロール帯のスクロールバーを消すクラス（グローバルCSS未定義でも効かせる）
const HIDE_SCROLLBAR_CLASS = '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden';

export default function CharacterImageShowcase({
    imageUrls,
    fullbodyUrl,
    mainImageStyle,
}: CharacterImageShowcaseProps) {
    // 画像存在フラグとサブ画像一覧（前提：メインなし・サブありは発生しない）
    const normalizedFullbodyUrl = fullbodyUrl?.trim() || '';
    const hasFullbody = Boolean(normalizedFullbodyUrl);
    const safeImageUrls = useMemo(
        () => (Array.isArray(imageUrls) ? imageUrls : []),
        [imageUrls]
    );
    // 配列参照が変わっても中身が同じならuseEffectを再実行しないためのキー
    const imageUrlsKey = safeImageUrls.join('\n');
    const hasMain = safeImageUrls.length > 0;
    const subImages = hasMain ? safeImageUrls.slice(1) : [];
    const hasSubImages = subImages.length > 0;

    // 帯を表示する条件：メインがあり、かつ（立ち絵がある or サブ画像が1枚以上ある）
    // ・立ち絵あり＋メインあり＋サブあり → 表示（[立ち絵] | ◀[メイン][サブ1]...▶）
    // ・立ち絵あり＋メインあり＋サブなし → 表示（[立ち絵] | [メイン]）
    // ・立ち絵あり＋メインなし＋サブなし → 非表示（初期表示は立ち絵）
    // ・立ち絵なし＋メインあり＋サブあり → 表示（◀[メイン][サブ1]...▶）
    // ・立ち絵なし＋メインあり＋サブなし → 非表示
    // ・立ち絵なし＋メインなし＋サブなし → 非表示（/no-image.png）
    const showThumbStrip = hasMain && (hasFullbody || hasSubImages);

    // 初期選択を決めるヘルパー（立ち絵あり・メインなしの時だけ立ち絵を優先）
    const getInitialSelectedImage = (): SelectedImage => {
        if (hasFullbody && !hasMain) {
            return { kind: 'fullbody', url: normalizedFullbodyUrl };
        }
        return {
            kind: 'main',
            url: hasMain ? safeImageUrls[0] : '/no-image.png',
            index: 0,
        };
    };

    // 現在メイン枠に表示している画像（クリック時はこの1枚だけが既存ライトボックスで開く）
    const [selectedImage, setSelectedImage] = useState<SelectedImage>(getInitialSelectedImage);

    // サムネイル帯（横スクロール領域）の参照と、あふれ判定・左右矢印の活性状態
    const carouselRef = useRef<HTMLDivElement | null>(null);
    const [hasCarouselOverflow, setHasCarouselOverflow] = useState(false);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    // DBデータの中身が変わったときだけ初期選択ルールを再適用する（依存配列の長さは常に固定）
    useEffect(() => {
        if (hasFullbody && !hasMain) {
            setSelectedImage({ kind: 'fullbody', url: normalizedFullbodyUrl });
            return;
        }
        setSelectedImage({
            kind: 'main',
            url: hasMain ? safeImageUrls[0] : '/no-image.png',
            index: 0,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [normalizedFullbodyUrl, hasMain, imageUrlsKey]);

    // カルーセルのあふれ状態とスクロール可能位置を更新する
    // ・一度も押す必要がない（あふれない）ときだけ矢印を非表示にする
    // ・あふれていて押せる余地があるときは、端の押せない側だけグレーアウトしてレイアウト揺れを防ぐ
    const updateScrollButtons = () => {
        const el = carouselRef.current;
        if (!el) {
            setHasCarouselOverflow(false);
            setCanScrollLeft(false);
            setCanScrollRight(false);
            return;
        }
        const maxScrollLeft = el.scrollWidth - el.clientWidth;
        const overflow = maxScrollLeft > 2;
        setHasCarouselOverflow(overflow);
        setCanScrollLeft(overflow && el.scrollLeft > 2);
        setCanScrollRight(overflow && maxScrollLeft - el.scrollLeft > 2);
    };

    // サブ画像数や帯の表示状態が変わったらあふれ判定・矢印状態を計算し直す（依存配列は常に3要素で固定）
    useEffect(() => {
        // レイアウト確定後に計測して、初期表示時のあふれ判定をズレにくくする
        const rafId = window.requestAnimationFrame(() => {
            updateScrollButtons();
        });
        const handleResize = () => updateScrollButtons();
        window.addEventListener('resize', handleResize);
        return () => {
            window.cancelAnimationFrame(rafId);
            window.removeEventListener('resize', handleResize);
        };
    }, [showThumbStrip, subImages.length, hasFullbody]);

    // 矢印クリックでカルーセルを横スクロール（選択状態は変えず、表示窓だけ動かす）
    const handleScrollCarousel = (direction: 'left' | 'right') => {
        const el = carouselRef.current;
        if (!el) return;
        const step = Math.max(160, Math.floor(el.clientWidth * 0.75));
        el.scrollBy({
            left: direction === 'left' ? -step : step,
            behavior: 'smooth',
        });
    };

    // 選択状態に応じた枠スタイルを共通化（立ち絵・メイン・サブで同一）
    const getThumbStateClass = (isSelected: boolean) =>
        isSelected
            ? 'border-slate-900 ring-2 ring-slate-900/20'
            : 'border-slate-200 opacity-80 hover:opacity-100';

    // 矢印の表示条件：サブ画像があり、かつ横スクロールであふれる枚数があるときのみ
    const showCarouselArrows = hasSubImages && hasCarouselOverflow;

    return (
        <div className="flex flex-col items-center justify-center w-full gap-3">
            {/* メイン表示枠：選択中の1枚だけを既存コンポーネントで描画し、既存の1枚ライトボックスを維持 */}
            <div className="relative w-120 h-120 max-w-full">
                {selectedImage.kind === 'fullbody' ? (
                    // 立ち絵選択時：FullbodyUploader側の既存1枚プレビューをそのまま利用
                    <FullbodyUploader
                        key={`fullbody-${selectedImage.url}`}
                        imageUrl={selectedImage.url}
                        readonly={true}
                        className={mainImageStyle}
                    />
                ) : (
                    // メイン/サブ画像選択時：先頭に選択中URLを置いた配列を渡し、ImageGallery側の既存1枚プレビューを維持
                    <ImageGallery
                        key={`main-${selectedImage.index}-${selectedImage.url}`}
                        mode="main"
                        initialUrls={[selectedImage.url]}
                        readonly={true}
                        itemClassName={mainImageStyle}
                    />
                )}
            </div>

            {/* サムネイル帯：条件を満たすときのみ表示（右下の「⇄ 立ち絵」ボタンは廃止済み） */}
            {showThumbStrip && (
                <div className="w-120 max-w-full flex items-center gap-2.5 px-1">
                    {/* 左固定枠：立ち絵がある場合のみ表示し、縦の区切り線でカルーセルと分離 */}
                    {hasFullbody && (
                        <>
                            <button
                                type="button"
                                onClick={() => setSelectedImage({ kind: 'fullbody', url: normalizedFullbodyUrl })}
                                aria-pressed={selectedImage.kind === 'fullbody'}
                                title="立ち絵を表示"
                                className={`${THUMB_BOX_CLASS} bg-slate-50 ${getThumbStateClass(
                                    selectedImage.kind === 'fullbody'
                                )}`}
                            >
                                {/* メイン・サブと同じ大きさ＆トリミング基準で揃える */}
                                <img
                                    src={normalizedFullbodyUrl}
                                    alt="立ち絵サムネイル"
                                    className="w-full h-full object-cover"
                                />
                            </button>

                            {/* 立ち絵固定枠と横スクロール帯の区切り線 */}
                            <div
                                aria-hidden="true"
                                className="h-10 w-px shrink-0 bg-slate-200"
                            />
                        </>
                    )}

                    {/* 右可変エリア：◀ [メイン][サブ1][サブ2]... ▶ */}
                    <div className="relative flex items-center gap-1 min-w-0 flex-1">
                        {/* 左スクロール矢印：あふれている間は常時描画し、左端ではグレーアウト */}
                        {showCarouselArrows && (
                            <button
                                type="button"
                                onClick={() => handleScrollCarousel('left')}
                                disabled={!canScrollLeft}
                                aria-label="画像を左へスクロール"
                                className={`shrink-0 w-6 h-14 flex items-center justify-center rounded text-xs transition-colors ${
                                    canScrollLeft
                                        ? 'text-slate-600 hover:bg-slate-100 cursor-pointer'
                                        : 'text-slate-300 cursor-default'
                                }`}
                            >
                                ◀
                            </button>
                        )}

                        {/* 横スクロールするサムネイル群（DB登録枚数ぶんそのまま並ぶ・スクロールバー非表示） */}
                        <div
                            ref={carouselRef}
                            onScroll={updateScrollButtons}
                            className={`flex items-center gap-2 overflow-x-auto scroll-smooth py-0.5 flex-1 min-w-0 ${HIDE_SCROLLBAR_CLASS}`}
                        >
                            {safeImageUrls.map((url, index) => {
                                const isMainItem = index === 0;
                                const isSelected =
                                    selectedImage.kind === 'main' && selectedImage.index === index;

                                return (
                                    <button
                                        key={`${index}-${url}`}
                                        type="button"
                                        onClick={() =>
                                            setSelectedImage({ kind: 'main', url, index })
                                        }
                                        aria-pressed={isSelected}
                                        title={isMainItem ? 'メイン画像を表示' : `画像 ${index}`}
                                        className={`${THUMB_BOX_CLASS} bg-white ${getThumbStateClass(isSelected)}`}
                                    >
                                        <img
                                            src={url}
                                            alt={isMainItem ? 'メイン画像サムネイル' : `サブ画像 ${index} サムネイル`}
                                            className="w-full h-full object-cover"
                                        />
                                    </button>
                                );
                            })}
                        </div>

                        {/* 右スクロール矢印：あふれている間は常時描画し、右端ではグレーアウト */}
                        {showCarouselArrows && (
                            <button
                                type="button"
                                onClick={() => handleScrollCarousel('right')}
                                disabled={!canScrollRight}
                                aria-label="画像を右へスクロール"
                                className={`shrink-0 w-6 h-14 flex items-center justify-center rounded text-xs transition-colors ${
                                    canScrollRight
                                        ? 'text-slate-600 hover:bg-slate-100 cursor-pointer'
                                        : 'text-slate-300 cursor-default'
                                }`}
                            >
                                ▶
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
