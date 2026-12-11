import {crossrefRecords, publicationDetails} from "./publication-details.mjs";

// OpenAlex can split one researcher's papers across several author profiles.
// The author's own Hanyang affiliation distinguishes a real namesake in the index.
export const orcid = "0000-0003-0487-4242";
const authorIds = ["A5100459366", "A5138276920"];
const hanyang = "I4575257";
export const firstPublicationDate = "2026-01-01";
const selects = "id,doi,display_name,authorships,primary_location,locations,type,publication_date,biblio,is_retracted,funders";
const shortId = value => String(value || "").split("/").pop();
const text = value => String(value ?? "").replace(/<\/?(?:[a-z]+:)?[a-z][\w-]*(?:\s+[^>]*|\s*\/?)>/gi, "")
  .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, e) => ({amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "})[e])
  .replace(/\s+/g, " ").trim();
const norm = value => text(value).normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
  .replace(/&/g,"and").replace(/[^\p{L}\p{N}]+/gu, "");

export function doiOf(value) {
  let doi = String(value || "").trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, "").replace(/^doi:\s*/i,"");
  try { doi = decodeURIComponent(doi); } catch { return ""; }
  return /^10\.\d{4,9}\/\S+$/i.test(doi) ? doi.toLowerCase() : "";
}

function targetAuthor(a) {
  const entry = a.author || {};
  return authorIds.includes(shortId(entry.id)) ||
    [entry.orcid, ...(entry.observed_orcids || [])].some(v => shortId(v) === orcid);
}
function isHanyang(a) {
  return (a.institutions || []).some(i => shortId(i.id) === hanyang) ||
    (a.raw_affiliation_strings || []).some(v => /\bhanyang\s+univ(?:ersity)?\b|한양대학교/i.test(v));
}

function asPaper(work, today) {
  if (!/^W\d+$/.test(shortId(work.id)) || !["article","review"].includes(work.type)) return null;
  const date = work.publication_date;
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || date < firstPublicationDate || date > today) return null;
  if (!Array.isArray(work.authorships) ||
      !(work.authorships.some(a => targetAuthor(a) && isHanyang(a)) || work.publisherOrcidConfirmed)) return null;
  const locations = [work.primary_location, ...(work.locations || [])].filter(Boolean);
  const venue = locations.find(l => l.source?.type === "journal" && l.source.display_name)?.source;
  const title = text(work.display_name);
  if (!venue || !title || /^(?:(?:author|publisher)\s+)?(?:retraction(?:\s+(?:note|notice))?|correction|erratum|corrigendum)\s*(?:[:：]|\b(?:to|of|for)\b)/i.test(title)) return null;
  const authors = work.authorships.map(a => text(a.raw_author_name || a.author?.display_name)).filter(Boolean).join(", ");
  if (!authors) return null;
  const issns = [...new Set([venue.issn_l, ...(venue.issn || [])].filter(v => /^\d{4}-\d{3}[\dX]$/i.test(v)).map(v => v.toUpperCase()))];
  const openalex = shortId(work.id), doi = doiOf(work.doi), year = Number(date.slice(0,4));
  const url = doi ? "https://doi.org/" + doi : "https://openalex.org/" + openalex;
  const journal = text(venue.display_name);
  const b = work.biblio || {};
  const volume = [text(b.volume), text(b.issue) ? "(" + text(b.issue) + ")" : ""].join("");
  const pages = [text(b.first_page), b.last_page !== b.first_page ? text(b.last_page) : ""].filter(Boolean).join("–");
  const citation = authors + " (" + year + "). " + title + ". " + [journal, volume, pages].filter(Boolean).join(", ") + ". " + url;
  return {openalex, doi, year, published:date, title, authors, venue:journal, issn:issns[0] || "", issns, url, citation,
    ...(work.is_retracted ? {status:"retracted"} : {})};
}

async function confirmMissingAffiliation(work, fetcher) {
  const doi = doiOf(work.doi);
  const authors = (work.authorships || []).filter(targetAuthor);
  if (!doi || !authors.length || !["review","article"].includes(work.type) ||
      authors.some(a => a.institutions?.length || a.raw_affiliation_strings?.some(Boolean))) return false;
  const response = await fetcher("https://api.crossref.org/works/" + encodeURIComponent(doi),
    {headers:{Accept:"application/json"},redirect:"manual",signal:AbortSignal.timeout(15000)});
  if (response.status === 404) return false;
  if (!response.ok) throw new Error("crossref-" + response.status);
  const deposit = (await response.json()).message;
  return doiOf(deposit?.DOI) === doi && (deposit.author || []).some(a =>
    shortId(a.ORCID) === orcid && norm(a.family) === "kim");
}

export async function fetchWorks(fetcher = fetch) {
  const filters = ["authorships.author.orcid:" + orcid, "authorships.author.id:" + authorIds.join("|")];
  const unique = new Map();
  for (const filter of filters) {
    let cursor = "*", fetched = 0;
    const cursors = new Set();
    do {
      if (cursors.has(cursor)) throw new Error("openalex-pagination");
      cursors.add(cursor);
      const url = new URL("https://api.openalex.org/works");
      url.search = new URLSearchParams({filter:filter + ",from_publication_date:" + firstPublicationDate,
        sort:"publication_date:desc", per_page:"100", cursor, select:selects});
      const response = await fetcher(url, {headers:{Accept:"application/json"}, redirect:"manual", signal:AbortSignal.timeout(20000)});
      if (!response.ok) throw new Error("openalex-" + response.status);
      const data = await response.json();
      if (!Number.isInteger(data.meta?.count) || data.meta.count < 0 || !Array.isArray(data.results))
        throw new Error("openalex-response");
      for (const work of data.results) {
        if (!work || !/^W\d+$/.test(shortId(work.id))) throw new Error("openalex-response");
        unique.set(work.id, work);
      }
      fetched += data.results.length;
      if (fetched >= data.meta.count) break;
      cursor = data.meta.next_cursor;
      if (!cursor || !data.results.length) throw new Error("openalex-pagination");
    } while (cursor);
  }
  for (const work of unique.values()) work.publisherOrcidConfirmed = await confirmMissingAffiliation(work,fetcher);
  const deposits = await crossrefRecords([...unique.values()].map(w => doiOf(w.doi)),fetcher);
  for (const work of unique.values()) {
    const deposit = deposits.get(doiOf(work.doi));
    work.details = publicationDetails(work,deposit,Number(work.publication_date?.slice(0,4)));
    work.depositFound = Boolean(deposit);
  }
  return [...unique.values()];
}

