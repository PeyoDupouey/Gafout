/**
 * IndexNow (indexnow.org) : prévient Bing, et les moteurs qui s'appuient sur lui (Qwant, Ecosia, DuckDuckGo…),
 * que des pages ont changé. La clé n'est pas un secret : elle est publiée dans public/<clé>.txt pour prouver
 * que l'envoi vient bien du propriétaire du site. Aucune donnée personnelle n'est envoyée.
 */
const MAX_URLS = 10_000;

/** Adresses des balises <loc> d'un sitemap (les liens hreflang sont ignorés). */
export function urlsFromSitemap(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
}

export function indexNowPayload(urls, site, key) {
  const { host, origin } = new URL(site);
  const foreign = urls.find((u) => new URL(u).host !== host);
  if (foreign) throw new Error(`Adresse d'un autre site : ${foreign}`);
  return { host, key, keyLocation: `${origin}/${key}.txt`, urlList: urls.slice(0, MAX_URLS) };
}
