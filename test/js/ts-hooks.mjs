// Loads the site's .ts modules as ES modules: through Node's own type stripping where it
// exists, otherwise through the TypeScript compiler the site already depends on.
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const native = Boolean(process.features.typescript);
let ts;

export async function resolve(specifier, context, next) {
  const resolved = await next(specifier, context);
  if (!resolved.url.startsWith("file:") || !resolved.url.endsWith(".ts")) return resolved;
  return { ...resolved, format: native ? "module-typescript" : "module" };
}

export async function load(url, context, next) {
  if (native || !url.startsWith("file:") || !url.endsWith(".ts")) return next(url, context);
  ts ??= createRequire(new URL("../../web/package.json", import.meta.url))("typescript");
  const { outputText } = ts.transpileModule(await readFile(new URL(url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    fileName: url,
  });
  return { format: "module", source: outputText, shortCircuit: true };
}
