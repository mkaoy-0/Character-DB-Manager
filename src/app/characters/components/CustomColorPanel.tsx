// src/app/characters/components/CustomColorPanel.tsx

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { COLOR_MAP } from '@/app/types/colorMap';
import { getContrastTextColor } from './ColorPicker';

interface CustomColorPanelProps {
    color: string;
    onChange: (hex: string) => void;
    onClose: () => void;
}

interface HsvColor {
    h: number; // 0 - 360
    s: number; // 0 - 100
    v: number; // 0 - 100
}

// HEXコード（#rrggbb）を HSV（色相・彩度・明度）に変換する関数
export function hexToHsv(hex: string): HsvColor {
    const cleanHex = hex.replace('#', '');
    if (cleanHex.length !== 6) {
        return { h: 0, s: 100, v: 100 };
    }

    const r = parseInt(cleanHex.substring(0, 2), 16) / 255;
    const g = parseInt(cleanHex.substring(2, 4), 16) / 255;
    const b = parseInt(cleanHex.substring(4, 6), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;

    let h = 0;
    if (delta !== 0) {
        if (max === r) h = ((g - b) / delta) % 6;
        else if (max === g) h = (b - r) / delta + 2;
        else h = (r - g) / delta + 4;
        h = Math.round(h * 60);
        if (h < 0) h += 360;
    }

    const s = max === 0 ? 0 : Math.round((delta / max) * 100);
    const v = Math.round(max * 100);

    return { h, s, v };
}

// HSV（色相・彩度・明度）を HEXコード（#rrggbb）に変換する関数
export function hsvToHex({ h, s, v }: HsvColor): string {
    const hue = ((h % 360) + 360) % 360;
    const sat = Math.max(0, Math.min(100, s)) / 100;
    const val = Math.max(0, Math.min(100, v)) / 100;

    const c = val * sat;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = val - c;

    let rPrime = 0;
    let gPrime = 0;
    let bPrime = 0;

    if (hue >= 0 && hue < 60) {
        rPrime = c;
        gPrime = x;
        bPrime = 0;
    } else if (hue >= 60 && hue < 120) {
        rPrime = x;
        gPrime = c;
        bPrime = 0;
    } else if (hue >= 120 && hue < 180) {
        rPrime = 0;
        gPrime = c;
        bPrime = x;
    } else if (hue >= 180 && hue < 240) {
        rPrime = 0;
        gPrime = x;
        bPrime = c;
    } else if (hue >= 240 && hue < 300) {
        rPrime = x;
        gPrime = 0;
        bPrime = c;
    } else {
        rPrime = c;
        gPrime = 0;
        bPrime = x;
    }

    const toHex = (n: number) =>
        Math.round((n + m) * 255)
            .toString(16)
            .padStart(2, '0');

    return `#${toHex(rPrime)}${toHex(gPrime)}${toHex(bPrime)}`;
}

// 現在の色相（H）に対応する純色（S=100%, V=100%）のHEXを返す関数
function getPureHueHex(h: number): string {
    return hsvToHex({ h, s: 100, v: 100 });
}

// 円形カラーホイールの寸法定数（px）
const WHEEL_SIZE = 224;      // 外径（px）
const RING_THICKNESS = 22;   // 外周の色相リング幅（px）
const INNER_RADIUS = WHEEL_SIZE / 2 - RING_THICKNESS; // リング内側半径（90px）
// 内接最大正方形の一辺（INNER_RADIUS * sqrt(2)）を少し縮小して余白を持たせる倍率
const SQUARE_SCALE = 0.84;
const SQUARE_SIZE = Math.floor(INNER_RADIUS * Math.SQRT2 * SQUARE_SCALE); // 約106px

export default function CustomColorPanel({
    color,
    onChange,
    onClose,
}: CustomColorPanelProps) {
    const panelRef = useRef<HTMLDivElement>(null);
    const wheelRef = useRef<HTMLDivElement>(null);
    const svSquareRef = useRef<HTMLDivElement>(null);

    const [hsv, setHsv] = useState<HsvColor>(() => hexToHsv(color));
    const [hexInput, setHexInput] = useState<string>(color);
    const isDraggingSv = useRef(false);
    const isDraggingHue = useRef(false);

    // 最新の hsv を参照するための ref（アップデータ関数外で安全に次の値を計算するため）
    const hsvRef = useRef<HsvColor>(hsv);
    useEffect(() => {
        hsvRef.current = hsv;
    }, [hsv]);

    // 外部から color が変わった場合、ドラッグ中でなければ HSV と入力欄を同期
    useEffect(() => {
        if (!isDraggingSv.current && !isDraggingHue.current) {
            const nextHsv = hexToHsv(color);
            const currentGenerated = hsvToHex(hsvRef.current);
            // 自分自身が生成したHEXと異なる外部変更（初期値やプリセット変更など）の場合のみ色相を反映
            if (color.toLowerCase() !== currentGenerated.toLowerCase()) {
                hsvRef.current = nextHsv;
                setHsv(nextHsv);
            }
            setHexInput(color);
        }
    }, [color]);

    // パネル外クリックと Esc キーで閉じる処理
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
                onClose();
            }
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose]);

    // HSVを更新し、アップデータ関数外で hexInput と親 onChange を通知する共通ヘルパー
    const applyNextHsv = useCallback(
        (updater: (prev: HsvColor) => HsvColor) => {
            const updated = updater(hsvRef.current);
            hsvRef.current = updated;
            setHsv(updated);

            const nextHex = hsvToHex(updated);
            setHexInput(nextHex);
            onChange(nextHex);
        },
        [onChange]
    );

    // 内接SV正方形の座標から彩度（S）と明度（V）を更新
    const updateSvFromClientPos = useCallback(
        (clientX: number, clientY: number) => {
            const box = svSquareRef.current;
            if (!box) return;

            const rect = box.getBoundingClientRect();
            const relX = Math.max(0, Math.min(rect.width, clientX - rect.left));
            const relY = Math.max(0, Math.min(rect.height, clientY - rect.top));

            const nextS = Math.round((relX / rect.width) * 100);
            const nextV = Math.round((1 - relY / rect.height) * 100);

            applyNextHsv((prev) => ({ ...prev, s: nextS, v: nextV }));
        },
        [applyNextHsv]
    );

    // 円形色相リングの中心からの角度（12時方向=0°、時計回り0〜360°）から色相（H）を更新
    const updateHueFromClientPos = useCallback(
        (clientX: number, clientY: number) => {
            const wheel = wheelRef.current;
            if (!wheel) return;

            const rect = wheel.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;

            const dx = clientX - centerX;
            const dy = clientY - centerY;

            // 上方向（0, -1）を 0deg とし、時計回りに 0..360deg を算出
            const rad = Math.atan2(dx, -dy);
            const deg = ((rad * 180) / Math.PI + 360) % 360;
            const nextH = Math.round(deg) % 360;

            applyNextHsv((prev) => ({ ...prev, h: nextH }));
        },
        [applyNextHsv]
    );

    // 内接SV正方形のポインターイベント
    const handleSvPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        e.stopPropagation(); // 親の円形リング側へのイベント伝播を防止
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        isDraggingSv.current = true;
        updateSvFromClientPos(e.clientX, e.clientY);
    };

    const handleSvPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isDraggingSv.current) return;
        updateSvFromClientPos(e.clientX, e.clientY);
    };

    const handleSvPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isDraggingSv.current) return;
        isDraggingSv.current = false;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
        }
    };

    // 円形色相リングのポインターイベント
    const handleHuePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        isDraggingHue.current = true;
        updateHueFromClientPos(e.clientX, e.clientY);
    };

    const handleHuePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isDraggingHue.current) return;
        updateHueFromClientPos(e.clientX, e.clientY);
    };

    const handleHuePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isDraggingHue.current) return;
        isDraggingHue.current = false;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
        }
    };

    // HEX文字列の手動入力処理
    const handleHexInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value;
        setHexInput(raw);

        const normalized = raw.startsWith('#') ? raw : `#${raw}`;
        if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
            const lower = normalized.toLowerCase();
            const nextHsv = hexToHsv(lower);
            hsvRef.current = nextHsv;
            setHsv(nextHsv);
            onChange(lower);
        }
    };

    // プリセット色クリック時の処理
    const handlePresetClick = (presetHex: string) => {
        const lower = presetHex.toLowerCase();
        const nextHsv = hexToHsv(lower);
        hsvRef.current = nextHsv;
        setHsv(nextHsv);
        setHexInput(lower);
        onChange(lower);
    };

    const pureHueHex = getPureHueHex(hsv.h);
    const currentHex = hsvToHex(hsv);

    // 内接SV正方形内の丸いサム位置（%）
    const svThumbLeft = `${hsv.s}%`;
    const svThumbTop = `${100 - hsv.v}%`;

    // 外周色相リング上の丸いサム座標（中心を (0,0) とした相対座標 px）
    const ringMidRadius = WHEEL_SIZE / 2 - RING_THICKNESS / 2;
    const hueRad = (hsv.h * Math.PI) / 180;
    const hueThumbX = Math.sin(hueRad) * ringMidRadius;
    const hueThumbY = -Math.cos(hueRad) * ringMidRadius;

    return (
        <div
            ref={panelRef}
            className="absolute left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0 top-full mt-2 z-50 w-[min(18rem,calc(100vw-2rem))] rounded-2xl bg-white p-3.5 shadow-xl border border-gray-200 select-none"
        >
            {/* 1. 外周：円形カラーリング（色相 H）＋ 中央：彩度・明度（SV）正方形 */}
            <div className="flex items-center justify-center py-1">
                <div
                    ref={wheelRef}
                    onPointerDown={handleHuePointerDown}
                    onPointerMove={handleHuePointerMove}
                    onPointerUp={handleHuePointerUp}
                    onPointerCancel={handleHuePointerUp}
                    className="relative rounded-full cursor-pointer touch-none flex items-center justify-center shadow-inner"
                    style={{
                        width: `${WHEEL_SIZE}px`,
                        height: `${WHEEL_SIZE}px`,
                        background:
                            'conic-gradient(from 0deg, #ff0000 0deg, #ffff00 60deg, #00ff00 120deg, #00ffff 180deg, #0000ff 240deg, #ff00ff 300deg, #ff0000 360deg)',
                    }}
                >
                    {/* リング内側をくり抜く円形マスク（白背景） */}
                    <div
                        className="pointer-events-none rounded-full bg-white flex items-center justify-center shadow-sm"
                        style={{
                            width: `${INNER_RADIUS * 2}px`,
                            height: `${INNER_RADIUS * 2}px`,
                        }}
                    />

                    {/* 外周色相リング上の丸いツマミ */}
                    <div
                        className="pointer-events-none absolute left-1/2 top-1/2 w-4 h-4 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.45)]"
                        style={{
                            transform: `translate(calc(-50% + ${hueThumbX}px), calc(-50% + ${hueThumbY}px))`,
                            backgroundColor: pureHueHex,
                        }}
                    />

                    {/* 内側円に収まる 彩度（横：S）× 明度（縦：V）の正方形 */}
                    <div
                        ref={svSquareRef}
                        onPointerDown={handleSvPointerDown}
                        onPointerMove={handleSvPointerMove}
                        onPointerUp={handleSvPointerUp}
                        onPointerCancel={handleSvPointerUp}
                        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-md cursor-crosshair touch-none overflow-hidden border border-gray-300/90 shadow-sm"
                        style={{
                            width: `${SQUARE_SIZE}px`,
                            height: `${SQUARE_SIZE}px`,
                            backgroundColor: pureHueHex,
                        }}
                    >
                        {/* 左から右へ：白 → 透明（彩度グラデーション） */}
                        <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                                background: 'linear-gradient(to right, #ffffff, rgba(255, 255, 255, 0))',
                            }}
                        />
                        {/* 上から下へ：透明 → 黒（明度グラデーション） */}
                        <div
                            className="absolute inset-0 pointer-events-none"
                            style={{
                                background: 'linear-gradient(to bottom, rgba(0, 0, 0, 0), #000000)',
                            }}
                        />

                        {/* 正方形内の丸い選択インジケーター */}
                        <div
                            className="pointer-events-none absolute w-3.5 h-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.5)]"
                            style={{
                                left: svThumbLeft,
                                top: svThumbTop,
                                backgroundColor: currentHex,
                            }}
                        />
                    </div>
                </div>
            </div>

            {/* 2. プレビュー＆HEX直接入力 */}
            <div className="mt-3 flex items-center gap-2">
                <div
                    className="w-9 h-9 rounded-lg border border-gray-200 shrink-0 flex items-center justify-center text-[10px] font-bold"
                    style={{
                        backgroundColor: currentHex,
                        color: getContrastTextColor(currentHex),
                    }}
                >
                    色
                </div>
                <input
                    type="text"
                    value={hexInput}
                    onChange={handleHexInputChange}
                    maxLength={7}
                    aria-label="HEXカラーコード"
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-gray-300 text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
                <button
                    type="button"
                    onClick={onClose}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors cursor-pointer"
                >
                    完了
                </button>
            </div>

            {/* 3. COLOR_MAP ベースのクイックスウォッチ */}
            <div className="mt-3 pt-2.5 border-t border-gray-100">
                <div className="flex flex-wrap gap-1.5">
                    {Object.entries(COLOR_MAP).map(([cat, presetHex]) => (
                        <button
                            key={cat}
                            type="button"
                            title={cat}
                            onClick={() => handlePresetClick(presetHex)}
                            className="w-5 h-5 rounded-full border border-black/15 cursor-pointer hover:scale-110 transition-transform"
                            style={{ backgroundColor: presetHex }}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}