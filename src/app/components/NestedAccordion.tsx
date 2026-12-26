// src/app/components/NestedAccordion.tsx

'use client';

import { useState } from "react";

export type NestedAccordionChild = {
    id?: string;
    title: string;
    description: string;
};

export type NestedAccordionItem = {
    id?: string;
    title: string;
    description: string;
    children?: NestedAccordionChild[];
};

export type NestedAccordionClassNames = {
    container?: string;
    item?: string;
    trigger?: string;
    icon?: string;
    title?: string;
    staticRow?: string;
    panel?: string;
    description?: string;
    childrenContainer?: string;
    childItem?: string;
    childTrigger?: string;
    childIcon?: string;
    childTitle?: string;
    childStaticRow?: string;
    childPanel?: string;
    childDescription?: string;
};

type NestedAccordionProps = {
    items: NestedAccordionItem[];
    emptyTitleFallback?: string;
    classNames?: NestedAccordionClassNames;
};

function hasValidChild(child: NestedAccordionChild): boolean {
    return child.title.trim() !== "" || child.description.trim() !== "";
}

function hasValidParent(item: NestedAccordionItem): boolean {
    const hasTitleOrDesc =
        item.title.trim() !== "" || item.description.trim() !== "";
    const hasAnyValidChild = (item.children ?? []).some(hasValidChild);
    return hasTitleOrDesc || hasAnyValidChild;
}

