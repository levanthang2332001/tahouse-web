"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ZaloIcon } from "@/components/ui/icons";
import { isSafeUrl } from "@/lib/sanitize-html";

/**
 * Renders the chatbot's streamed Markdown replies: headings, nested bullet / numbered lists, bold, ~strikethrough~
 * prices, images, links, and the backend's `<zalo_contact product code url>` tag as a product card with buttons.
 * Deliberately small: replies come from our own prompt, so only the syntax that prompt asks for is supported.
 */

const ZALO_TAG =
  /<zalo_contact\b([^>]*?)\/?>(?:\s*<\/zalo_contact>)?/g;
const MARKER = "\u0000card:";

type ProductCard = { product: string; code: string; url: string };

type Block =
  | { kind: "heading"; level: number; text: string }
  | { kind: "paragraph"; lines: string[] }
  | { kind: "image"; text: string }
  | { kind: "list"; items: ListItem[] }
  | { kind: "card"; card: ProductCard }
  | { kind: "rule" };

type ListItem = { text: string; ordered: boolean; children: ListItem[] };

function readAttr(attrs: string, name: string): string {
  const match = attrs.match(new RegExp(`${name}\\s*=\\s*"([^"]*)"`, "i"));
  return match ? match[1].trim() : "";
}

/** Product pages accept an id, slug or code; only same-site /product/ paths are linked. */
export function productHref(url: string, code: string): string | null {
  const path = url.replace(/^https?:\/\/(www\.)?tahouse\.net/i, "");
  if (/^\/product\/[^\s/?#]+$/.test(path)) return path;
  if (code) return `/product/${encodeURIComponent(code)}`;
  return null;
}

function extractCards(content: string): { text: string; cards: ProductCard[] } {
  const cards: ProductCard[] = [];
  const text = content
    .replace(ZALO_TAG, (_, attrs: string) => {
      cards.push({
        product: readAttr(attrs, "product"),
        code: readAttr(attrs, "code"),
        url: readAttr(attrs, "url"),
      });
      return `\n${MARKER}${cards.length - 1}\n`;
    })
    .replace(/<\/zalo_contact>/g, "")
    // A tag still being streamed: hide it until it is complete
    .replace(/<zalo_contact\b[^>]*$/, "")
    // Same for an image or link cut mid-syntax (still streaming, or the reply was cut off)
    .replace(/!?\[[^\]\n]*(\]\([^)\s]*)?$/, "");
  return { text, cards };
}

const LIST_LINE = /^(\s*)([-*+•]|\d+[.)])\s+(.*)$/;

function parseBlocks(content: string): Block[] {
  const { text, cards } = extractCards(content);
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: { indent: number; item: ListItem }[] | null = null;
  let listRoot: ListItem[] = [];

  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ kind: "paragraph", lines: paragraph });
    paragraph = [];
  };
  const flushList = () => {
    if (list) blocks.push({ kind: "list", items: listRoot });
    list = null;
    listRoot = [];
  };

  for (const raw of text.split("\n")) {
    const line = raw.replace(/\s+$/, "");
    const trimmed = line.trim();

    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    if (trimmed.startsWith(MARKER)) {
      flushParagraph();
      flushList();
      const card = cards[Number(trimmed.slice(MARKER.length))];
      if (card) blocks.push({ kind: "card", card });
      continue;
    }

    const heading = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push({ kind: "heading", level: heading[1].length, text: heading[2] });
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushParagraph();
      flushList();
      blocks.push({ kind: "rule" });
      continue;
    }

    if (/^!\[[^\]]*\]\([^)]+\)$/.test(trimmed)) {
      flushParagraph();
      flushList();
      blocks.push({ kind: "image", text: trimmed });
      continue;
    }

    const listMatch = line.match(LIST_LINE);
    if (listMatch) {
      flushParagraph();
      const indent = listMatch[1].replace(/\t/g, "  ").length;
      const item: ListItem = {
        text: listMatch[3],
        ordered: /\d/.test(listMatch[2]),
        children: [],
      };
      if (!list) list = [];
      // Attach to the nearest open item with a smaller indent
      while (list.length && list[list.length - 1].indent >= indent) list.pop();
      const parent = list[list.length - 1];
      (parent ? parent.item.children : listRoot).push(item);
      list.push({ indent, item });
      continue;
    }

    // A wrapped continuation of the last list item
    if (list && /^\s+/.test(line)) {
      const last = (list as { indent: number; item: ListItem }[])[list.length - 1];
      last.item.text += ` ${trimmed}`;
      continue;
    }

    flushList();
    paragraph.push(trimmed);
  }

  flushParagraph();
  flushList();
  return blocks;
}

// ---------------------------------------------------------------------------
// Inline formatting
// ---------------------------------------------------------------------------
const INLINE =
  /(!\[[^\]]*\]\([^)\s]+\))|(\[[^\]]+\]\([^)\s]+\))|(\*\*[^*]+\*\*)|(~~[^~]+~~|~[^~\s][^~]*?~)/g;

