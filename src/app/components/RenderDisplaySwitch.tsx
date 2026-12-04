// src/app/components/RenderDisplaySwitch.tsx

import React from "react";

export type DisplaySwitchMode = "segmented" | "switch";

type DisplaySwitchProps = {
    name: string;
    checked: boolean;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    mode?: DisplaySwitchMode;
    activeBgColor?: string;   // ON / 選択中の背景色（currentBgThemeColor(...)）
    activeTextColor?: string; // ON / 選択中の文字色（getContrastTextColor(...)）
    onLabel?: string;         // checked === true 時のラベル
    offLabel?: string;        // checked === false 時のラベル
    ariaLabel?: string;
    className?: string;
};

export function renderDisplaySwitch({
    name,
    checked,
    onChange,
    mode = "segmented",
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

            {mode === "switch" ? (
                /* 四角い枠＆つまみ＋ラベル切り替え型 */
                <span
                    style={{
                        backgroundColor: checked ? activeBgColor : "#bbbbbb",
                    }}
                    className={[
                        "relative inline-flex h-8 w-24 items-center rounded-md p-1 transition-colors duration-200",
                        "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-emerald-700",
                    ].join(" ")}
                >
                    {/* ラベル表示：ON時は左、OFF時は右 */}
                    <span
                        style={{
                            color: checked ? activeTextColor : "#ffffff",
                        }}
                        className={[
                            "w-full text-xs font-medium leading-none text-center transition-colors duration-200",
                            checked ? "pl-0 pr-7" : "pr-0 pl-7",
                        ].join(" ")}
                    >
                        {checked ? onLabel : offLabel}
                    </span>

                    {/* つまみ：横幅が変わっても右端にぴったり移動 */}
                    <span
                        className={[
                            "pointer-events-none absolute top-1 h-6 w-6 rounded-sm bg-white shadow-sm transition-[left] duration-200",
                            checked ? "left-[calc(100%-1.75rem)]" : "left-1",
                        ].join(" ")}
                    />
                </span>
            ) : (
                /* 2分割テキストスライド型（既存の segmented） */
                <span
                    style={{
                        ["--switch-active-bg" as string]: activeBgColor,
                    }}
                    className={[
                        "relative grid w-30 grid-cols-2 items-center rounded-full bg-neutral-100 border-1 border-neutral-200 p-0.5 text-xs transition-colors",
                        "before:content-[''] before:absolute before:top-0.5 before:left-0.5 before:h-[calc(100%-4px)] before:w-[calc(50%-2px)] before:rounded-full before:bg-[var(--switch-active-bg)] before:transition-transform before:duration-200",
                        !checked ? "before:translate-x-full" : "before:translate-x-0",
                        "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-emerald-700",
                    ].join(" ")}
                >
                    <span
                        style={{
                            color: checked ? activeTextColor : undefined,
                        }}
                        className={`relative z-10 py-1 text-center transition-colors duration-200 ${checked ? "" : "text-neutral-900"
                            }`}
                    >
                        {onLabel}
                    </span>

                    <span
                        style={{
                            color: !checked ? activeTextColor : undefined,
                        }}
                        className={`relative z-10 py-1 text-center transition-colors duration-200 ${!checked ? "" : "text-neutral-900"
                            }`}
                    >
                        {offLabel}
                    </span>
                </span>
            )}
        </label>
    );
}