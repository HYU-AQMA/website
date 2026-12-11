// Provider payloads never reach the browser. Keep only bibliographic fields
// and organisation names, not grant IDs, personal contacts or acknowledgements.
const clean = value => String(value ?? "").normalize("NFKC").replace(/<[^>]*>/g,"")
  .replace(/&amp;/gi,"&").replace(/\s+/g," ").trim();
const plain = value => clean(value).toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
const approvedNames = [
  [/^Analytical Science division, National Physical Laboratory/i,"National Physical Laboratory"],
  [/^Materials chemistry group .*University of Cambridge/i,"University of Cambridge"],
  [/^University of Nebraska \(UNL\)(?: at)? Lincoln/i,"University of Nebraska-Lincoln"],
  [/^NSERC Sentinel-Bioactive Paper Network/i,"NSERC Sentinel-Bioactive Paper Network"],
  [/^Department (?:of )?Biotechnology.*(?:India|Ministry of Science and Technology)/i,"Department of Biotechnology, Ministry of Science and Technology, India"],
  [/^Department of Science and Technology.*(?:India|Ministry of Science and Technology)|^India Ministry of Science .* Department of Science and Technology/i,"Department of Science and Technology, Ministry of Science and Technology, India"],
  [/national research foundation (?:\(nrf\) )?of korea/i, "National Research Foundation of Korea"],
  [/ministry of science,?\s*ict,?\s*(?:&|and)\s*future planning|^msip$/i, "Ministry of Science, ICT and Future Planning"],
  [/ministry of science and (?:ict|itc)\b/i, "Ministry of Science and ICT, South Korea"],
  [/ministry of education,?\s*science,?\s*and technology|\bMEST\b/i, "Ministry of Education, Science and Technology"],
  [/^(?:korea )?ministry of education(?:\s*\(moe\))?$|Ministry of Education \(MOE\) and the Seoul/i, "Ministry of Education"],
  [/\bSeoul Metropolitan Government\b(?! Seoul National University)/i, "Seoul Metropolitan Government"],
  [/^(?:korea )?ministry of environment(?:\s*\(moe\)?)?(?:,? (?:of the )?republic of korea)?$/i, "Ministry of Environment"],
  [/^korea basic science institute/i, "Korea Basic Science Institute"],
  [/^rural development administration/i, "Rural Development Administration"],
  [/^hanyang university\b/i, "Hanyang University"],
  [/^(?:korean )?ministry of food and drug safety/i, "Ministry of Food and Drug Safety"],
  [/^korea (?:institute of )?energy technology evaluation and planning/i, "Korea Institute of Energy Technology Evaluation and Planning"],
  [/^korea institute of geoscience and mineral resources/i, "Korea Institute of Geoscience and Mineral Resources"],
  [/^korea meteorological administration|^the korea meteorological administration/i, "Korea Meteorological Administration"],
  [/^korea research foundation\.?$/i, "Korea Research Foundation"],
  [/^korean government ministry of trade, industry and energy/i, "Ministry of Trade, Industry and Energy"],
  [/^Korea Government Ministry of Knowledge Economy/i, "Ministry of Knowledge Economy"],
  [/^Trường Đại học VinUni$/i, "VinUniversity"],
  [/^university grants? commission|^ugc(?:,? (?:india|new delhi|government of india))?$/i, "University Grants Commission"],
  [/^(?:CSIR,? India|Council of Scientific (?:and|&) Industrial Research(?:, India)?(?: \(CSIR\), New Delhi, India)?)$/i, "Council of Scientific and Industrial Research, India"],
  [/^(?:Science and Engineering Research Board|SERB\b)|from the Science and Engineering Research Board/i, "Science and Engineering Research Board"],
  [/^National NSF China$|^(?:Foundation for Innovative Research Groups of the )?National Natural Science Foundation of China$/i,"National Natural Science Foundation of China"],
  [/^Pukyong National University Research Fund$/i,"Pukyong National University"],
  [/^R&D Cent(?:er|re) for Green Patrol Technologies/i,"R&D Center for Green Patrol Technologies"]
];
function institutions(list, openAlex) {
  const out = new Map();
  for (const entry of list || []) {
    const name = clean(openAlex ? entry.display_name : entry.name);
    if (!name || name.length > 220) continue;
    const matched = approvedNames.filter(([pattern]) => pattern.test(name));
    if (matched.length) {
      for (const [,canonical] of matched) out.set(plain(canonical),canonical);
      continue;
    }
    // Reject person names, unqualified acronyms, programmes and award text.
    if (/\b(?:program(?:me)?s?|projects?|scholarship|fellowship|scheme|award|initiative|grants? no|funded by|supported by|mission on|h2020|research funds for|scientific research fund for|fund for distinguished|under a)\b|\d{5,}|https?:|@/i.test(name)) continue;
    if (!/\b(?:university|univ|universiteit|universiti|foundation|fondo|college|academy|institute|laboratory|ministry|commission|infrastructure|government|center|centre|council|association|bureau|department|agency|trust|alliance|administration|authority|society|corporation|organization|board|organisation|fund|committee|network|federation|division|institut|fondation|universidad|université|instituto|ministerio|bakanlığı)\b|재단|대학교|연구원|연구소|과학기술정보통신부|교육부/i.test(name)) continue;
    if (/^(?:national research foundation(?: \(nrf\))?|government of (?:india|korea)|korean government|ministry of science|department of (?:civil|materials)|department of science and technology$)/i.test(name)
        && !/national research foundation (?:singapore|of korea)/i.test(name)) continue;
    const value = name.replace(/[,.\s]+$/,"");
    out.set(plain(value),value);
  }
  return [...out.values()];
}