function renderInline(text: string, key: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let index = 0;

  for (const match of text.matchAll(INLINE)) {
    const [token, image, link, bold, strike] = match;
    const start = match.index ?? 0;
    if (start > last) nodes.push(text.slice(last, start));
    const k = `${key}-${index++}`;

    if (image) {
      const [, alt, src] = image.match(/^!\[([^\]]*)\]\(([^)]+)\)$/) ?? [];
      if (src && isSafeUrl(src)) nodes.push(<ChatImage key={k} alt={alt} src={src} />);
    } else if (link) {
      const [, label, href] = link.match(/^\[([^\]]+)\]\(([^)]+)\)$/) ?? [];
      nodes.push(<ChatLink key={k} label={label} href={href} />);
    } else if (bold) {
      nodes.push(
        <strong key={k} className="font-bold text-navy">
          {renderInline(bold.slice(2, -2), k)}
        </strong>,
      );
    } else if (strike) {
      const inner = strike.startsWith("~~") ? strike.slice(2, -2) : strike.slice(1, -1);
      nodes.push(
        <s key={k} className="text-navy/50">
          {inner}
        </s>,
      );
    } else {
      nodes.push(token);
    }
    last = start + token.length;
  }

  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function ChatImage({ alt, src }: { alt?: string; src: string }) {
  return (
    <a
      href={src}
      target="_blank"
      rel="noopener noreferrer"
      className="my-2 block overflow-hidden rounded-xl border border-gray-light bg-cream"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt || "Hình sản phẩm"}
        className="mx-auto max-h-52 w-full object-contain p-2"
        loading="lazy"
      />
    </a>
  );
}

function ChatLink({ label, href }: { label: string; href: string }) {
  const productPath = productHref(href, "");
  if (productPath) {
    return (
      <Link
        href={productPath}
        className="my-1 inline-flex items-center gap-1.5 rounded-full border border-brand-green-ink/40 bg-white px-3 py-1.5 text-[12px] font-bold text-brand-green-ink transition-colors hover:border-brand-green-ink hover:bg-brand-green/10"
      >
        {label}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    );
  }
  if (!isSafeUrl(href)) return <span>{label}</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="break-all font-semibold text-brand-green-ink underline underline-offset-2 hover:text-brand-green-deeper"
    >
      {label}
    </a>
  );
}

function ProductCardBlock({ card, zaloUrl }: { card: ProductCard; zaloUrl: string }) {
  const href = productHref(card.url, card.code);
  const zaloMessage = `Tôi cần tư vấn ${card.product || "sản phẩm"}${card.code ? ` (mã ${card.code})` : ""}`;

  return (
    // Plain button row: the reply bubble is already the card, so no second box around the buttons
    <div className="flex flex-wrap gap-2 pt-0.5">
      {href && (
        <Link
          href={href}
          className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-brand-green-deep px-3 py-2 text-[12px] font-bold text-white transition-colors hover:bg-brand-green-deeper"
        >
          Xem sản phẩm
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
      {zaloUrl && isSafeUrl(zaloUrl) && (
        <a
          href={zaloUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            // Pre-fill: the customer can paste this straight into the Zalo chat
            navigator.clipboard?.writeText(zaloMessage).catch(() => {});
          }}
          className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#0068FF]/30 bg-white px-3 py-2 text-[12px] font-bold text-[#0057D9] transition-colors hover:border-[#0068FF]/60"
        >
          {/* Same badge as the floating Zalo button: white logo on Zalo blue */}
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0068FF] text-white">
            <ZaloIcon className="h-3.5 w-3.5" />
          </span>
          Chat Zalo
        </a>
      )}
    </div>
  );
}

function ListView({ items, keyPrefix }: { items: ListItem[]; keyPrefix: string }) {
  const ordered = items[0]?.ordered;
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag className={`${ordered ? "list-decimal" : "list-disc"} space-y-1 pl-4 marker:text-navy/50`}>
      {items.map((item, i) => (
        <li key={`${keyPrefix}-${i}`}>
          {renderInline(item.text, `${keyPrefix}-${i}`)}
          {item.children.length > 0 && (
            <div className="mt-1">
              <ListView items={item.children} keyPrefix={`${keyPrefix}-${i}`} />
            </div>
          )}
        </li>
      ))}
    </Tag>
  );
}

export function ChatMarkdown({ content, zaloUrl }: { content: string; zaloUrl: string }) {
  const blocks = parseBlocks(content);

  return (
    <div className="space-y-2 break-words text-left font-sans text-[13px] lg:text-[14px] leading-relaxed text-navy [overflow-wrap:anywhere]">
      {blocks.map((block, i) => {
        const key = `b${i}`;
        switch (block.kind) {
          case "heading":
            return (
              <p
                key={key}
                className={`pt-1 font-bold text-navy ${block.level <= 2 ? "text-[15px]" : "text-[14px]"}`}
              >
                {renderInline(block.text, key)}
              </p>
            );
          case "paragraph":
            return (
              <p key={key}>
                {block.lines.map((line, j) => (
                  <React.Fragment key={`${key}-${j}`}>
                    {j > 0 && <br />}
                    {renderInline(line, `${key}-${j}`)}
                  </React.Fragment>
                ))}
              </p>
            );
          case "image":
            return (
              <div key={key} className="min-w-0">
                {renderInline(block.text, key)}
              </div>
            );
          case "list":
            return <ListView key={key} items={block.items} keyPrefix={key} />;
          case "card":
            return <ProductCardBlock key={key} card={block.card} zaloUrl={zaloUrl} />;
          case "rule":
            return <hr key={key} className="border-gray-light/60" />;
        }
      })}
    </div>
  );
}
