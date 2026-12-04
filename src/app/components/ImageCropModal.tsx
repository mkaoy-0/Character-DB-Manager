// src/app/components/ImageCropModal.tsx

'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import type { CropPixelRect } from '@/app/hooks/useImageUpload';

// 色
const DEFAULT_ACCENT_COLOR = '#4f46e5';
const DEFAULT_TEXT_COLOR = '#ffffff';
export interface CropStyleConfig {
    accentColor?: string;
    textColor?: string;
}

interface ImageCropModalProps {
    isOpen: boolean;
    imageSrc: string | null;
    isSubmitting?: boolean;
    cropStyle?: CropStyleConfig;
    onConfirm: (cropRect: CropPixelRect) => void | Promise<void>;
    onCancel: () => void;
}

type DragMode =
    | 'move'
    | 'nw'
    | 'ne'
    | 'sw'
    | 'se'
    | 'n'
    | 's'
    | 'w'
    | 'e';

interface DisplayRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface BoxRect {
    left: number;
    top: number;
    width: number;
    height: number;
}

const MIN_BOX_SIZE = 24;

// デザイン変更時にここだけ直せば全体に反映されるテーマ定義
const CROP_THEME = {
    mask: 'bg-black/60 pointer-events-none',
    cropBox: 'border-2 border-white shadow-[0_0_0_1px_rgba(15,23,42,0.6)] cursor-move touch-none',
    guideLine: 'border-white/30',
    cornerHandle: 'w-5 h-5 bg-white border-2 rounded-sm',
    edgeHandle: 'bg-white/90 border rounded-full',
} as const;

// ハンドルごとの「位置・サイズ・カーソル」だけ定義
const RESIZE_HANDLES: {
    mode: Exclude<DragMode, 'move'>;
    kind: 'corner' | 'edge';
    positionClass: string;
}[] = [
        // 4角
        { mode: 'nw', kind: 'corner', positionClass: '-top-2.5 -left-2.5 cursor-nwse-resize' },
        { mode: 'ne', kind: 'corner', positionClass: '-top-2.5 -right-2.5 cursor-nesw-resize' },
        { mode: 'sw', kind: 'corner', positionClass: '-bottom-2.5 -left-2.5 cursor-nesw-resize' },
        { mode: 'se', kind: 'corner', positionClass: '-bottom-2.5 -right-2.5 cursor-nwse-resize' },
        // 4辺
        { mode: 'n', kind: 'edge', positionClass: '-top-2 left-1/2 -translate-x-1/2 w-8 h-4 cursor-ns-resize' },
        { mode: 's', kind: 'edge', positionClass: '-bottom-2 left-1/2 -translate-x-1/2 w-8 h-4 cursor-ns-resize' },
        { mode: 'w', kind: 'edge', positionClass: 'top-1/2 -left-2 -translate-y-1/2 w-4 h-8 cursor-ew-resize' },
        { mode: 'e', kind: 'edge', positionClass: 'top-1/2 -right-2 -translate-y-1/2 w-4 h-8 cursor-ew-resize' },
    ];

