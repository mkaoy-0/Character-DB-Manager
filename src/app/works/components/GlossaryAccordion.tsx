// src/app/works/components/GlossaryAccordion.tsx

'use client';

import NestedAccordion, {
    NestedAccordionItem,
} from "@/app/components/NestedAccordion";
import { profileLabelStyle, profilePStyle } from "@/app/components/StyleDesign";
import { GlossaryItem } from "@/app/types/dataTypes";

type GlossaryAccordionProps = {
    glossaryList: GlossaryItem[];
};

export default function GlossaryAccordion({ glossaryList }: GlossaryAccordionProps) {
    const items: NestedAccordionItem[] = glossaryList.map((item, parentIndex) => ({
        id: `glossary-${parentIndex}`,
        title: item.term,
        description: item.description,
        children: (item.children ?? []).map((child, childIndex) => ({
            id: `glossary-${parentIndex}-child-${childIndex}`,
            title: child.term,
            description: child.description,
        })),
    }));

    return (
        <NestedAccordion
            items={items}
            emptyTitleFallback="-"
            classNames={{
                title: `${profileLabelStyle} flex-1 min-w-0`,
                description: `${profilePStyle} whitespace-pre-wrap leading-relaxed`,
                childTitle: `${profileLabelStyle} flex-1 min-w-0`,
                childDescription: `${profilePStyle} whitespace-pre-wrap leading-relaxed`,
            }}
        />
    );
}

export function hasValidGlossaryList(glossaryList: GlossaryItem[]): boolean {
    return glossaryList.some((item) => {
        const hasParent =
            item.term.trim() !== "" || item.description.trim() !== "";
        const hasChild = (item.children ?? []).some(
            (child) =>
                child.term.trim() !== "" || child.description.trim() !== ""
        );
        return hasParent || hasChild;
    });
}