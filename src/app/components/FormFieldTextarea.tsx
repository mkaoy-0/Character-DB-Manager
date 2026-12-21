// src/app/components/FormFieldTextarea.tsx

'use client';

import React from 'react';
import {
    AutoResizeTextarea,
    type AutoResizeTextareaProps,
} from '@/app/components/StyleDesign';

export type FormFieldTextareaProps<TValues extends Record<string, unknown>> = Omit<
    AutoResizeTextareaProps,
    'name' | 'value' | 'onChange'
> & {
    fieldValues: TValues;
    name?: keyof TValues;
    value?: string;
    onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
    onFieldChange: (name: keyof TValues, value: string) => void;
};

export function FormFieldTextarea<TValues extends Record<string, unknown>>({
    fieldValues,
    name,
    value,
    onChange,
    onFieldChange,
    ...rest
}: FormFieldTextareaProps<TValues>) {
    const resolvedValue =
        name !== undefined ? String(fieldValues[name] ?? '') : (value ?? '');

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        if (name !== undefined) {
            onFieldChange(name, e.target.value);
        } else {
            onChange?.(e);
        }
    };

    return (
        <AutoResizeTextarea
            {...rest}
            name={name !== undefined ? String(name) : undefined}
            value={resolvedValue}
            onChange={handleChange}
        />
    );
}