export default function ImageCropModal({
    isOpen,
    imageSrc,
    isSubmitting = false,
    cropStyle,
    onConfirm,
    onCancel,
}: ImageCropModalProps) {
    // 色
    const accentColor = cropStyle?.accentColor ?? DEFAULT_ACCENT_COLOR;
    const textColor = cropStyle?.textColor ?? DEFAULT_TEXT_COLOR;

    const [mounted, setMounted] = useState(false);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const imgRef = useRef<HTMLImageElement | null>(null);

    const [imgDisplay, setImgDisplay] = useState<DisplayRect | null>(null);
    const [box, setBox] = useState<BoxRect | null>(null);

    const dragStateRef = useRef<{
        mode: DragMode;
        startX: number;
        startY: number;
        startBox: BoxRect;
        imgRect: DisplayRect;
    } | null>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    const syncImageLayout = useCallback((resetBoxToFull = true) => {
        const container = containerRef.current;
        const img = imgRef.current;
        if (!container || !img || !img.naturalWidth || !img.naturalHeight) return;

        const containerRect = container.getBoundingClientRect();
        const padding = 16;
        const availW = Math.max(50, containerRect.width - padding * 2);
        const availH = Math.max(50, containerRect.height - padding * 2);

        const imgRatio = img.naturalWidth / img.naturalHeight;
        const availRatio = availW / availH;

        let drawW: number;
        let drawH: number;
        if (imgRatio > availRatio) {
            drawW = availW;
            drawH = drawW / imgRatio;
        } else {
            drawH = availH;
            drawW = drawH * imgRatio;
        }

        const drawX = (containerRect.width - drawW) / 2;
        const drawY = (containerRect.height - drawH) / 2;

        const nextImgDisplay: DisplayRect = {
            x: drawX,
            y: drawY,
            width: drawW,
            height: drawH,
        };
        setImgDisplay(nextImgDisplay);

        if (resetBoxToFull) {
            setBox({
                left: drawX,
                top: drawY,
                width: drawW,
                height: drawH,
            });
        }
    }, []);

    useEffect(() => {
        if (!isOpen) {
            setImgDisplay(null);
            setBox(null);
            return;
        }

        const handleResize = () => {
            syncImageLayout(false);
        };
        window.addEventListener('resize', handleResize);
        return () => {
            window.removeEventListener('resize', handleResize);
        };
    }, [isOpen, imageSrc, syncImageLayout]);

    useEffect(() => {
        const handlePointerMove = (e: PointerEvent) => {
            const drag = dragStateRef.current;
            if (!drag) return;

            const dx = e.clientX - drag.startX;
            const dy = e.clientY - drag.startY;
            const { startBox, imgRect, mode } = drag;

            const imgLeft = imgRect.x;
            const imgTop = imgRect.y;
            const imgRight = imgRect.x + imgRect.width;
            const imgBottom = imgRect.y + imgRect.height;

            if (mode === 'move') {
                const maxLeft = Math.max(imgLeft, imgRight - startBox.width);
                const maxTop = Math.max(imgTop, imgBottom - startBox.height);

                const nextLeft = Math.min(maxLeft, Math.max(imgLeft, startBox.left + dx));
                const nextTop = Math.min(maxTop, Math.max(imgTop, startBox.top + dy));

                setBox({
                    left: nextLeft,
                    top: nextTop,
                    width: Math.min(startBox.width, imgRight - nextLeft),
                    height: Math.min(startBox.height, imgBottom - nextTop),
                });
                return;
            }

            let left = startBox.left;
            let top = startBox.top;
            let right = startBox.left + startBox.width;
            let bottom = startBox.top + startBox.height;

            const affectsLeft = mode === 'nw' || mode === 'w' || mode === 'sw';
            const affectsRight = mode === 'ne' || mode === 'e' || mode === 'se';
            const affectsTop = mode === 'nw' || mode === 'n' || mode === 'ne';
            const affectsBottom = mode === 'sw' || mode === 's' || mode === 'se';

            if (affectsLeft) {
                left = startBox.left + dx;
                left = Math.max(imgLeft, Math.min(right - MIN_BOX_SIZE, left));
            }
            if (affectsRight) {
                right = startBox.left + startBox.width + dx;
                right = Math.min(imgRight, Math.max(left + MIN_BOX_SIZE, right));
            }
            if (affectsTop) {
                top = startBox.top + dy;
                top = Math.max(imgTop, Math.min(bottom - MIN_BOX_SIZE, top));
            }
            if (affectsBottom) {
                bottom = startBox.top + startBox.height + dy;
                bottom = Math.min(imgBottom, Math.max(top + MIN_BOX_SIZE, bottom));
            }

            setBox({
                left,
                top,
                width: Math.max(MIN_BOX_SIZE, right - left),
                height: Math.max(MIN_BOX_SIZE, bottom - top),
            });
        };

        const handlePointerUp = () => {
            dragStateRef.current = null;
        };

        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerUp);
        window.addEventListener('pointercancel', handlePointerUp);
        return () => {
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerup', handlePointerUp);
            window.removeEventListener('pointercancel', handlePointerUp);
        };
    }, []);

    const startDrag = (mode: DragMode) => (e: React.PointerEvent) => {
        if (isSubmitting || !box || !imgDisplay) return;
        e.preventDefault();
        e.stopPropagation();

        dragStateRef.current = {
            mode,
            startX: e.clientX,
            startY: e.clientY,
            startBox: { ...box },
            imgRect: { ...imgDisplay },
        };
    };

    const handleConfirmClick = () => {
        const img = imgRef.current;
        if (!img || !box || !imgDisplay || !img.naturalWidth || !img.naturalHeight) return;

        const scaleX = img.naturalWidth / imgDisplay.width;
        const scaleY = img.naturalHeight / imgDisplay.height;

        const x = (box.left - imgDisplay.x) * scaleX;
        const y = (box.top - imgDisplay.y) * scaleY;
        const width = box.width * scaleX;
        const height = box.height * scaleY;

        onConfirm({ x, y, width, height });
    };

    if (!isOpen || !imageSrc || !mounted) return null;

    // 枠外の4方向マスク矩形を計算
    const maskRects: { key: string; style: React.CSSProperties }[] =
        imgDisplay && box
            ? [
                {
                    key: 'top',
                    style: {
                        position: 'absolute',
                        left: imgDisplay.x,
                        top: imgDisplay.y,
                        width: imgDisplay.width,
                        height: Math.max(0, box.top - imgDisplay.y),
                    },
                },
                {
                    key: 'bottom',
                    style: {
                        position: 'absolute',
                        left: imgDisplay.x,
                        top: box.top + box.height,
                        width: imgDisplay.width,
                        height: Math.max(0, imgDisplay.y + imgDisplay.height - (box.top + box.height)),
                    },
                },
                {
                    key: 'left',
                    style: {
                        position: 'absolute',
                        left: imgDisplay.x,
                        top: box.top,
                        width: Math.max(0, box.left - imgDisplay.x),
                        height: box.height,
                    },
                },
                {
                    key: 'right',
                    style: {
                        position: 'absolute',
                        left: box.left + box.width,
                        top: box.top,
                        width: Math.max(0, imgDisplay.x + imgDisplay.width - (box.left + box.width)),
                        height: box.height,
                    },
                },
            ]
            : [];

    return createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4">
            <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
                <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-slate-100">
                    <div>
                        <h3 className="text-base font-bold text-slate-800">画像をトリミング</h3>
                        <p className="text-[11px] text-slate-500">
                            枠の角や辺をドラッグして大きさを調整できます（画像外にはみ出しません）
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={isSubmitting}
                        aria-label="閉じる"
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
                    >
                        ✕
                    </button>
                </div>

                {/* 画像＆切り抜き枠エリア */}
                <div
                    ref={containerRef}
                    className="relative w-full h-[360px] sm:h-[440px] bg-slate-900 select-none overflow-hidden touch-none"
                >
                    <img
                        ref={imgRef}
                        src={imageSrc}
                        alt="トリミング対象"
                        crossOrigin="anonymous"
                        onLoad={() => syncImageLayout(true)}
                        className="hidden"
                    />

                    {imgDisplay && (
                        <>
                            <img
                                src={imageSrc}
                                alt="プレビュー"
                                crossOrigin="anonymous"
                                draggable={false}
                                style={{
                                    position: 'absolute',
                                    left: imgDisplay.x,
                                    top: imgDisplay.y,
                                    width: imgDisplay.width,
                                    height: imgDisplay.height,
                                }}
                                className="pointer-events-none select-none"
                            />

                            {box && (
                                <>
                                    {/* 4方向暗転マスク */}
                                    {maskRects.map(({ key, style }) => (
                                        <div key={key} style={style} className={CROP_THEME.mask} />
                                    ))}

                                    {/* 切り抜き枠（中央ドラッグで移動） */}
                                    <div
                                        onPointerDown={startDrag('move')}
                                        style={{
                                            position: 'absolute',
                                            left: box.left,
                                            top: box.top,
                                            width: box.width,
                                            height: box.height,
                                        }}
                                        className={CROP_THEME.cropBox}
                                    >
                                        {/* 3分割ガイド線（9マス） */}
                                        <div className="w-full h-full grid grid-cols-3 grid-rows-3 pointer-events-none">
                                            {Array.from({ length: 9 }, (_, idx) => {
                                                const row = Math.floor(idx / 3);
                                                const col = idx % 3;
                                                const className = [
                                                    col < 2 ? `border-r ${CROP_THEME.guideLine}` : '',
                                                    row < 2 ? `border-b ${CROP_THEME.guideLine}` : '',
                                                ]
                                                    .filter(Boolean)
                                                    .join(' ');

                                                return <div key={idx} className={className} />;
                                            })}
                                        </div>

                                        {/* 角・辺のリサイズハンドル */}
                                        {RESIZE_HANDLES.map(({ mode, kind, positionClass }) => {
                                            const themeClass =
                                                kind === 'corner'
                                                    ? `${CROP_THEME.cornerHandle}`
                                                    : `${CROP_THEME.edgeHandle}`;
                                            return (
                                                <div
                                                    key={mode}
                                                    onPointerDown={startDrag(mode)}
                                                    style={{ borderColor: accentColor }}
                                                    className={`absolute touch-none ${themeClass} ${positionClass}`}
                                                />
                                            );
                                        })}
                                    </div>
                                </>
                            )}
                        </>
                    )}
                </div>

                {/* フッター操作 */}
                <div className="p-4 sm:p-5 bg-white flex flex-wrap items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={() => syncImageLayout(true)}
                        disabled={isSubmitting || !imgDisplay}
                        className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                    >
                        リセット
                    </button>

                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onCancel}
                            disabled={isSubmitting}
                            className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                        >
                            キャンセル
                        </button>
                        <button
                            type="button"
                            disabled={isSubmitting || !box}
                            onClick={handleConfirmClick}
                            style={{
                                backgroundColor: accentColor,
                                color: textColor,
                            }}
                            className="px-4 py-2 text-sm font-medium rounded-lg transition-opacity shadow-sm cursor-pointer hover:opacity-90 disabled:opacity-50"
                        >
                            {isSubmitting ? 'アップロード中...' : 'トリミング確定'}
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}