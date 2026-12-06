"use client";

import { useId, useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { frenchError } from "@/lib/errors";

type FieldType = "text" | "number" | "date";

export type FieldConfig<TInput> = {
    name: keyof TInput & string;
    label: string;
    type?: FieldType;
    required?: boolean;
    placeholder?: string;
};

type FormValues = Record<string, string>;
type FieldErrors = Partial<Record<string, string>>;

type ResourceFormProps<TInput, TResult> = {
    fields: FieldConfig<TInput>[];
    initialValues?: Partial<TInput>;
    onSubmit: (input: TInput) => Promise<TResult>;
    onSuccess?: (result: TResult) => void;
    onCancel?: () => void;
    submitLabel?: string;
    errorMessages?: Partial<Record<number, string>>;
};

function toFormValues<TInput>(fields: FieldConfig<TInput>[], initialValues?: Partial<TInput>): FormValues {
    const values: FormValues = {};
    for (const field of fields) {
        const value = initialValues?.[field.name];
        values[field.name] = value == null ? "" : String(value);
    }
    return values;
}

function parseNumber(raw: string): number {
    return Number(raw.replace(",", "."));
}

function validate<TInput>(fields: FieldConfig<TInput>[], values: FormValues): FieldErrors {
    const errors: FieldErrors = {};
    for (const field of fields) {
        const raw = values[field.name].trim();
        if (raw === "") {
            if (field.required) errors[field.name] = "Ce champ est obligatoire.";
            continue;
        }
        if (field.type === "number" && Number.isNaN(parseNumber(raw))) {
            errors[field.name] = "Saisissez un nombre.";
        }
    }
    return errors;
}

function toInput<TInput>(fields: FieldConfig<TInput>[], values: FormValues): TInput {
    const input: Record<string, string | number | null> = {};
    for (const field of fields) {
        const raw = values[field.name].trim();
        if (raw === "") {
            input[field.name] = null;
        } else if (field.type === "number") {
            input[field.name] = parseNumber(raw);
        } else {
            input[field.name] = raw;
        }
    }
    return input as TInput;
}

export function ResourceForm<TInput, TResult = unknown>({
    fields,
    initialValues,
    onSubmit,
    onSuccess,
    onCancel,
    submitLabel = "Enregistrer",
    errorMessages,
}: ResourceFormProps<TInput, TResult>) {
    const formId = useId();
    const [values, setValues] = useState<FormValues>(() => toFormValues(fields, initialValues));
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    function handleChange(name: string, value: string) {
        setValues((prev) => ({ ...prev, [name]: value }));
        setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSubmitting) return;

        const errors = validate(fields, values);
        setFieldErrors(errors);
        if (Object.keys(errors).length > 0) return;

        setIsSubmitting(true);
        setFormError(null);
        try {
            const result = await onSubmit(toInput(fields, values));
            onSuccess?.(result);
        } catch (err) {
            setFormError(frenchError(err, errorMessages));
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
            {fields.map((field) => {
                const isNumber = field.type === "number";
                const error = fieldErrors[field.name];
                return (
                    <Input
                        key={field.name}
                        id={`${formId}-${field.name}`}
                        name={field.name}
                        label={field.label}
                        type={isNumber ? "text" : (field.type ?? "text")}
                        inputMode={isNumber ? "decimal" : undefined}
                        value={values[field.name]}
                        onChange={(event) => handleChange(field.name, event.target.value)}
                        placeholder={field.placeholder}
                        required={field.required}
                        aria-invalid={error ? true : undefined}
                        error={error}
                        disabled={isSubmitting}
                    />
                );
            })}

            {formError && (
                <p role="alert" className="text-sm font-medium text-danger-dark">
                    {formError}
                </p>
            )}

            <div className="flex flex-col gap-3 ds-md:flex-row ds-md:justify-end">
                {onCancel && (
                    <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
                        Annuler
                    </Button>
                )}
                <Button type="submit" loading={isSubmitting} loadingLabel="Enregistrement…">
                    {submitLabel}
                </Button>
            </div>
        </form>
    );
}
