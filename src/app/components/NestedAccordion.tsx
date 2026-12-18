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
                classNames.container ?? "mt-5 flex flex-col max-w-4xl"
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
                            classNames.item ??
                            "border-b border-slate-300 transition-all"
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
                                    "w-full py-5 px-2 flex items-center gap-3 text-left bg-transparent cursor-pointer"
                                }
                            >
                                <span
                                    className={
                                        classNames.icon ??
                                        "text-sm font-bold text-slate-500 w-4 shrink-0 text-center"
                                    }
                                >
                                    {isParentOpen ? "−" : "+"}
                                </span>
                                <span
                                    className={
                                        classNames.title ?? "flex-1 min-w-0"
                                    }
                                >
                                    {displayTitle}
                                </span>
                            </button>
                        ) : (
                            <div
                                className={
                                    classNames.staticRow ??
                                    "w-full py-4 px-2 flex items-center gap-3 text-left bg-transparent"
                                }
                            >
                                <span
                                    className="w-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span
                                    className={
                                        classNames.title ?? "flex-1 min-w-0"
                                    }
                                >
                                    {displayTitle}
                                </span>
                            </div>
                        )}

                        {isParentOpen && (
                            <div
                                className={
                                    classNames.panel ?? "pt-2 pb-6 px-3"
                                }
                            >
                                {hasDescription && (
                                    <p
                                        className={
                                            classNames.description ??
                                            "whitespace-pre-wrap leading-relaxed"
                                        }
                                    >
                                        {item.description}
                                    </p>
                                )}

                                {hasChildren && (
                                    <div
                                        className={
                                            classNames.childrenContainer ??
                                            (hasDescription
                                                ? "mt-4 border-t border-slate-200"
                                                : "border-t border-slate-200")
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
                                                        classNames.childItem ??
                                                        "border-b border-slate-200 last:border-b-0"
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
                                                                "w-full py-3.5 pl-6 pr-2 flex items-center gap-3 text-left bg-transparent cursor-pointer"
                                                            }
                                                        >
                                                            <span
                                                                className={
                                                                    classNames.childIcon ??
                                                                    "text-sm font-bold text-slate-500 w-4 shrink-0 text-center"
                                                                }
                                                            >
                                                                {isChildOpen ? "−" : "+"}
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
                                                                "w-full py-3.5 pl-6 pr-2 flex items-center gap-3 text-left bg-transparent"
                                                            }
                                                        >
                                                            <span
                                                                className="w-4 shrink-0"
                                                                aria-hidden="true"
                                                            />
                                                            <span
                                                                className={
                                                                    classNames.childTitle ??
                                                                    "flex-1 min-w-0"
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
                                                                "pt-1 pb-4 pl-13 pr-3"
                                                            }
                                                        >
                                                            <p
                                                                className={
                                                                    classNames.childDescription ??
                                                                    "whitespace-pre-wrap leading-relaxed"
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
