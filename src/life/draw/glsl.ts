/** A piece of a shader, into which numbers may be written as they are. */
export const glsl = (parts: TemplateStringsArray, ...values: readonly (string | number)[]): string => String.raw({ raw: parts }, ...values);
