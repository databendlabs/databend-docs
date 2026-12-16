export type Args = Record<string, string | number>;
type Field = {
  type: "string" | "integer";
  description: string;
  enum?: string[];
  minimum?: number;
  maximum?: number;
  maxLength?: number;
  pattern?: string;
};
export interface Tool {
  name: string;
  description: string;
  fields: Record<string, Field>;
  required?: string[];
  run: (input: Args) => Promise<unknown>;
}
export const text = (description: string, values?: string[]): Field => ({
  type: "string",
  maxLength: 400,
  description,
  ...(values ? { enum: values } : {}),
});
export const integer = (
  description: string,
  maximum: number,
  minimum = 0,
): Field => ({ type: "integer", description, minimum, maximum });
export class InputError extends Error {}
interface Context {
  registerTool(
    tool: object,
    options: { signal: AbortSignal },
  ): void | { unregister?: () => void };
  unregisterTool?: (name: string) => void;
}
export function context() {
  return (
    (document as Document & { modelContext?: Context }).modelContext ??
    (navigator as Navigator & { modelContext?: Context }).modelContext
  );
}
function valid(args: Args, fields: Tool["fields"], required: string[]) {
  if (
    !args ||
    typeof args !== "object" ||
    Array.isArray(args) ||
    required.some((k) => !Object.hasOwn(args, k))
  )
    return false;
  return Object.entries(args).every(([k, v]) => {
    if (!Object.hasOwn(fields, k)) return false;
    const f = fields[k];
    return f.type === "integer"
      ? typeof v === "number" &&
          Number.isInteger(v) &&
          v >= f.minimum! &&
          v <= f.maximum!
      : typeof v === "string" &&
          !!v.trim() &&
          v.length <= f.maxLength! &&
          (!f.enum || f.enum.includes(v)) &&
          (!f.pattern || new RegExp(f.pattern).test(v));
  });
}
export function register(ctx: Context, tools: Tool[], cn: boolean) {
  const cleanups: Array<() => void> = [];
  for (const { name, description, fields, required = [], run } of tools) {
    const controller = new AbortController();
    try {
      const handle = ctx.registerTool(
        {
          name,
          description,
          annotations: { readOnlyHint: true },
          inputSchema: {
            type: "object",
            properties: fields,
            required,
            additionalProperties: false,
          },
          async execute(args: Args = {}) {
            try {
              if (!valid(args, fields, required))
                throw new InputError(
                  cn
                    ? "参数无效，请检查类型和范围。"
                    : "Invalid arguments. Check types and ranges.",
                );
              return {
                content: [
                  { type: "text", text: JSON.stringify(await run(args)) },
                ],
              };
            } catch (error) {
              const message =
                error instanceof InputError
                  ? error.message
                  : cn
                    ? "暂时无法读取文档索引，请刷新后重试。"
                    : "Documentation unavailable. Refresh and try again.";
              return {
                isError: true,
                content: [{ type: "text", text: message }],
              };
            }
          },
        },
        { signal: controller.signal },
      );
      cleanups.push(() => {
        if (handle && handle.unregister) handle.unregister();
        else if (ctx.unregisterTool) ctx.unregisterTool(name);
        else controller.abort();
      });
    } catch {
      console.warn(`WebMCP registration unavailable: ${name}`);
    }
  }
  return () =>
    cleanups.forEach((cleanup) => {
      try {
        cleanup();
      } catch {
        /* Already removed */
      }
    });
}
