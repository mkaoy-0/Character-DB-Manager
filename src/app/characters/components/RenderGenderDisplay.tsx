// src/app/characters/components/RenderGenderDisplay.tsx

import { textStyle } from "@/app/components/StyleDesign"

export const RenderGenderDisplay = (gender: string | undefined) => {
    const formatted = textStyle(gender);

    if (gender && gender.startsWith('不明（') && gender.endsWith('）')) {
        const prefix = '不明';
        const suffix = '';
        const detail = gender.slice(prefix.length);

        return (
            <>
                {prefix}
                <span className="text-xs">{detail}</span>
                {suffix}
            </>
        );
    }

    return formatted;
};