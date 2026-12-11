(() => {
  const escape = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const actionNames = {
    adsorption:["기공 속 흡착","Pore adsorption"],reactive:["반응성 흡착 → 촉매 산화","Reactive adsorption → catalytic oxidation"],photo:["광촉매 산화","Photocatalytic oxidation"],
    thermal:["열촉매 산화","Thermocatalytic oxidation"],methanation:["CO₂ 메탄화","CO₂ methanation"],co2rr:["CO₂ 전기환원","Electrochemical CO₂ reduction"]
  };
  const actions={materials:["adsorption","photo"],adsorption:["reactive","thermal"],photo:["photo","co2rr"],
    thermal:["thermal","methanation"],carbon:["adsorption","co2rr","methanation"]};
  function view({selected,lang,topics,methods,byNumber}) {
    const t=(a,b)=>lang==="ko"?a:b;
    const txt=v=>escape(typeof v==="string"?v:v?.[lang] || v?.en);
    const topic=topics.find(x=>x.id===selected);
    const title=topic?topic.title:{ko:"공통 연구 방법",en:"Methods across research areas"};
    const paperList=(items)=>{
      const found=[...new Set((items || []).map(x=>String(x.number)))].map(num=>byNumber.get(num)).filter(Boolean);
      return found.length ? `<section class="topic-papers"><h3>${t("관련 연구실 논문","Related lab publications")}</h3><ul>${found.map(p=>`<li><button data-pub="${escape(p.number)}" lang="en">${escape(p.title)}</button><small>${escape(p.year)} · ${escape(p.venue)} · No.${escape(p.number)}</small></li>`).join("")}</ul></section>` : "";
    };
    const branches=items=>`<div class="branch-list">${(items || []).map(b=>`<section><h3>${txt(b.title)}</h3><p>${txt(b.body)}</p></section>`).join("")}</div>`;
    const figure=id=>{
      const original=window.AQMA_RESEARCH?.find(item=>item.id===id);
      if(!original?.image || !["materials","adsorption","sensing"].includes(id))return "";
      return `<details class="original-figure"><summary>${t("연구실 실험 도해","Laboratory diagram")}</summary><figure><img src="./${escape(original.image)}" alt="${txt(original.alt)}" loading="lazy"></figure></details>`;
    };
    if(!topic) return `<h2>${txt(title)}</h2><p class="lead">${t("어떤 소재가 작동하는지 측정하고, 그 이유를 계산과 데이터로 살핍니다.","We measure how a material performs and use calculations and data to understand why.")}</p><div class="methods-stack">${methods.map(m=>`<section><h3>${txt(m.title)}</h3><p>${txt(m.body || m.short)}</p>${branches(m.branches)}${figure(m.id)}${paperList(m.papers)}</section>`).join("")}</div>`;
    const launch=actions[topic.id] || [topic.sim || "adsorption"];
    return `<h2>${txt(title)}</h2><p class="lead">${txt(topic.short)}</p><p class="research-intro">${txt(topic.body)}</p>
      ${branches(topic.branches)}
      <section class="science-launch"><canvas aria-hidden="true" data-poster="${escape(topic.id)}"></canvas><h3>${t("3D 반응 시뮬레이션","3D reaction simulations")}</h3>
      <div class="launch-links">${launch.map(id=>`<button data-simulation="${id}" data-sim-topic="${topic.id}">${t(...actionNames[id])}</button>`).join("")}</div></section>
      ${figure(topic.id)}${paperList(topic.papers)}`;
  }
  function render({selected,lang,topics,methods,byNumber}) {
    const t=(a,b)=>lang==="ko"?a:b;
    const active=topics.some(p=>p.id===selected)||selected==="sensing"?selected:topics[0].id;
    const nav=topics.map(a=>[a.id,a.title[lang]]).concat([["sensing",t("공통 연구 방법","Shared methods")]]);
    return `<div class="wrap page"><header class="page-top"><h1>${t("연구 분야","Research areas")}</h1><p>${t("기공과 표면의 설계에서 오염물질 제거, 탄소 포집과 전환까지 연구합니다.","Our research connects pore and surface design with pollutant removal, carbon capture and conversion.")}</p></header>
      <div class="research-switch"><nav class="research-nav" aria-label="${t("연구 분야 선택","Select a research area")}">${nav.map(([id,label])=>`<a href="#/research/${id}" data-research-choice="${id}" class="${id==="sensing"?"method-choice":""}" ${active===id?'aria-current="page"':""}>${escape(label)}</a>`).join("")}</nav>
      <article class="research-panel" tabindex="-1" id="research-panel">${view({selected:active,lang,topics,methods,byNumber})}</article></div></div>`;
  }
  function poster(canvas){
    if(!canvas)return;
    const ctx=canvas.getContext("2d"),w=canvas.clientWidth,h=canvas.clientHeight;
    if(!ctx||!w||!h)return;
    const ratio=Math.min(2,devicePixelRatio || 1);canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);ctx.scale(ratio,ratio);
    const type=canvas.dataset.poster, rows=type==="carbon"?3:4,cols=6;
    const points=[];
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)points.push([w*(.12+i*.145+j*.025),h*(.16+j*.21+Math.sin(i*1.6)*.075)]);
    ctx.lineWidth=1.15;
    for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
      if (j!==i+rows && !(j===i+1 && j%rows) && !(type==="photo" && j===i+rows+1))continue;
      ctx.strokeStyle="#9c83ce";ctx.beginPath();ctx.moveTo(...points[i]);ctx.lineTo(...points[j]);ctx.stroke();
    }
    points.forEach(([a,b],i)=>{ctx.fillStyle=(i%5===1&&type==="thermal")?"#f2b983":i%3?"#ad94d5":"#ccff00";ctx.beginPath();ctx.arc(a,b,i%3?2.7:4,0,Math.PI*2);ctx.fill()});
  }
  window.AQMA_EXPLORER={render,view,poster};
})();
