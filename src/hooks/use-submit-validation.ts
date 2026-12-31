import { useState } from "react";

import { hasFieldErrors, type FieldErrors } from "@/lib/forms/field-errors";

export function useSubmitValidation<
  TValues,
  TField extends string,
>(validate: (values: TValues) => FieldErrors<TField>) {
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<TField>>({});

  const applyValidation = (values: TValues) => {
    setHasSubmitted(true);
    const nextErrors = validate(values);
    setFieldErrors(nextErrors);
    return !hasFieldErrors(nextErrors);
  };

  const refreshValidation = (values: TValues) => {
    if (!hasSubmitted) return;
    setFieldErrors(validate(values));
  };

  const showFieldErrors = (errors: FieldErrors<TField>) => {
    setHasSubmitted(true);
    setFieldErrors(errors);
  };

  return {
    applyValidation,
    fieldErrors,
    hasSubmitted,
    refreshValidation,
    showFieldErrors,
  };
}
