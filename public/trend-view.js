(() => {
  "use strict";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const labels = {
    up:["증가","Increasing"], down:["감소","Decreasing"], flat:["보합","Constant"],
    mixed:["등락","Fluctuating"], none:["일치 없음","No matches"], unavailable:["자료 부족","Insufficient data"]
  };
  const direction=(value,ko)=>labels[value][ko?0:1];
  const signed=(value,digits=1)=>value==null?"—":(value>0?"+":value<0?"−":"")+Math.abs(value).toFixed(digits);
  function chart(data, title, lang) {
    const ko=lang==="ko", max=Math.max(1,...data.points.map(p=>p.count ?? 0));
    const bars=data.points.map(p=>{
      const count=p.count==null?"—":p.count;
      const pct=p.percent==null?"—":p.percent.toFixed(1)+"%";
      const accessible=ko?`${p.year}년 ${count}편, 연도 내 비중 ${pct}`:`${p.year}: ${count} papers, ${pct} of that year`;
      return `<li aria-label="${esc(accessible)}"><span class="trend-bar-box"><i style="height:${100*(p.count||0)/max}%"></i></span><strong>${count}</strong><span>${p.year}${p.provisional?"*":""}</span><small>${pct}</small></li>`;
    }).join("");
    const slope=data.countSlope==null?"":`<span>${signed(data.countSlope)} ${ko?"편/년":"papers/year"}</span>`;
    return `<div class="trend-chart"><p class="trend-chart-name">${ko?"연도별 변화":"Annual change"}</p><h3>${esc(title)}</h3>
      <p class="trend-chart-result"><strong data-direction="${data.direction}">${direction(data.direction,ko)}</strong>${slope}</p>
      <ol class="trend-bars" aria-label="${ko?"연도별 편수와 전체 논문 중 비중":"Yearly counts and share of publications"}">${bars}</ol>
      <p class="trend-chart-note">${ko?"막대는 논문 수, %는 해당 연도 전체 논문 중 비중입니다.":"Bars show paper counts. Percentages show the share of that year’s publications."}</p>
      ${data.percentSlope==null?"":`<p class="trend-chart-share">${ko?"연도 내 비중 추세":"Trend in annual share"} <b>${signed(data.percentSlope)} ${ko?"%p/년":"pp/year"}</b></p>`}
      </div>`;
  }
  function table(rows, years, selectedYear, selectedId, lang) {
    if(!rows.length)return `<p>${lang==="ko"?"해당 기간에 일치하는 조합이 없습니다.":"No pairs were identified for this period."}</p>`;
    const ko=lang==="ko";
    const body=rows.map(row=>{
      const {id,title,count,trend}=row, total=trend.points.reduce((sum,p)=>sum+(p.count||0),0);
      const cells=trend.points.map(p=>`<td class="${p.year===selectedYear?"trend-year-active":""}">${p.count==null?"—":p.count}</td>`).join("");
      return `<tr data-stat-row="${esc(id)}" class="${id===selectedId?"trend-row-active":""}"><th scope="row"><button data-stat-item="${esc(id)}" aria-pressed="${id===selectedId}" aria-label="${esc(title+" "+count)}">${esc(title)}</button></th>${cells}<td class="trend-total">${total}</td><td class="trend-direction" data-direction="${trend.direction}">${direction(trend.direction,ko)}</td></tr>`;
    }).join("");
    return `<div class="trend-table-scroll" role="region" aria-label="${ko?"연도별 논문 수 비교":"Compare annual publications"}" tabindex="0"><table class="trend-table"><caption class="sr-only">${ko?"항목별 연도별 논문 수, 5년 합계와 추세":"Annual paper counts, five-year totals and trends by category"}</caption><thead><tr><th scope="col">${ko?"항목":"Category"}</th>${years.map(y=>`<th scope="col" class="${y===selectedYear?"trend-year-active":""}">${y}</th>`).join("")}<th scope="col">${ko?"합계":"Total"}</th><th scope="col">${ko?"5년 추세":"5-year trend"}</th></tr></thead><tbody>${body}</tbody></table></div>`;
  }
  window.AQMA_TREND_VIEW={chart,table};
})();
