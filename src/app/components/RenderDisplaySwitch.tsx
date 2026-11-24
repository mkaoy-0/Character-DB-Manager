// src/app/components/RemderDisplaySwitch.tsx

import React from "react";

type DisplaySwitchProps = {
    name: string;
    checked: boolean;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    activeBgColor?: string;   // 選択中つまみの背景色（currentBgThemeColor(...)）
    activeTextColor?: string; // 選択中ラベルの文字色（getContrastTextColor(...)）
    onLabel?: string;         // 左側（checked === true）
    offLabel?: string;        // 右側（checked === false）
    ariaLabel?: string;
    className?: string;
};

export function renderDisplaySwitch({
    name,
    checked,
    onChange,
    activeBgColor = "#afb6cb",
    activeTextColor = "#000000",
    onLabel = "公開",
    offLabel = "非公開",
    ariaLabel,
    className = "",
}: DisplaySwitchProps) {
    return (
        <label
            className={`inline-flex cursor-pointer select-none items-center ${className}`.trim()}
        >
            <input
                type="checkbox"
                role="switch"
                name={name}
                checked={checked}
                onChange={onChange}
                aria-label={ariaLabel ?? `${onLabel}・${offLabel}を切り替える`}
                className="peer sr-only"
            />

            <span
                style={{
                    // before擬似要素から参照できるようCSS変数として渡す
                    ["--switch-active-bg" as string]: activeBgColor,
                }}
                className={[
                    "relative grid w-30 grid-cols-2 items-center rounded-full bg-neutral-100 border-1 border-neutral-200 p-0.5 text-xs transition-colors",
                    // スライダーベース（左＝「公開」側）
                    "before:content-[''] before:absolute before:top-0.5 before:left-0.5 before:h-[calc(100%-4px)] before:w-[calc(50%-2px)] before:rounded-full before:bg-[var(--switch-active-bg)] before:transition-transform before:duration-200",
                    // checked === false のとき右（「非公開」側）へスライド
                    !checked ? "before:translate-x-full" : "before:translate-x-0",
                    // キーボードフォーカスリング
                    "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-emerald-700",
                ].join(" ")}
            >
                {/* 左：公開（checked === true で選択中カラー） */}
                <span
                    style={{
                        color: checked ? activeTextColor : undefined,
                    }}
                    className={`relative z-10 py-1 text-center transition-colors duration-200 ${
                        checked ? "" : "text-neutral-900"
                    }`}
                >
                    {onLabel}
                </span>

                {/* 右：非公開（checked === false で選択中カラー） */}
                <span
                    style={{
                        color: !checked ? activeTextColor : undefined,
                    }}
                    className={`relative z-10 py-1 text-center transition-colors duration-200 ${
                        !checked ? "" : "text-neutral-900"
                    }`}
                >
                    {offLabel}
                </span>
            </span>
        </label>
    );
}