import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { getGuide } from "@/content/guides";
import { isAllowedLink } from "@/lib/ai/citations";

/**
 * Renders the assistant's answer from a small, safe Markdown subset: paragraphs,
 * ### headings, bullet and numbered lists, **bold**, [text](url) links and guide
 * citations like [[guide:slug]]. No HTML is ever rendered, and only links to
 * SettleMate pages or to official sources our guides cite become clickable.
 */
const INLINE = /(\*\*[^*]+\*\*|\[\[guide:[a-z0-9-]+\]\]|\[[^\]]+\]\([^)\s]+\)|https:\/\/[^\s<>)\]]+)/g;

function linkTo(href: string, children: ReactNode, key: number) {
  const internal = href.startsWith("/");
  return internal ? (
    <Link key={key} href={href} className="font-medium text-navy-700 underline">
      {children}
    </Link>
  ) : (
    <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="font-medium break-words text-navy-700 underline">
      {children}
    </a>
  );
}

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    if (!part) return null;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
    const cite = /^\[\[guide:([a-z0-9-]+)\]\]$/.exec(part);
    if (cite) {
      const g = getGuide(cite[1]!);
      return g ? (
        <Link
          key={i}
          href={`/guides/${g.slug}`}
          className="mx-0.5 inline-flex items-center rounded-full bg-navy-100 px-2 py-0.5 align-baseline text-xs font-medium text-navy-800 no-underline hover:bg-navy-200"
          data-testid="citation"
        >
          {g.title}
        </Link>
      ) : null;
    }
    const md = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (md) return isAllowedLink(md[2]!) ? linkTo(md[2]!, md[1], i) : <Fragment key={i}>{md[1]}</Fragment>;
    if (part.startsWith("https://")) {
      const url = part.replace(/[.,;:]+$/, "");
      const rest = part.slice(url.length);
      return isAllowedLink(url) ? (
        <Fragment key={i}>
          {linkTo(url, url, i)}
          {rest}
        </Fragment>
      ) : (
        <Fragment key={i}>{part}</Fragment>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

type Block = { kind: "p" | "h" | "ul" | "ol"; lines: string[] };

export function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  let cur = null as Block | null;
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      cur = null;
      continue;
    }
    const h = /^#{1,4}\s+(.*)$/.exec(line.trim());
    const ul = /^\s*[-*•]\s+(.*)$/.exec(line);
    const ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (h) {
      blocks.push({ kind: "h", lines: [h[1]!] });
      cur = null;
    } else if (ul || ol) {
      const kind = ul ? "ul" : "ol";
      if (cur?.kind !== kind) blocks.push((cur = { kind, lines: [] }));
      cur.lines.push((ul ?? ol)![1]!);
    } else if (cur?.kind === "p") {
      cur.lines.push(line.trim());
    } else {
      blocks.push((cur = { kind: "p", lines: [line.trim()] }));
    }
  }
  return blocks;
}

export function RichText({ text }: { text: string }) {
  return (
    <div className="space-y-3 text-[15px] leading-relaxed break-words text-navy-900">
      {parseBlocks(text).map((b, i) => {
        if (b.kind === "h")
          return (
            <p key={i} className="pt-1 font-semibold text-navy-900">
              {inline(b.lines[0]!.replace(/\*\*/g, ""))}
            </p>
          );
        if (b.kind === "ul")
          return (
            <ul key={i} className="list-disc space-y-1 pl-5 marker:text-navy-400">
              {b.lines.map((l, j) => (
                <li key={j}>{inline(l)}</li>
              ))}
            </ul>
          );
        if (b.kind === "ol")
          return (
            <ol key={i} className="list-decimal space-y-1 pl-5 marker:text-navy-500">
              {b.lines.map((l, j) => (
                <li key={j}>{inline(l)}</li>
              ))}
            </ol>
          );
        return (
          <p key={i}>
            {b.lines.map((l, j) => (
              <Fragment key={j}>
                {j > 0 && <br />}
                {inline(l)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
