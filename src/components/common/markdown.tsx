import { cn } from "cn";
import type { Components } from "react-markdown";
import ReactMarkdown from "react-markdown";

import { CodeBlock, isCodeLang } from "./code-block";

/**
 * Element styles for question prompts and explanations. Raw HTML is not
 * rendered (react-markdown's default), so admin content can't inject markup.
 */
const components: Components = {
  p: ({ node: _node, ...props }) => <p className="my-2 first:mt-0 last:mb-0" {...props} />,
  ul: ({ node: _node, ...props }) => <ul className="my-2 list-[square] pl-6" {...props} />,
  ol: ({ node: _node, ...props }) => <ol className="my-2 list-decimal pl-6" {...props} />,
  li: ({ node: _node, ...props }) => <li className="my-1" {...props} />,
  a: ({ node: _node, ...props }) => (
    <a
      className="text-primary underline underline-offset-4"
      target="_blank"
      rel="noopener noreferrer"
      {...props}
    />
  ),
  blockquote: ({ node: _node, ...props }) => (
    <blockquote className="border-muted-foreground my-2 border-l-4 pl-3 italic" {...props} />
  ),
  h1: ({ node: _node, ...props }) => (
    <h3 className="mt-3 mb-1 text-base font-semibold" {...props} />
  ),
  h2: ({ node: _node, ...props }) => (
    <h3 className="mt-3 mb-1 text-base font-semibold" {...props} />
  ),
  h3: ({ node: _node, ...props }) => <h4 className="mt-3 mb-1 font-semibold" {...props} />,
  // Fenced blocks are handled by `pre`; this only styles inline code.
  code: ({ node: _node, className, ...props }) => (
    <code
      className={cn("bg-muted rounded-none px-1 py-0.5 font-mono text-[0.9em]", className)}
      {...props}
    />
  ),
  pre: ({ node }) => {
    const code = node?.children[0];

    if (code?.type !== "element" || code.tagName !== "code") return null;

    const lang = String(code.properties.className ?? "")
      .split(" ")
      .find((c) => c.startsWith("language-"))
      ?.slice("language-".length);
    const source = code.children
      .map((child) => (child.type === "text" ? child.value : ""))
      .join("")
      .replace(/\n$/, "");

    return isCodeLang(lang) ? (
      <CodeBlock source={source} lang={lang} className="my-3" />
    ) : (
      <pre
        className="border-pixel-shadow my-3 overflow-x-auto border-2 bg-[var(--sw-0)] p-4 text-[var(--sw-12)]"
        style={{ lineHeight: 1.6 }}
      >
        <code className="font-mono text-sm">{source}</code>
      </pre>
    );
  },
};

type MarkdownProps = { children: string; className?: string };

export function Markdown({ children, className }: MarkdownProps) {
  return (
    <div
      data-slot="markdown"
      className={cn("text-base wrap-break-word", className)}
      style={{ lineHeight: 1.65 }}
    >
      <ReactMarkdown components={components}>{children}</ReactMarkdown>
    </div>
  );
}
