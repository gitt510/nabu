// /api/feeds: the RSS feeds the viewer shows, read as they are now; nothing is kept in D1, so there is no read state
// and no history beyond what each feed still lists. The feeds are FEEDS below, so the Worker never fetches a URL a
// request names. Cloudflare keeps each feed's answer for CACHE_SECONDS, as it does the weather.
import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { XMLParser } from "fast-xml-parser";
import { Feed, FeedItem } from "./schema";
import { failure, hook, json } from "./validate";

const CACHE_SECONDS = 30 * 60;
// A feed usually lists its newest items first and only a few dozen, but some list every item they ever had.
const MAX_ITEMS = 20;

// FEEDS is every feed there is: id names it in the path, url is the RSS document, link the page it comes from.
const FEEDS: (Feed & { url: string })[] = [
  {
    id: "claude-code-changelog",
    title: "Claude Code changelog",
    link: "https://code.claude.com/docs/en/changelog",
    url: "https://code.claude.com/docs/en/changelog/rss.xml",
  },
  {
    id: "github-changelog",
    title: "GitHub Changelog",
    link: "https://github.blog/changelog/",
    url: "https://github.blog/changelog/feed/",
  },
];

// Values stay strings (a title like 2.1.351 is not a number), and item is a list even when the feed has one.
// Attributes are dropped, so a guid with isPermaLink reads as its text.
const parser = new XMLParser({
  parseTagValue: false,
  isArray: (_name, jpath) => jpath === "rss.channel.item",
});

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

const iso = (date: string) => {
  const t = Date.parse(date);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
};

// The tags an item's html keeps; every attribute goes but a link's href, and only when it is http or https.
const KEEP = new Set([
  "p",
  "br",
  "ul",
  "ol",
  "li",
  "strong",
  "b",
  "em",
  "i",
  "code",
  "pre",
  "blockquote",
  "a",
]);
for (const h of ["h1", "h2", "h3", "h4", "h5", "h6"]) KEEP.add(h);
// The tags an item's html loses along with all they hold; any other tag loses only itself and keeps its text.
const DROP = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "template",
  "noscript",
  "svg",
  "math",
]);

// sanitize cuts html from a feed down to KEEP, so the page can show it as HTML without running anything from it.
export const sanitize = (html: string) =>
  new HTMLRewriter()
    .on("*", {
      element(e) {
        if (DROP.has(e.tagName)) return void e.remove();
        if (!KEEP.has(e.tagName)) return void e.removeAndKeepContent();
        const href = e.tagName === "a" ? e.getAttribute("href")?.trim() : undefined;
        for (const [name] of [...e.attributes]) e.removeAttribute(name);
        if (href && /^https?:\/\//i.test(href)) {
          e.setAttribute("href", href);
          e.setAttribute("target", "_blank");
          e.setAttribute("rel", "noopener");
        }
      },
    })
    .onDocument({ comments: (c) => void c.remove() })
    .transform(new Response(html))
    .text();

const SUMMARY_LENGTH = 300;
const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};
const decode = (entity: string) => {
  if (entity[0] !== "#") return ENTITIES[entity.toLowerCase()];
  const code =
    entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : undefined;
};

const decodeAll = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => decode(e) ?? m);

// summarize turns html that sanitize made into one line of text for a card. It leaves out the headings: an h1 to h6,
// and a paragraph that is only bold, as a changelog's Added and Changed are. An inline tag leaves nothing in its place,
// so a link stays next to its comma; any other tag leaves a space.
export const summarize = (html: string) => {
  const text = decodeAll(
    html
      .replace(/<h([1-6])>[\s\S]*?<\/h\1>/g, " ")
      .replace(/<p>\s*<(strong|b)>[^<]*<\/\1>\s*<\/p>/g, " ")
      .replace(/<\/?(?:a|code|strong|b|em|i)(?:\s[^>]*)?>/g, "")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
  return text.length > SUMMARY_LENGTH ? `${text.slice(0, SUMMARY_LENGTH - 1)}…` : text;
};

// toItems reads an RSS 2.0 document into its first MAX_ITEMS items, in the feed's order; it throws when the document
// is not RSS.
export const toItems = async (xml: string): Promise<FeedItem[]> => {
  const channel = parser.parse(xml)?.rss?.channel;
  if (!channel) throw new Error("not an RSS feed");
  const items: Record<string, unknown>[] = channel.item ?? [];
  return Promise.all(
    items.slice(0, MAX_ITEMS).map(async (i) => {
      const link = text(i.link);
      const html = await sanitize(text(i["content:encoded"]) || text(i.description));
      return {
        id: text(i.guid) || link,
        title: text(i.title),
        link,
        published: iso(text(i.pubDate)),
        html,
        summary: summarize(html),
      };
    }),
  );
};

const noSuchFeed = failure("no feed has that id");

export const feeds = new OpenAPIHono<{ Bindings: Env }>({ defaultHook: hook })
  .openapi(
    createRoute({
      method: "get",
      path: "/",
      responses: { 200: json(z.array(Feed), "every feed, in the order the page shows them") },
    }),
    (c) =>
      c.json(
        FEEDS.map(({ id, title, link }) => ({ id, title, link })),
        200,
      ),
  )
  .openapi(
    createRoute({
      method: "get",
      path: "/{id}/items",
      request: { params: z.strictObject({ id: z.string() }) },
      responses: {
        200: json(z.array(FeedItem), "the items the feed lists now, in its order"),
        404: noSuchFeed,
        502: failure("the feed did not answer, or answered with no RSS"),
      },
    }),
    async (c) => {
      const feed = FEEDS.find((f) => f.id === c.req.valid("param").id);
      if (!feed) return c.json({ error: "no such feed" }, 404);
      const res = await fetch(feed.url, { cf: { cacheTtl: CACHE_SECONDS, cacheEverything: true } });
      if (!res.ok) return c.json({ error: `the feed answered ${res.status}` }, 502);
      try {
        return c.json(await toItems(await res.text()), 200);
      } catch (e) {
        return c.json({ error: (e as Error).message }, 502);
      }
    },
  );
