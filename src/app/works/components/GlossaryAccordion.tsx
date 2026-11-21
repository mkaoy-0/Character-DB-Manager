// src/app/works/components/GlossaryAccordion.tsx

'use client';

import { useState } from "react";
import * as styleDesign from "@/app/characters/components/styleDesign";

export type GlossaryItem = {
    term: string;
    description: string;
};

type GlossaryAccordionProps = {
    glossaryList: GlossaryItem[];
};

export default function GlossaryAccordion({ glossaryList }: GlossaryAccordionProps) {
    const [openIndices, setOpenIndices] = useState<number[]>([]);

    const validItems = glossaryList.filter(
        (item) => item.term.trim() !== "" || item.description.trim() !== ""
    );

    if (validItems.length === 0) {
        return null;
    }

    const handleToggle = (index: number, canOpen: boolean) => {
        if (!canOpen) return;

        setOpenIndices((prev) =>
            prev.includes(index)
                ? prev.filter((i) => i !== index)
                : [...prev, index]
        );
    };

    return (
        <div className="mt-5 flex flex-col max-w-4xl">
            {validItems.map((item, index) => {
                const hasDescription = item.description.trim() !== "";
                const isOpen = hasDescription && openIndices.includes(index);
                const displayTerm = item.term.trim() !== "" ? item.term : "-";

                return (
                    <div
                        key={index}
                        className="border-b border-slate-300 transition-all"
                    >
                        {hasDescription ? (
                            <button
                                type="button"
                                onClick={() => handleToggle(index, hasDescription)}
                                aria-expanded={isOpen}
                                className="w-full py-5 px-2 flex items-center gap-3 text-left bg-transparent cursor-pointer"
                            >
                                <span className="text-sm font-bold text-slate-500 w-4 shrink-0 text-center">
                                    {isOpen ? "−" : "+"}
                                </span>
                                <span className={`${styleDesign.profileLabelStyle} flex-1 min-w-0`}>
                                    {displayTerm}
                                </span>
                            </button>
                        ) : (
                            <div className="w-full py-4 px-2 flex items-center gap-3 text-left bg-transparent">
                                <span className="w-4 shrink-0" aria-hidden="true" />
                                <span className={`${styleDesign.profileLabelStyle} flex-1 min-w-0`}>
                                    {displayTerm}
                                </span>
                            </div>
                        )}

                        {isOpen && (
                            <div className="pt-2 pb-6 px-3">
                                <p className={`${styleDesign.profilePStyle} whitespace-pre-wrap leading-relaxed`}>
                                    {item.description}
                                </p>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}