export function compactWork(w) {
  const location = [w.primary_location,...(w.locations || [])].find(l => l?.source?.type === "journal");
  const source = location?.source;
  return {id:w.id,doi:w.doi,display_name:w.display_name,type:w.type,publication_date:w.publication_date,
    is_retracted:!!w.is_retracted,biblio:w.biblio,publisherOrcidConfirmed:w.publisherOrcidConfirmed === true,
    details:w.details,depositFound:w.depositFound,
    primary_location:source ? {source:{type:"journal",display_name:source.display_name,issn_l:source.issn_l,issn:source.issn}} : null,
    authorships:(w.authorships || []).map(a => ({
      raw_author_name:a.raw_author_name || a.author?.display_name,
      author:targetAuthor(a) ? {id:a.author.id,orcid} : {},
      institutions:targetAuthor(a) && isHanyang(a) ? [{id:hanyang}] : []
    }))};
}

// DOI and work ID are stable across metadata changes. Titles also cover the
// archive's DOI-less entries; short, shared titles need a matching journal.
export function mergePublications(archive, previous, works, checkedAt) {
  const knownDoi = new Map(), knownTitle = new Map(), knownId = new Map();
  const records = new Map(previous.papers.map(p => [p.number,p]));
  const archived = new Set(archive.map(p => p.number));
  const dates = {...previous.dates}, details = {...previous.details};
  const sources = new Map(works.map(work => [shortId(work.id),work]));
  function saveDetails(paper, number) {
    const work = sources.get(paper.openalex);
    const prior = details[number]?.doi === paper.doi ? details[number] : {};
    const incoming = work.details || publicationDetails(work,null,paper.year);
    const next = {...prior, ...incoming, doi:paper.doi, year:paper.year};
    if (prior.year !== paper.year && !incoming.month) delete next.month;
    // A temporary Crossref outage must not swap a print month for the online
    // month or lose the publisher's byline, pagination or funding attribution.
    if (!work.depositFound && prior.publisherVerified && prior.year === paper.year) {
      Object.assign(next,prior);
    }
    if (work.depositFound) next.publisherVerified = true;
    else if (prior.year !== paper.year) delete next.publisherVerified;
    details[number] = next;
  }
  function index(p) {
    const doi = doiOf(p.doi || p.url);
    if (doi) knownDoi.set(doi,p);
    if (p.openalex) knownId.set(p.openalex,p);
    const k = norm(p.title);
    const same = knownTitle.get(k) || [];
    same.push(p);
    knownTitle.set(k,same);
  }
  for (const paper of [...archive,...records.values()]) index(paper);
  let number = Math.max(0, ...archive.map(p => +p.number), ...[...records.keys()].map(Number));
  const byIdentifier = new Map();
  for (const work of works) {
    const p = asPaper(work,checkedAt.slice(0,10));
    if (!p) continue;
    const key = p.doi || p.openalex, other = byIdentifier.get(key);
    const preferred = knownDoi.get(p.doi)?.openalex;
    if (!other || p.openalex === preferred || (other.openalex !== preferred && p.openalex < other.openalex))
      byIdentifier.set(key,p);
  }
  const incoming = [...byIdentifier.values()].sort((a,b) => a.published.localeCompare(b.published) || a.openalex.localeCompare(b.openalex));
  let added = 0, revised = 0;
  for (const paper of incoming) {
    const title = norm(paper.title);
    const byTitle = (knownTitle.get(title) || []).find(p => (title.length >= 36 && (!doiOf(p.doi || p.url) || !paper.doi)) ||
      ((p.issn && p.issn === paper.issn || norm(p.venue) === norm(paper.venue)) && Math.abs(p.year - paper.year) <= 1));
    const found = knownDoi.get(paper.doi) || knownId.get(paper.openalex) || byTitle;
    const old = records.get(found?.number) || found;
    if (old && archived.has(old.number)) {
      if (paper.year === old.year) {
        dates[old.number] = paper.published;
        if (paper.doi && paper.doi === doiOf(old.doi || old.url)) saveDetails(paper,old.number);
      }
      continue;
    }
    if (!old && paper.status === "retracted") continue;
    if (old && !paper.doi && old.doi) continue;
    const next = {...paper,number:old?.number || String(++number)};
    saveDetails(paper,next.number);
    if (old?.status === "retracted") next.status = "retracted";
    if (old && JSON.stringify(old) === JSON.stringify(next)) continue;
    records.set(next.number,next);
    index(next);
    if (old) revised++; else added++;
  }
  const detailsChanged = Object.keys(details).filter(number =>
    JSON.stringify(details[number]) !== JSON.stringify(previous.details?.[number])).length;
  return {snapshot:{checkedAt,papers:[...records.values()],dates,details}, added, revised, detailsChanged};
}
