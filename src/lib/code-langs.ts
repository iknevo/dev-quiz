/** Languages a question's code block may use (all included in Shiki's web bundle). */
export const CODE_LANGS = [
  "tsx",
  "ts",
  "jsx",
  "js",
  "html",
  "css",
  "json",
  "bash",
  "sql",
  "python",
  "yaml",
  "graphql",
  "dart",
  "vue",
  "svelte",
  "rust",
  "toml",
  "dockerfile",
] as const;
export type CodeLang = (typeof CODE_LANGS)[number];
