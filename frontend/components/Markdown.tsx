import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownProps {
  children: string;
  // Tweaks header sizing for in-bubble vs in-card use.
  compact?: boolean;
  className?: string;
}

// Shared markdown renderer. The bot bubbles and the report card both
// route through this so styling stays consistent.
//
// react-markdown v10 dropped the `inline` prop on the `code` component;
// instead, block code is wrapped in `<pre>` (so it passes a className
// like `language-foo`) while inline code is a plain `<code>` with no
// className. We detect inline by the absence of className.
const Markdown: React.FC<MarkdownProps> = ({ children, compact, className }) => {
  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1
              className={`font-semibold text-fg mt-4 mb-2 first:mt-0 ${
                compact ? 'text-base' : 'text-lg'
              }`}
            >
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2
              className={`font-semibold text-fg mt-4 mb-2 first:mt-0 ${
                compact ? 'text-sm' : 'text-base'
              }`}
            >
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-sm font-semibold text-fg mt-3 mb-1.5 first:mt-0">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="my-2 first:mt-0 last:mb-0">{children}</p>,
          strong: ({ children }) => (
            <strong className="font-semibold text-fg">{children}</strong>
          ),
          em: ({ children }) => <em className="italic text-fg">{children}</em>,
          a: ({ children, href }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent2 hover:underline"
            >
              {children}
            </a>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-5 my-2 space-y-0.5">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 my-2 space-y-0.5">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          code: ({ children, className: codeClass, ...props }: any) => {
            const isInline = !codeClass;
            if (isInline) {
              return (
                <code
                  className="px-1 py-0.5 rounded bg-surface-code text-accent2 text-[0.85em] font-mono break-words"
                  {...props}
                >
                  {children}
                </code>
              );
            }
            return (
              <code className={`font-mono text-[0.85em] text-fg ${codeClass}`} {...props}>
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="bg-surface-code border border-outline rounded-md p-3 overflow-x-auto my-3 text-xs">
              {children}
            </pre>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-outline-strong pl-3 my-2 text-fg-secondary italic">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-4 border-outline" />,
          table: ({ children }) => (
            <div className="overflow-x-auto my-3">
              <table className="min-w-full border-collapse border border-outline text-xs">
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border border-outline px-2 py-1 text-left bg-surface-elevated font-semibold text-fg">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border border-outline px-2 py-1 align-top">{children}</td>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
};

export default Markdown;
