(() => {
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  let category="materials", picked="", year=0, limit=6;
  function mount(root,{papers,byNumber,lang}){
    const t=(ko,en)=>lang==="ko"?ko:en;
    const end=Number(new Intl.DateTimeFormat("en",{timeZone:"Asia/Seoul",year:"numeric"}).format(new Date()));
    const summary=window.AQMA_ANALYTICS.compute(papers,end);
    if(year<summary.from||year>end)year=0;
    const annual=new Map(summary.byYear.map(y=>[y.year,window.AQMA_ANALYTICS.compute(papers,y.year,y.year)]));
    const trends = new Map();
    function trendFor(group, id) {
      const key=group+"/"+id;
      if(!trends.has(key))trends.set(key,window.AQMA_ANNUAL_TRENDS.compute(annual,group,id,end));
      return trends.get(key);
    }
    const names={materials:t("소재","Materials"),targets:t("대상 물질과 용도","Targets and roles"),methods:t("연구 방법","Methods"),pairs:t("소재 × 처리 대상","Material × target")};
    const groupLabel=x=>lang==="ko"?x.ko:x.en;
    function pairs(s) {
      const out=[];
      const target=s.groups.targets.filter(x=>!["voc-monitoring","tobacco-smoke","co2-conversion"].includes(x.id));
      for(const material of s.groups.materials){
        const papers=new Set(material.numbers);
        for(const entry of target){
          const numbers=entry.numbers.filter(n=>papers.has(n));
          if(numbers.length)out.push({id:material.id+"--"+entry.id,ko:material.ko+" × "+entry.ko,en:material.en+" × "+entry.en,count:numbers.length,numbers});
        }
      }
      return out.sort((a,b)=>b.count-a.count||a.id.localeCompare(b.id));
    }
    function paint(){
      const scope=year?annual.get(year):summary;
      const all=category==="pairs"?pairs(scope):(scope.groups[category]||[]).slice().sort((a,b)=>b.count-a.count||groupLabel(a).localeCompare(groupLabel(b)));
      if(!all.some(a=>a.id===picked))picked="";
      const selection=all.find(a=>a.id===picked);
      const max=Math.max(1,...summary.byYear.map(y=>y.count));
      const rows=(category==="pairs"?all.slice(0,12):all).map(a=>({id:a.id,title:groupLabel(a),count:a.count,trend:trendFor(category,a.id)}));
      const featured=selection || all[0];
      const chart=featured ? window.AQMA_TREND_VIEW.chart(trendFor(category,featured.id),groupLabel(featured),lang) : "";
      const rankings=window.AQMA_TREND_VIEW.table(rows,summary.byYear.map(y=>y.year),year,picked,lang);
      const records=(selection?.numbers||[]).map(n=>byNumber.get(String(n))).filter(Boolean);
      const meaning=category==="pairs"?t("한 논문 제목에 소재와 처리 대상이 함께 나온 횟수입니다. 상위 12개 조합을 표시합니다.","Counts of titles naming both a material and a treatment target. The 12 most frequent pairs are shown."):
        category==="targets"?t("제거·포집, CO₂ 전환, 측정·노출을 제목에 명시된 역할에 따라 구분합니다.","Removal and capture, CO₂ conversion, and measurement or exposure are classified by the role stated in the title."):
        t("한 논문에서 같은 항목은 한 번 셉니다. 여러 항목에 해당할 수 있습니다.","A paper counts once per category and can appear in more than one category.");
      root.innerHTML=`<section class="annual-view" aria-label="${t("연도별 논문 수","Publications by year")}"><div class="annual-summary"><p>${t("최근 5개 연도","Five calendar years")}</p><h2>${summary.from}–${summary.to}</h2><strong>${summary.total}<small>${t("편"," papers")}</small></strong></div>
        <div class="annual-plot"><div class="annual-legend"><span>${t("연도별 논문 수","Publications by year")}</span><button data-stat-year="0" aria-pressed="${!year}">${t("5년 전체","All five years")}</button></div>
        <div class="annual-bars">${summary.byYear.map(y=>`<button data-stat-year="${y.year}" aria-pressed="${year===y.year}" aria-label="${y.year} · ${y.count}${t("편"," papers")}"><strong>${y.count}</strong><i style="height:${Math.max(2,Math.round(66*y.count/max))}px"></i><span>${y.year}</span></button>`).join("")}</div></div></section>
        <section class="insight-panel"><div class="insight-head"><h2>${t("제목으로 본 연구 동향","Research trends in titles")}</h2><span>${year||summary.from+"–"+summary.to} · ${scope.total}${t("편"," papers")}</span></div>
        <div class="insight-choice" role="group" aria-label="${t("통계 선택","Choose a statistic")}">${Object.entries(names).map(([id,label])=>`<button data-stat-group="${id}" aria-pressed="${id===category}">${label}</button>`).join("")}</div>
        <p class="insight-description">${meaning} ${t("항목을 선택하면 해당 논문을 볼 수 있습니다.","Select a category to see the papers.")}</p>
        <details class="trend-criteria"><summary>${t("5년 추세 계산 기준","How the five-year trend is calculated")}</summary><p>${t("다섯 해의 편수에 맞춘 직선의 기울기를 씁니다. 연간 +0.1편을 넘으면 증가, −0.1편보다 작으면 감소입니다. 그 사이에서 해마다 같으면 보합, 해마다 달라지면 등락으로 표시합니다. 현재 연도 편수는 집계 중이므로 추세도 잠정치입니다.","We fit a straight line to five annual counts. A slope above +0.1 papers/year is increasing and below −0.1 is decreasing. Within that range, identical counts are constant and varying counts are fluctuating. The current calendar year and its trend are provisional.")}</p></details>
        <div class="insight-split trend-layout"><div class="rank-table">${rankings}</div>
        <aside class="insight-detail" aria-label="${t("선택한 항목의 추세와 논문","Trend and papers for the selected category")}">${chart}${selection?`<h3 class="trend-papers-title">${t("해당 논문","Matching publications")}</h3><p>${year||summary.from+"–"+summary.to} · ${selection.count}${t("편"," papers")}</p>
          <ul class="drill-list">${records.slice(0,limit).map(p=>`<li><button data-pub="${esc(p.number)}" lang="en">${esc(p.title)}</button><small>${esc(p.year)} · ${esc(p.venue)} · No.${esc(p.number)}</small></li>`).join("")}</ul>${records.length>limit?`<button class="text-link" data-stat-more>${t("논문 더 보기","Show more papers")}</button>`:""}`:
          `<h3 class="trend-papers-title">${t("집계 기준","About these counts")}</h3><p>${t("종설을 포함합니다. 논문 제목에 나온 소재와 연구 대상을 집계하고, 동일 DOI의 중복과 철회 논문을 제외합니다.","Counts use the materials and research targets named in paper titles, including reviews. Duplicate DOIs and retracted papers are excluded.")}</p><small>${t("전체 기간 제외","Excluded across the five years")} · ${t("철회","Retracted")} ${summary.excludedRetracted} · ${t("중복","Duplicates")} ${summary.excludedDuplicates}</small>`}</aside></div></section>`;
    }
    function onClick(e){
      const b=e.target.closest("button") || e.target.closest("[data-stat-row]")?.querySelector("[data-stat-item]");
      if(!b||!root.contains(b))return;
      let focus;
      if(b.hasAttribute("data-stat-year")){year=Number(b.dataset.statYear);picked="";focus="[data-stat-year='"+year+"']";}
      else if(b.hasAttribute("data-stat-group")){category=b.dataset.statGroup;picked="";focus="[data-stat-group='"+category+"']";}
      else if(b.hasAttribute("data-stat-item")){picked=b.dataset.statItem;focus="[data-stat-item='"+picked+"']";}
      else if(b.hasAttribute("data-stat-more")){limit+=8;paint();root.querySelector(".drill-list li:nth-child("+Math.max(1,limit-7)+") button")?.focus({preventScroll:true});return;}
      else return;
      limit=6;paint();root.querySelector(focus)?.focus({preventScroll:true});
      if(b.hasAttribute("data-stat-item")&&matchMedia("(max-width:1000px)").matches)root.querySelector(".insight-detail").scrollIntoView({block:"start"});
    }
    root.addEventListener("click",onClick);paint();
    return ()=>root.removeEventListener("click",onClick);
  }
  window.AQMA_INSIGHTS={mount};
})();
