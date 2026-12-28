import type { ZodError } from "zod";

export type FieldErrors = Partial<Record<string, string>>;

/** Primeiro erro de cada campo de um resultado do zod. */
export function fieldErrors(error: ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    errors[key] ??= issue.message;
  }
  return errors;
}

/** Move o foco para o primeiro campo inválido depois que os erros aparecem. */
export function focusFirstInvalid(form: HTMLFormElement) {
  requestAnimationFrame(() => {
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  });
}
