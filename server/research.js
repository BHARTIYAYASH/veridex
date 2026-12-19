import { check } from "./validation.js";

function plain(value) {
  return String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replace(/\s+/g, " ")
    .trim();
}
function crop(text, max) {
  return text.length <= max ? text : text.slice(0, max - 1).trimEnd() + "…";
}
const providers = [
  {
    name: "Wikipedia",
    endpoint: "https://en.wikipedia.org/w/api.php",
    params: (q) => ({
      action: "query",
      list: "search",
      srsearch: q,
      srlimit: 5,
      format: "json",
    }),
    read: (data) =>
      data.query.search.map((row) => ({
        title: row.title,
        url: "https://en.wikipedia.org/?curid=" + row.pageid,
        note: row.snippet,
      })),
  },
  {
    name: "Crossref",
    endpoint: "https://api.crossref.org/works",
    params: (q) => ({
      query: q,
      rows: 6,
      select: "title,DOI,abstract,publisher",
    }),
    read: (data) =>
      data.message.items
        .filter((row) => row.DOI)
        .map((row) => ({
          title: row.title?.[0],
          url: "https://doi.org/" + row.DOI,
          note: row.abstract,
          publisher: row.publisher,
        })),
  },
  {
    name: "Europe PMC",
    endpoint: "https://www.ebi.ac.uk/europepmc/webservices/rest/search",
    params: (q) => ({
      query: q,
      pageSize: 5,
      resultType: "core",
      format: "json",
    }),
    read: (data) =>
      data.resultList.result.map((row) => ({
        title: row.title,
        url: row.doi
          ? "https://doi.org/" + row.doi
          : "https://europepmc.org/article/" + row.source + "/" + row.id,
        note: row.abstractText,
        publisher: row.journalInfo?.journal?.title,
      })),
  },
];
async function fetchResults(provider, query, request) {
  const url = new URL(provider.endpoint);
  url.search = new URLSearchParams(provider.params(query));
  const res = await request(url, {
    headers: {
      accept: "application/json",
      "User-Agent": "Veridex/1.0 (local evidence research app)",
    },
    signal: AbortSignal.timeout(12000),
    redirect: "error",
  });
  if (!res.ok) throw Error("Provider unavailable");
  let size = 0;
  const chunks = [];
  for await (const chunk of res.body) {
    size += chunk.length;
    if (size > 2000000) throw Error("Oversize response");
    chunks.push(chunk);
  }
  const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  return provider
    .read(data)
    .filter((row) => plain(row.title) && row.url.length <= 1500)
    .map((row) => ({
      provider: provider.name,
      publisher: crop(plain(row.publisher) || provider.name, 90),
      title: crop(plain(row.title), 140),
      url: new URL(row.url).href,
      note: crop(plain(row.note), 600),
    }));
}
export async function research(query, request = fetch) {
  check(
    typeof query === "string" &&
      query.trim().length >= 2 &&
      query.length <= 180,
    "Enter a search of 2 to 180 characters.",
  );
  const responses = await Promise.allSettled(
    providers.map((p) => fetchResults(p, query.trim(), request)),
  );
  const warnings = [],
    results = [],
    seen = new Set();
  responses.forEach((r, i) => {
    if (r.status === "rejected")
      warnings.push(providers[i].name + " did not respond. Try again later.");
  });
  check(
    warnings.length !== providers.length,
    "Research services unavailable. Check your connection and try again.",
    503,
  );
  for (let rank = 0; rank < 6; rank++) {
    for (const r of responses) {
      const row = r.value?.[rank];
      if (!row) continue;
      const key = row.url.toLowerCase();
      if (seen.has(key) || seen.has(row.title.toLowerCase())) continue;
      seen.add(key);
      seen.add(row.title.toLowerCase());
      results.push(row);
    }
  }
  return { results, warnings };
}
