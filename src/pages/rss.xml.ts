import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { loadRenderers } from "astro:container";
import { getCollection, render } from "astro:content";
import rss from "@astrojs/rss";
import type { APIRoute } from "astro";
import { getContainerRenderer as getMDXRenderer } from "@astrojs/mdx/container-renderer";

interface RssItem {
  title: string;
  pubDate: Date;
  description: string;
  link: string;
  content: string;
}

export const GET: APIRoute = async (context) => {
  const renderers = await loadRenderers([getMDXRenderer()]);
  const container = await AstroContainer.create({ renderers });
  const posts = await getCollection("posts");
  const bookReviews = await getCollection("books");

  // const cafeReview = await getCollection("coffeeShopReviews");

  const unsortedItems: RssItem[] = [];
  for (const post of posts) {
    const { Content } = await render(post);
    const content = await container.renderToString(Content);
    const link = new URL(`/blog/${post.id}`, context.url.origin).toString();
    const item: RssItem = {
      title: post.data.title,
      pubDate: post.data.date,
      description: post.data.subtitle,
      link: link,
      content: content,
    };
    unsortedItems.push(item);
  }

  for (const bookReview of bookReviews) {
    const { Content } = await render(bookReview);
    const content = await container.renderToString(Content);
    const link = new URL(`/books/${bookReview.id}`, context.url.origin).toString();
    const item: RssItem = {
      title: bookReview.data.title,
      pubDate: bookReview.data.date,
      description: bookReview.data.summary,
      link: link,
      content: content,
    };
    unsortedItems.push(item);
  }

  const items = unsortedItems.sort((a, b) => {
    return new Date(b.pubDate).valueOf() - new Date(a.pubDate).valueOf();
  });

  return rss({
    title: "Regal's Blog & Book Reviews",
    description: "A communist cobra's blog posts & book reviews.",
    site: new URL(`/blog`, context.url.origin).toString(),
    items,
    xmlns: {
      atom: "http://www.w3.org/2005/Atom",
      content: "http://purl.org/rss/1.0/modules/content/",
    },
    customData: [
      `<language>en-us</language>`,
      `<atom:link href="${new URL("/rss.xml", "https://cobra.monster").href}" rel="self" type="application/rss+xml" />`,
    ]
      .filter(Boolean)
      .join(""),
  });
};
