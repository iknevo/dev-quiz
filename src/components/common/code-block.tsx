"use client";

import { cn } from "cn";
import { useEffect, useState } from "react";
import type { HighlighterCore } from "shiki/core";

import { CODE_LANGS, type CodeLang } from "@/lib/code-langs";

/** Shiki grammar file for each allowed language. */
const GRAMMARS: Record<CodeLang, () => Promise<unknown>> = {
  tsx: () => import("shiki/langs/tsx.mjs"),
  ts: () => import("shiki/langs/typescript.mjs"),
  jsx: () => import("shiki/langs/jsx.mjs"),
  js: () => import("shiki/langs/javascript.mjs"),
  html: () => import("shiki/langs/html.mjs"),
  css: () => import("shiki/langs/css.mjs"),
  json: () => import("shiki/langs/json.mjs"),
  bash: () => import("shiki/langs/bash.mjs"),
  sql: () => import("shiki/langs/sql.mjs"),
  python: () => import("shiki/langs/python.mjs"),
  yaml: () => import("shiki/langs/yaml.mjs"),
  graphql: () => import("shiki/langs/graphql.mjs"),
  dart: () => import("shiki/langs/dart.mjs"),
  vue: () => import("shiki/langs/vue.mjs"),
  svelte: () => import("shiki/langs/svelte.mjs"),
  rust: () => import("shiki/langs/rust.mjs"),
  toml: () => import("shiki/langs/toml.mjs"),
  dockerfile: () => import("shiki/langs/dockerfile.mjs"),
};

/** Shiki's id for each language (the short names are aliases). */
const SHIKI_ID: Record<CodeLang, string> = {
  tsx: "tsx",
  ts: "typescript",
  jsx: "jsx",
  js: "javascript",
  html: "html",
  css: "css",
  json: "json",
  bash: "bash",
  sql: "sql",
  python: "python",
  yaml: "yaml",
  graphql: "graphql",
  dart: "dart",
  vue: "vue",
  svelte: "svelte",
  rust: "rust",
  toml: "toml",
  dockerfile: "dockerfile",
};

const THEME = "sweetie";

let highlighter: Promise<HighlighterCore> | null = null;

/**
 * One shared highlighter, loaded on first use: the core, the JS regex engine
 * (no WASM) and a CSS-variables theme painted with Sweetie 16. Code panels are
 * always dark ("terminal" look), so a single theme serves both app themes;
 * every token color passes 4.5:1 on --sw-0.
 */
function getHighlighter() {
  highlighter ??= (async () => {
    const [{ createHighlighterCore, createCssVariablesTheme }, { createJavaScriptRegexEngine }] =
      await Promise.all([import("shiki/core"), import("shiki/engine/javascript")]);

    return createHighlighterCore({
      themes: [
        createCssVariablesTheme({
          name: THEME,
          variableDefaults: {
            foreground: "var(--sw-12)",
            background: "var(--sw-0)",
            "token-keyword": "var(--sw-10)",
            "token-string": "var(--sw-5)",
            "token-string-expression": "var(--sw-5)",
            "token-function": "var(--sw-4)",
            "token-constant": "var(--sw-3)",
            "token-parameter": "var(--sw-11)",
            "token-comment": "var(--sw-13)",
            "token-punctuation": "var(--sw-13)",
            "token-link": "var(--sw-11)",
          },
        }),
      ],
      langs: [],
      engine: createJavaScriptRegexEngine(),
    });
  })();

  return highlighter;
}

async function highlight(source: string, lang: CodeLang) {
  const shiki = await getHighlighter();

  if (!shiki.getLoadedLanguages().includes(SHIKI_ID[lang])) {
    const grammar = (await GRAMMARS[lang]()) as {
      default: Parameters<typeof shiki.loadLanguage>[0];
    };

    await shiki.loadLanguage(grammar.default);
  }

  return shiki.codeToHtml(source, { lang: SHIKI_ID[lang], theme: THEME });
}

export const isCodeLang = (value: string | undefined): value is CodeLang =>
  (CODE_LANGS as readonly string[]).includes(value ?? "");

type CodeBlockProps = {
  source: string;
  lang: CodeLang;
  className?: string;
};

/**
 * A highlighted code panel. Renders plain text first (same metrics, no layout
 * shift), then swaps in Shiki's output. Shiki escapes the source, so the HTML is safe.
 */
export function CodeBlock({ source, lang, className }: CodeBlockProps) {
  const [result, setResult] = useState<{ key: string; html: string } | null>(null);
  const key = `${lang}\u0000${source}`;
  const html = result?.key === key ? result.html : null;

  useEffect(() => {
    let cancelled = false;

    highlight(source, lang)
      .then((out) => !cancelled && setResult({ key, html: out }))
      .catch(() => {}); // Plain text stays on screen.

    return () => {
      cancelled = true;
    };
  }, [key, source, lang]);

  return (
    <div
      data-slot="code-block"
      className={cn(
        "border-pixel-shadow group relative border-2 bg-[var(--sw-0)] text-[var(--sw-12)]",
        className
      )}
    >
      <span className="pixel-label absolute top-0 right-0 bg-[var(--sw-15)] px-2 py-0.5 text-[10px] text-[var(--sw-13)]">
        {lang}
      </span>
      {html ? (
        <div
          className="[&_code]:font-mono [&_code]:text-sm [&_pre]:overflow-x-auto [&_pre]:!bg-transparent [&_pre]:p-4"
          style={{ lineHeight: 1.6 }}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <pre className="overflow-x-auto p-4" style={{ lineHeight: 1.6 }}>
          <code className="font-mono text-sm">{source}</code>
        </pre>
      )}
    </div>
  );
}
