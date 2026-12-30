/**
 * Tells Bing and other IndexNow search engines about every page in the sitemap.
 * Google doesn't take part. Run after new or changed pages are live:
 * pnpm seo:indexnow (add --dry-run to only list the pages).
 *
 * The key is public by design: public/<key>.txt proves we own the site.
 */
import sitemap from "../app/sitemap";

const KEY = "ad6e2e0e8784a90c8c19b5b796d1c3f2";

async function main() {
  const urlList = sitemap().map(({ url }) => url);
  const { host, origin } = new URL(urlList[0]);

  if (process.argv.includes("--dry-run")) {
    console.log(urlList.join("\n"));
    return;
  }

  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host,
      key: KEY,
      keyLocation: `${origin}/${KEY}.txt`,
      urlList,
    }),
  });

  if (!response.ok) {
    throw new Error(`IndexNow: ${response.status} ${await response.text()}`);
  }
  console.log(`Submitted ${urlList.length} pages (${response.status})`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
