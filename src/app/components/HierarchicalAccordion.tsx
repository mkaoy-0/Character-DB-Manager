// src/app/works/components/HierarchicalAccordion.tsx

'use client';

import NestedAccordion, {
    NestedAccordionItem,
} from "@/app/components/NestedAccordion";
import { profileLabelStyle, profilePStyle } from "@/app/components/StyleDesign";
import { HierarchicalEntry } from "@/app/types/dataTypes";

type HierarchicalAccordionProps = {
    hierarchicalList: HierarchicalEntry[];
};

export default function HierarchicalAccordion({ hierarchicalList }: HierarchicalAccordionProps) {
    const items: NestedAccordionItem[] = hierarchicalList.map((item, parentIndex) => ({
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
                title: `${profileLabelStyle} flex-1 min-w-0 !text-md !font-bold !text-slate-700 tracking-tight`,
                description: `${profilePStyle} text-xs whitespace-pre-wrap leading-relaxed`,
                childTitle: `${profileLabelStyle} flex-1 min-w-0 !text-md !font-bold !text-slate-700`,
                childDescription: `${profilePStyle} text-xs whitespace-pre-wrap leading-relaxed`,
            }}
        />
    );
}

export function hasValidHierarchicalList(hierarchicalList: HierarchicalEntry[]): boolean {
    return hierarchicalList.some((item) => {
        const hasParent =
            item.term.trim() !== "" || item.description.trim() !== "";
        const hasChild = (item.children ?? []).some(
            (child) =>
                child.term.trim() !== "" || child.description.trim() !== ""
        );
        return hasParent || hasChild;
    });
}
