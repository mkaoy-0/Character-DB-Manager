// src/app/components/AccordionSection.tsx

'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { headingStyle } from './StyleDesign'; // 実際の配置に合わせてパスを調整

type AccordionSectionProps = {
    title: ReactNode;
    children: ReactNode;
    headingColor?: string;
    defaultOpen?: boolean;
    openOnDesktop?: boolean;
    isHiddenForPublic?: boolean;
    className?: string;
    contentClassName?: string;
};

export function AccordionSection({
    title,
    children,
    headingColor,
    defaultOpen = false,
    openOnDesktop = false,
    isHiddenForPublic = false,
    className = 'mt-4',
    contentClassName = 'mt-2',
}: AccordionSectionProps) {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    useEffect(() => {
        if (defaultOpen) {
            setIsOpen(true);
            return;
        }
        if (!openOnDesktop || typeof window === 'undefined') return;
        if (window.matchMedia('(min-width: 768px)').matches) {
            setIsOpen(true);
        }
    }, [defaultOpen, openOnDesktop]);

    return (
        <section className={className}>
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-expanded={isOpen}
                className="group flex w-full items-center gap-2 text-left cursor-pointer select-none"
            >
                <span
                    aria-hidden="true"
                    className={`shrink-0 text-xs text-slate-600 transition-transform duration-150 ${isOpen ? 'rotate-90' : ''
                        }`}
                >
                    ▶
                </span>

                <div className="flex min-w-0 items-baseline gap-1.5">
                    <div className="min-w-0">
                        {headingStyle(
                            title,
                            undefined,
                            headingColor ? { backgroundColor: headingColor } : undefined,
                            { isHiddenForPublic }
                        )}
                    </div>
                    {!isOpen && (
                        <span
                            aria-hidden="true"
                            className="shrink-0 text-sm tracking-widest text-slate-800 font-bold"
                        >
                            ...
                        </span>
                    )}
                </div>
            </button>


            {isOpen && (
                <div className={contentClassName}>
                    {children}
                </div>
            )}
        </section>
    );
}
