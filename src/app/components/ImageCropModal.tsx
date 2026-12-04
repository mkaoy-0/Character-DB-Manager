// src/app/components/ImageCropModal.tsx

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Cropper from 'react-easy-crop';
import type { Area, Point } from 'react-easy-crop';

interface ImageCropModalProps {
    isOpen: boolean;
    imageSrc: string | null;
    isSubmitting?: boolean;
    onConfirm: (croppedAreaPixels: Area) => void | Promise<void>;
    onCancel: () => void;
}

export default function ImageCropModal({
    isOpen,
    imageSrc,
    isSubmitting = false,
    onConfirm,
    onCancel,
}: ImageCropModalProps) {
    const [mounted, setMounted] = useState(false);
    const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
    const [zoom, setZoom] = useState<number>(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    // モーダルを開くたびにズーム・位置をリセット
    useEffect(() => {
        if (isOpen) {
            setCrop({ x: 0, y: 0 });
            setZoom(1);
            setCroppedAreaPixels(null);
        }
    }, [isOpen, imageSrc]);

    // 背景スクロール制御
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

    const handleCropComplete = useCallback((_croppedArea: Area, areaPixels: Area) => {
        setCroppedAreaPixels(areaPixels);
    }, []);

    if (!isOpen || !imageSrc || !mounted) return null;

    return createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
                    <h3 className="text-base font-bold text-slate-800">画像をトリミング</h3>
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

                {/* トリミング領域（自由比率） */}
                <div className="relative w-full h-[360px] sm:h-[420px] bg-slate-900">
                    <Cropper
                        image={imageSrc}
                        crop={crop}
                        zoom={zoom}
                        minZoom={1}
                        maxZoom={5}
                        zoomSpeed={0.5}
                        restrictPosition={false}
                        showGrid={true}
                        onCropChange={setCrop}
                        onZoomChange={setZoom}
                        onCropComplete={handleCropComplete}
                    />
                </div>

                {/* ズーム操作＆アクションボタン */}
                <div className="p-5 bg-white flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                        <span className="text-xs font-medium text-slate-600 shrink-0">拡大・縮小</span>
                        <input
                            type="range"
                            min={1}
                            max={5}
                            step={0.05}
                            value={zoom}
                            disabled={isSubmitting}
                            onChange={(e) => setZoom(Number(e.target.value))}
                            className="w-full accent-indigo-600 cursor-pointer"
                        />
                        <span className="text-xs text-slate-500 w-11 text-right">
                            {Math.round(zoom * 100)}%
                        </span>
                    </div>

                    <div className="flex justify-end gap-3 pt-1">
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
                            disabled={isSubmitting || !croppedAreaPixels}
                            onClick={() => {
                                if (croppedAreaPixels) {
                                    onConfirm(croppedAreaPixels);
                                }
                            }}
                            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors shadow-sm cursor-pointer disabled:opacity-50"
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