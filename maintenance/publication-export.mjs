import {zipSync, strToU8} from "fflate";

// This writer runs in the browser. No bylines, search terms or site credentials
// are sent to a third party. Values are numbers or inline strings, never formulas.
const ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const rels = "http://schemas.openxmlformats.org/package/2006/relationships";
const type = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
const xml = value => String(value ?? "").replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,"")
  .replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const txt = value => '<t xml:space="preserve">' + xml(String(value).replace(/_x[0-9a-f]{4}_/gi, token => "_x005F_"+token.slice(1))) + '</t>';
const pack = data => strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+data);
const widths = [12,15,64,46,34,18,11,11,23,21,15,18,42,46,29];
const col = i => String.fromCharCode(66+i);
const cell = (ref,v,s=0) => {
  const start = '<c r="'+ref+'" s="'+s+'"';
  if (v==null || v==="") return start+'/>';
  if (Number.isFinite(v)) return start+'><v>'+v+'</v></c>';
  return start+' t="inlineStr"><is>'+txt(v)+'</is></c>';
};
function byline(ref, authors) {
  const run = (v,bold=false) => '<r><rPr><rFont val="Helvetica Neue"/>'+(bold?'<b/>':'')+'<sz val="10"/></rPr>'+txt(v)+'</r>';
  return '<c r="'+ref+'" s="1" t="inlineStr"><is>'+run('('+authors.length+') ')+run(authors[0],true)+
    (authors.length>1?run(', '+authors.slice(1).join(', ')):'')+'</is></c>';
}
function styles() {
  const font = (color,attributes="",size=10) => '<font>'+attributes+'<sz val="'+size+'"/><color rgb="FF'+color+'"/><name val="Helvetica Neue"/></font>';
  const fonts = [font("272531"),font("FFFFFF","<b/>"),font("332456","<b/>",14),font("5F596E"),font("5234A4","<u/>"),font("8C510D")];
  const formats = [
    [0,0,0,0,"center"], [0,0,0,0,"left"], [1,2,0,0,"center"], [2,0,1,0,"left"],
    [3,0,0,0,"left"], [0,0,0,164,"center"], [0,0,0,165,"right"], [0,0,0,2,"right"],
    [4,0,0,0,"left"], [5,0,0,0,"center"], [0,0,0,166,"center"], [4,0,0,0,"center"]
  ];
  return '<styleSheet xmlns="'+ns+'"><numFmts count="3"><numFmt numFmtId="164" formatCode="yy&quot;.&quot;mm"/>'+
    '<numFmt numFmtId="165" formatCode="0.0"/><numFmt numFmtId="166" formatCode="&quot;No.&quot;0"/></numFmts>'+
    '<fonts count="'+fonts.length+'">'+fonts.join("")+'</fonts><fills count="3"><fill><patternFill patternType="none"/></fill>'+
    '<fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF44316C"/><bgColor indexed="64"/></patternFill></fill></fills>'+
    '<borders count="2"><border/><border><bottom style="thin"><color rgb="FF8266C3"/></bottom></border></borders>'+
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
    '<cellXfs count="'+formats.length+'">'+formats.map(([f,bg,b,num,align],i)=>
      '<xf xfId="0" fontId="'+f+'" fillId="'+bg+'" borderId="'+b+'" numFmtId="'+num+'" applyFont="1" applyFill="1" applyBorder="1" applyNumberFormat="1" applyAlignment="1">'+
      '<alignment horizontal="'+align+'" vertical="center" wrapText="'+(i===3?0:1)+'"/></xf>').join("")+
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
}

function doiOf(value) {
  let raw = String(value || "").trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,"").replace(/^doi:\s*/i,"");
  try {raw = decodeURIComponent(raw);} catch {return "";}
  return /^10\.\d{4,9}\/\S+$/i.test(raw) ? raw.toLowerCase() : "";
}
function record(p, updates, details, metrics) {
  const current=updates.details?.[p.number], base=details.papers[p.number] || {};
  const doi=doiOf(p.doi || p.url) || (!base.year && base.doi) || "";
  const seed=base.year && (base.year!==p.year || base.doi!==doi) ? {} : base;
  const d = current && current.year===p.year && current.doi===doi ? {...seed,...current} : seed;
  const metric=metrics(p);
  const ids=[...new Set([...(d.issns||[]),p.issn,...(p.issns||[]),...metric.keys].filter(k=>/^\d{4}-\d{3}[\dX]$/.test(k)))];
  const index=ids.map(k=>details.indexes[k]).find(Boolean);
  const authors = d.authors?.length ? d.authors : String(p.authors).split(/\s*(?:,|;|\s+and\s+|\s+&\s+)\s*/).filter(Boolean);
  const date=p.published || updates.dates?.[p.number] || "";
  const month=d.month || (date.startsWith(p.year+"-") && !date.endsWith("-01-01") ? Number(date.slice(5,7)) : 0);
  return {p,doi,month,authors,metric,ids,index,d};
}