export default function NestedAccordion({
    items,
    emptyTitleFallback = "-",
    classNames = {},
}: NestedAccordionProps) {
    const [openParentKeys, setOpenParentKeys] = useState<string[]>([]);
    const [openChildKeysByParent, setOpenChildKeysByParent] = useState<
        Record<string, string[]>
    >({});

    const validItems = items.filter(hasValidParent);

    if (validItems.length === 0) {
        return null;
    }

    const handleToggleParent = (parentKey: string, canOpen: boolean) => {
        if (!canOpen) return;

        setOpenParentKeys((prev) => {
            const isCurrentlyOpen = prev.includes(parentKey);

            if (isCurrentlyOpen) {
                // 親を閉じるときは、この親に紐づく子の開閉状態も自動でリセット
                setOpenChildKeysByParent((prevChildren) => {
                    const nextChildren = { ...prevChildren };
                    delete nextChildren[parentKey];
                    return nextChildren;
                });
                return prev.filter((key) => key !== parentKey);
            }

            return [...prev, parentKey];
        });
    };

    const handleToggleChild = (
        parentKey: string,
        childKey: string,
        canOpen: boolean
    ) => {
        if (!canOpen) return;

        setOpenChildKeysByParent((prev) => {
            const currentOpenChildren = prev[parentKey] ?? [];
            const nextOpenChildren = currentOpenChildren.includes(childKey)
                ? currentOpenChildren.filter((key) => key !== childKey)
                : [...currentOpenChildren, childKey];

            return {
                ...prev,
                [parentKey]: nextOpenChildren,
            };
        });
    };

    return (
        <div
            className={
                classNames.container ?? "flex flex-col gap-3.5 max-w-4xl"
            }
        >
            {validItems.map((item, parentIndex) => {
                const parentKey = item.id ?? `parent-${parentIndex}`;
                const validChildren = (item.children ?? []).filter(hasValidChild);

                const hasDescription = item.description.trim() !== "";
                const hasChildren = validChildren.length > 0;
                const canOpenParent = hasDescription || hasChildren;
                const isParentOpen = canOpenParent && openParentKeys.includes(parentKey);

                const displayTitle =
                    item.title.trim() !== "" ? item.title : emptyTitleFallback;

                const openChildKeys = openChildKeysByParent[parentKey] ?? [];

                return (
                    <div
                        key={parentKey}
                        className={
                            classNames.item ?? "transition-colors"
                        }
                    >
                        {canOpenParent ? (
                            <button
                                type="button"
                                onClick={() =>
                                    handleToggleParent(parentKey, canOpenParent)
                                }
                                aria-expanded={isParentOpen}
                                className={
                                    classNames.trigger ??
                                    "w-full py-1 px-1 flex items-center gap-1.5 text-left bg-transparent hover:text-slate-700 transition-colors cursor-pointer"
                                }
                            >
                                <span
                                    aria-hidden="true"
                                    className={
                                        classNames.icon ??
                                        `inline-flex items-center justify-center w-4 h-4 shrink-0 text-lg font-bold transition-transform duration-200 ${isParentOpen
                                            ? "rotate-45 text-slate-600"
                                            : "text-slate-600"
                                        }`
                                    }
                                >
                                    +
                                </span>
                                <span
                                    className={
                                        classNames.title ??
                                        "flex-1 min-w-0 tracking-tight"
                                    }
                                >
                                    {displayTitle}
                                </span>
                            </button>
                        ) : (
                            <div
                                className={
                                    classNames.staticRow ??
                                    "w-full py-1 px-1 flex items-center gap-1.5 text-left bg-transparent"
                                }
                            >
                                <span
                                    className={
                                        classNames.icon ??
                                        "inline-flex items-center justify-center w-4 h-4 shrink-0 text-lg font-bold text-slate-600"
                                    }
                                    aria-hidden="true"
                                >
                                    ・
                                </span>
                                <span
                                    className={
                                        classNames.title ??
                                        "flex-1 min-w-0 text-lg font-extrabold tracking-tight text-slate-900"
                                    }
                                >
                                    {displayTitle}
                                </span>
                            </div>
                        )}

                        {isParentOpen && (
                            <div
                                className={
                                    classNames.panel ?? "pt-1.5 pb-3 pl-5.5 pr-2 flex flex-col gap-2"
                                }
                            >
                                {hasDescription && (
                                    <p
                                        className={
                                            classNames.description ??
                                            "leading-relaxed"
                                        }
                                    >
                                        {item.description}
                                    </p>
                                )}

                                {hasChildren && (
                                    <div
                                        className={
                                            classNames.childrenContainer ??
                                            "flex flex-col gap-1.5 pt-1"
                                        }
                                    >
                                        {validChildren.map((child, childIndex) => {
                                            const childKey =
                                                child.id ?? `child-${childIndex}`;
                                            const childHasDescription =
                                                child.description.trim() !== "";
                                            const isChildOpen =
                                                childHasDescription &&
                                                openChildKeys.includes(childKey);
                                            const childTitle =
                                                child.title.trim() !== ""
                                                    ? child.title
                                                    : emptyTitleFallback;

                                            return (
                                                <div
                                                    key={childKey}
                                                    className={
                                                        classNames.childItem ?? ""
                                                    }
                                                >
                                                    {childHasDescription ? (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleToggleChild(
                                                                    parentKey,
                                                                    childKey,
                                                                    childHasDescription
                                                                )
                                                            }
                                                            aria-expanded={isChildOpen}
                                                            className={
                                                                classNames.childTrigger ??
                                                                "w-full flex items-center gap-1.5 text-left bg-transparent hover:text-slate-700 transition-colors cursor-pointer"
                                                            }
                                                        >
                                                            <span
                                                                aria-hidden="true"
                                                                className={
                                                                    classNames.childIcon ??
                                                                    `inline-flex items-center justify-center w-4 h-4 shrink-0 text-base font-bold transition-transform duration-200 ${isChildOpen
                                                                        ? "rotate-45 text-slate-600"
                                                                        : "text-slate-600"
                                                                    }`
                                                                }
                                                            >
                                                                +
                                                            </span>
                                                            <span
                                                                className={
                                                                    classNames.childTitle ??
                                                                    "flex-1 min-w-0"
                                                                }
                                                            >
                                                                {childTitle}
                                                            </span>
                                                        </button>
                                                    ) : (
                                                        <div
                                                            className={
                                                                classNames.childStaticRow ??
                                                                "w-full py-1 px-1 flex items-center gap-1.5 text-left bg-transparent"
                                                            }
                                                        >
                                                            <span
                                                                className={
                                                                    classNames.childIcon ??
                                                                    "inline-flex items-center justify-center w-4 h-4 shrink-0 text-base font-bold text-slate-500"
                                                                }
                                                                aria-hidden="true"
                                                            >
                                                                ・
                                                            </span>
                                                            <span
                                                                className={
                                                                    classNames.childTitle ??
                                                                    "flex-1 min-w-0 text-[15px] font-bold text-slate-800"
                                                                }
                                                            >
                                                                {childTitle}
                                                            </span>
                                                        </div>
                                                    )}

                                                    {isChildOpen && (
                                                        <div
                                                            className={
                                                                classNames.childPanel ??
                                                                "pt-1.5 pb-2 pl-5.5 pr-2"
                                                            }
                                                        >
                                                            <p
                                                                className={
                                                                    classNames.childDescription ??
                                                                    "leading-relaxed"
                                                                }
                                                            >
                                                                {child.description}
                                                            </p>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