function authorsOf(deposit,work) {
  const names = (deposit?.author || []).map(author => {
    const family = clean(author.family), given = clean(author.given);
    if (!family) return clean(author.name);
    if (!given) return family;
    if (plain(family)==="kim" && plain(given)==="kihyun") return "Ki-Hyun Kim";
    const initials = given.split(/[^\p{L}]+/u).filter(Boolean)
      .map(x => /^\p{Lu}{2,3}$/u.test(x) ? x : x[0].toUpperCase()).join("");
    const surname = /^[a-z]+$/.test(family) ? family[0].toUpperCase()+family.slice(1) : family;
    return [initials,surname].filter(Boolean).join(" ");
  });
  const byline = (work.authorships || []).map(a => clean(a.raw_author_name || a.author?.display_name)).filter(Boolean);
  return names.length && names.every(Boolean) && names.length >= byline.length ? names : byline;
}

export function publicationDetails(work, deposit, year) {
  const details = {};
  const b = work.biblio || {};
  const cr = deposit || {};
  const dates = ["published-print","published-online","published","issued"].map(key => cr[key]?.["date-parts"]?.[0]);
  const match = dates.find(d => d?.[0] === year && d[1] >= 1 && d[1] <= 12);
  const oa = work.publication_date || "";
  // A year-only deposit is often normalised to January 1st by the index.
  if (match) details.month = match[1];
  else if (oa.startsWith(year + "-") && !oa.endsWith("-01-01") && Number(oa.slice(5,7))>=1 && Number(oa.slice(5,7))<=12)
    details.month = Number(oa.slice(5,7));
  const pageRange = [clean(b.first_page), b.last_page !== b.first_page ? clean(b.last_page) : ""].filter(Boolean).join("–");
  const issns = [...new Set([...(cr["issn-type"] || []).map(t=>t.value), ...(cr.ISSN || [])]
    .map(clean).filter(id=>/^\d{4}-\d{3}[\dX]$/.test(id)))];
  if (issns.length) details.issns = issns;
  for (const [key, value] of Object.entries({volume:cr.volume || b.volume, issue:cr.issue || b.issue,
    pages:cr.page || cr["article-number"] || pageRange})) {
    if (clean(value)) details[key] = clean(value);
  }
  const authors = authorsOf(cr,work);
  if (authors.length) details.authors = authors;
  const direct = institutions(cr.funder, false);
  const names = direct.length ? direct : institutions(work.funders, true);
  if (names.length) {
    details.funders = names;
    details.funderSource = direct.length ? "Crossref" : "OpenAlex";
  }
  return details;
}

export async function crossrefRecords(dois, fetcher = fetch) {
  const result = new Map();
  const fields = "DOI,author,ISSN,issn-type,volume,issue,page,article-number,published-print,published-online,published,issued,funder";
  const ids = [...new Set(dois.filter(Boolean))];
  for (let i=0; i<ids.length; i+=30) {
    const batch = ids.slice(i,i+30);
    const url = new URL("https://api.crossref.org/works");
    url.search = new URLSearchParams({filter:batch.map(d => "doi:"+d).join(","),rows:String(batch.length),select:fields});
    try {
      const response = await fetcher(url,{headers:{Accept:"application/json"},redirect:"manual",signal:AbortSignal.timeout(18000)});
      if (!response.ok) { if (response.status===429) break; continue; }
      for (const rec of (await response.json()).message.items) {
        const id = rec.DOI?.toLowerCase();
        if (batch.includes(id)) result.set(id,rec);
      }
    } catch { /* OpenAlex data and the last successful deposit remain usable. */ }
  }
  return result;
}