// A conservative width estimate keeps wrapped bylines and funding text legible.
function lineCount(value,width) {
  const limit=(width-2)*0.90;
  let lines=1, used=0;
  for (const word of String(value||"").split(/(\s+)/)) {
    if (word.includes("\n")) {lines++; used=0;continue;}
    const len=Array.from(word).reduce((n,c)=>n+(c.charCodeAt(0)>0x2ff?1.85:/[WM%]/.test(c)?1.45:1),0);
    if(used && used+len>limit) {lines++;used=0;}
    used+=len;
    while(used>limit) {lines++;used-=limit;}
  }
  return lines;
}
function relationships(list) {
  return '<Relationships xmlns="'+rels+'">'+list.map(([kind,target],i)=>
    '<Relationship Id="rId'+(i+1)+'" Type="'+office+'/'+kind+'" Target="'+xml(target)+'"'+(kind==="hyperlink"?' TargetMode="External"':'')+'/>').join("")+'</Relationships>';
}
function worksheet(year, records, ko, details, duplicates) {
  const t=(kr,en)=>ko?kr:en;
  const check=t("확인 필요","Unverified");
  const refs=[], links=[];
  function link(ref, target) {
    refs.push(["hyperlink",target]);
    links.push('<hyperlink ref="'+ref+'" r:id="rId'+refs.length+'"/>');
  }
  const first=records[0], metricYear=first.metric.year;
  const fields=[t("번호","No."),t("게재연월","Year.Month"),t("논문 제목","Title"),t("저자 (인원)","Authors (count)"),t("저널명","Journal"),"ISSN",
    t("권","Vol."),t("호","Issue"),t("페이지 / 논문번호","Pages / Article No."),t("WoS 색인","WoS index")+" ("+details.edition+")",
    "IF ("+metricYear+")","mrnIF ("+metricYear+")","DOI",t("사사 지원기관","Funding organisations"),t("비고","Notes")];
  const title="AQMA Lab   /   "+year+t("년 논문   ·   "+records.length+"편"," publications   ·   "+records.length);
  const note=t("색인은 "+details.edition+"년 목록 기준입니다. 지원기관은 공개된 서지정보에서 확인한 명칭입니다.",
    "Index coverage uses the "+details.edition+" list. Funders come from public metadata.");
  const rows=[
    '<row r="2" ht="25" customHeight="1">'+widths.map((_,i)=>cell(col(i)+"2",i?"":title,3)).join("")+'</row>',
    '<row r="3" ht="28" customHeight="1">'+cell("B3",String(year),4)+cell("C3",note,4)+'</row>',
    '<row r="5" ht="32" customHeight="1">'+fields.map((label,i)=>cell(col(i)+"5",label,2)).join("")+'</row>'
  ];
  for(const [i,r] of records.entries()) {
    const row=i+6,{p,doi,month,authors,ids,index,d,metric}=r;
    const when=month ? Date.UTC(year,month-1,1)/86400000+25569 : String(year);
    const notes = [];
    if (p.status==="retracted") notes.push(t("게재 철회","Retracted"));
    if (doi && duplicates.has(doi)) notes.push(t("동일 DOI","Same DOI")+" · "+duplicates.get(doi).filter(n=>n!==p.number).map(n=>"No."+n).join(", "));
    if (!month) notes.push(t("게재월 미확인","Month unknown"));
    if (d.funderSource) notes.push(t("지원기관 출처 ","Funder source ")+d.funderSource);
    const issn=(d.issns?.length ? d.issns : ids).join("\n");
    const funded=d.funders?.length ? d.funders.join("; ") : check;
    const entries=[Number(p.number),when,p.title,authors.join(", ")+" (000)",p.venue,issn||check,d.volume,d.issue,d.pages,
      index?.[0] || check,metric.row?.jif,metric.row?.mrn,doi,funded,notes.join("\n")];
    const formats=[10,month?5:9,1,1,1,0,0,0,0,index?11:9,6,7,doi?8:0,d.funders?.length?1:9,4];
    if(index) link("K"+row,details.reference+"#page="+index[1]);
    if(doi) link("N"+row,"https://doi.org/"+doi.split("/").map(encodeURIComponent).join("/"));
    const height=Math.min(408,Math.max(34,Math.max(...entries.map((v,j)=>lineCount(v,widths[j])))*15+7));
    rows.push('<row r="'+row+'" ht="'+height+'" customHeight="1">'+entries.map((v,j)=>
      j===3?byline("E"+row,authors):cell(col(j)+row,v,formats[j])).join("")+'</row>');
  }
  const range="B5:P"+(records.length+5);
  const sheet='<worksheet xmlns="'+ns+'" xmlns:r="'+office+'"><dimension ref="B2:P'+(records.length+5)+'"/>'+
    '<sheetViews><sheetView workbookViewId="0" showGridLines="1" zoomScale="85"><pane xSplit="3" ySplit="5" topLeftCell="D6" activePane="bottomRight" state="frozen"/>'+
    '<selection pane="bottomRight" activeCell="D6" sqref="D6"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="14"/>'+
    '<cols><col min="1" max="1" width="2" customWidth="1"/>'+widths.map((w,i)=>'<col min="'+(i+2)+'" max="'+(i+2)+'" width="'+w+'" customWidth="1"/>').join("")+
    '</cols><sheetData>'+rows.join("")+'</sheetData><autoFilter ref="'+range+'"/><mergeCells count="2"><mergeCell ref="B2:E2"/><mergeCell ref="C3:F3"/></mergeCells>'+
    (links.length?'<hyperlinks>'+links.join("")+'</hyperlinks>':'')+'</worksheet>';
  return {sheet,refs};
}
export function workbook(papers, lang, updates, details, metrics) {
  if (!papers.length || !details?.indexes || !details?.papers) throw new Error("Missing export data");
  const grouped=new Map(), counts=new Map(), files={};
  const archive=(globalThis.AQMA_PUBLICATIONS || []).concat(updates.papers || []);
  for (const p of archive.length ? archive : papers) {
    const doi=doiOf(p.doi || p.url) || details.papers[p.number]?.doi;
    if (doi) counts.set(doi,[...counts.get(doi)||[],p.number]);
  }
  const duplicates=new Map([...counts].filter(([,ids])=>ids.length>1));
  for(const p of papers) {
    if (!Number.isInteger(p.year) || p.year<1900 || p.year>9999) throw new Error("Invalid publication year");
    if (!grouped.has(p.year)) grouped.set(p.year,[]);
    grouped.get(p.year).push(record(p,updates,details,metrics));
  }
  const years=[...grouped.keys()].sort((a,b)=>b-a);
  const types=[["workbook.xml","sheet.main"],["styles.xml","styles"]];
  const workbookRels=[];
  const sheets=years.map((year,i)=>{
    const file="worksheets/sheet"+(i+1)+".xml";
    const {sheet,refs}=worksheet(year,grouped.get(year),lang==="ko",details,duplicates);
    files["xl/"+file]=pack(sheet);
    if (refs.length) files["xl/worksheets/_rels/sheet"+(i+1)+".xml.rels"]=pack(relationships(refs));
    types.push([file,"worksheet"]);
    workbookRels.push(["worksheet",file]);
    return '<sheet name="'+year+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>';
  });
  workbookRels.push(["styles","styles.xml"]);
  files["[Content_Types].xml"]=pack('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+
    types.map(([file,kind])=>'<Override PartName="/xl/'+file+'" ContentType="'+type+kind+'+xml"/>').join("")+'</Types>');
  files["_rels/.rels"]=pack(relationships([["officeDocument","xl/workbook.xml"]]));
  files["xl/workbook.xml"]=pack('<workbook xmlns="'+ns+'" xmlns:r="'+office+'"><bookViews><workbookView activeTab="0"/></bookViews><sheets>'+sheets.join("")+'</sheets></workbook>');
  files["xl/_rels/workbook.xml.rels"]=pack(relationships(workbookRels));
  files["xl/styles.xml"]=pack(styles());
  return zipSync(files,{level:5});
}

export function download(papers,lang,updates,details,metrics) {
  const bytes=workbook(papers,lang,updates,details,metrics);
  const url=URL.createObjectURL(new Blob([bytes],{type:type+"sheet"}));
  const anchor=document.createElement("a");
  anchor.href=url;
  const years=papers.map(p=>p.year), from=Math.min(...years), to=Math.max(...years);
  anchor.download="AQMA_"+(lang==="ko"?"논문":"Publications")+"_"+(from===to?to:from+"-"+to)+"_"+papers.length+".xlsx";
  document.body.append(anchor);
  try {anchor.click();} finally {anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
}
