import { exports } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sanitize, summarize, toItems } from "../feeds";
import { token } from "./access";

const get = async (path: string) =>
  exports.default.fetch(
    new Request(`https://nabu.test/api/feeds${path}`, {
      headers: { "cf-access-jwt-assertion": await token() },
    }),
  );

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>Changelog</title>
    <item>
      <title><![CDATA[2.1.351]]></title>
      <link>https://example.com/changelog#2-1-351</link>
      <guid isPermaLink="false">3ba61cfcfeab55d7</guid>
      <pubDate>Thu, 17 Dec 2026 00:19:49 GMT</pubDate>
      <content:encoded><![CDATA[<ul><li>Bug fixes</li></ul>]]></content:encoded>
    </item>
    <item>
      <title>2026</title>
      <link>https://example.com/changelog#2026</link>
      <description>&lt;p&gt;Fish &amp;amp; chips&lt;/p&gt;</description>
    </item>
  </channel>
</rss>`;

// ./access already stands in for fetch to serve the Access certs. serve answers the URLs given on top of that, and
// any other URL with 404, so no test reaches the network.
const access = vi.mocked(globalThis.fetch).getMockImplementation()!;
const serve = (answers: Record<string, () => Response>) =>
  vi.mocked(globalThis.fetch).mockImplementation((input, init) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.includes("/cdn-cgi/access/certs")) return access(input, init);
    const answer = answers[url];
    return Promise.resolve(answer ? answer() : new Response("", { status: 404 }));
  });
const feed = (answer: () => Response) =>
  serve({ "https://code.claude.com/docs/en/changelog/rss.xml": answer });
afterEach(() => vi.mocked(globalThis.fetch).mockImplementation(access));

describe("toItems", () => {
  it("reads every item in the feed's order, falling back to the link and the description", async () => {
    expect(await toItems(RSS)).toEqual([
      {
        id: "3ba61cfcfeab55d7",
        title: "2.1.351",
        link: "https://example.com/changelog#2-1-351",
        published: "2026-12-17T00:19:49.000Z",
        html: "<ul><li>Bug fixes</li></ul>",
        summary: "Bug fixes",
      },
      {
        id: "https://example.com/changelog#2026",
        title: "2026",
        link: "https://example.com/changelog#2026",
        published: null,
        html: "<p>Fish &amp; chips</p>",
        summary: "Fish & chips",
      },
    ]);
  });

  it("keeps only the first 20 items", async () => {
    const item = (n: number) => `<item><title>${n}</title><link>https://a.test/${n}</link></item>`;
    const rss = `<rss version="2.0"><channel>${Array.from({ length: 25 }, (_, n) => item(n)).join("")}</channel></rss>`;
    const items = await toItems(rss);
    expect(items).toHaveLength(20);
    expect(items.at(-1)?.title).toBe("19");
  });

  it("throws on a document that is not RSS", async () => {
    await expect(toItems("<html><body>moved</body></html>")).rejects.toThrow("not an RSS feed");
  });
});

describe("sanitize", () => {
  it("keeps the tags that shape text and an http link, opening it in a new tab", async () => {
    expect(
      await sanitize(
        '<p class="x"><strong>Added</strong> <a href="https://a.test/?x=1&amp;y=2" onclick="f()">a</a></p>',
      ),
    ).toBe(
      '<p><strong>Added</strong> <a href="https://a.test/?x=1&amp;y=2" target="_blank" rel="noopener">a</a></p>',
    );
  });

  it("drops scripts, styles, and frames with all they hold, and any link that is not http", async () => {
    expect(
      await sanitize(
        '<script>alert(1)</script><style>p{}</style><iframe src="https://x.test"></iframe><!-- c --><a href="javascript:alert(1)">x</a>',
      ),
    ).toBe("<a>x</a>");
  });

  it("drops any other tag but keeps its text", async () => {
    expect(await sanitize('<div><img src="x" onerror="alert(1)"><span>text</span></div>')).toBe(
      "text",
    );
  });
});

describe("summarize", () => {
  it("joins the text in one line, leaving out headings and paragraphs that are only bold", async () => {
    expect(
      summarize(
        '<h2>Security</h2><p><strong>Added</strong></p><ul><li>A &amp; <code>b</code></li><li>C&#39;s <a href="https://x.test" target="_blank" rel="noopener">link</a>, then</li></ul><p><strong>Note:</strong> kept</p>',
      ),
    ).toBe("A & b C's link, then Note: kept");
  });

  it("cuts a long text at 300 characters", async () => {
    const s = summarize(`<p>${"a".repeat(400)}</p>`);
    expect(s).toHaveLength(300);
    expect(s.endsWith("…")).toBe(true);
  });
});

describe("/api/feeds", () => {
  it("lists every feed with its id, title, and link", async () => {
    const res = await get("");
    expect(res.status).toBe(200);
    expect(await res.json()).toContainEqual({
      id: "claude-code-changelog",
      title: "Claude Code changelog",
      link: "https://code.claude.com/docs/en/changelog",
    });
  });

  it("serves the items of a feed as it lists them now", async () => {
    feed(() => new Response(RSS));
    const res = await get("/claude-code-changelog/items");
    expect(res.status).toBe(200);
    expect(((await res.json()) as { title: string }[]).map((i) => i.title)).toEqual([
      "2.1.351",
      "2026",
    ]);
  });

  it("answers 502 when the feed fails or is not RSS", async () => {
    feed(() => new Response("", { status: 500 }));
    expect((await get("/claude-code-changelog/items")).status).toBe(502);
    feed(() => new Response("<html></html>"));
    expect((await get("/claude-code-changelog/items")).status).toBe(502);
  });

  it("answers 404 for a feed it does not have", async () => {
    expect((await get("/nope/items")).status).toBe(404);
  });
});
