(() => {
  "use strict";
  const names = {
    photo: {ko:"광촉매", en:"Photocatalysis", material:["TiO₂ 이종접합체","TiO₂ heterojunction"], detail:["서로 다른 반도체가 만나는 면에서 빛이 만든 전자와 정공의 이동을 살핍니다. 이 전하로 공기 중 오염물질을 산화하거나 CO₂를 환원할 수 있습니다.","At the interface between two semiconductors, light creates charges that can oxidise airborne pollutants or drive CO₂ reduction."]},
    adsorption: {ko:"반응성 흡착과 산화", en:"Reactive adsorption", material:["다공성 활성탄","Porous activated carbon"], detail:["활성탄의 좁은 기공은 기체 분자가 머무를 표면을 제공합니다. 금속산화물과 결합한 소재에서 포름알데히드와 톨루엔이 붙잡히고 산화되는 과정을 비교합니다.","The pores in activated carbon provide sites for gas molecules to bind. We study capture and oxidation of formaldehyde and toluene on carbon–oxide materials."]},
    materials: {ko:"다공성 기능성 소재", en:"Porous materials", material:["금속–유기 골격체","Metal–organic framework"], detail:["금속 이온과 유기 연결체가 만나 빈 공간이 이어진 골격을 형성합니다. 기공의 크기와 표면 화학을 바꾸어 공기 중 어떤 분자를 선택적으로 붙잡는지 조사합니다.","Metal ions and organic linkers form a framework of connected pores. We tune their size and chemistry to study which airborne molecules they retain."]},
    carbon: {ko:"탄소 포집과 전환", en:"Carbon capture & use", material:["층상 다공성 골격","Layered porous framework"], detail:["층상 골격의 빈 공간은 CO₂가 머무를 수 있는 기공의 한 예입니다. 포집한 탄소를 저장하거나 전기·빛·수소를 이용해 CO와 메탄으로 바꾸는 경로를 연구합니다.","A layered framework illustrates the pores that can host CO₂. We study capture, storage and routes that use electricity, light or hydrogen to convert CO₂ into CO or methane."]},
    thermal: {ko:"열촉매와 줄 가열", en:"Thermal catalysis", material:["금속 담지 촉매","Supported metal catalyst"], detail:["산화물 지지체 위의 금속 입자가 반응 자리를 제공합니다. 온도에 따른 유기물 산화를 살피고, 전류로 촉매를 가열하는 줄 가열 실험 장치를 구축하고 있습니다.","Metal particles on an oxide support supply reaction sites. We measure how temperature affects oxidation and are building a Joule-heating rig to heat the catalyst electrically."]}
  };
  const links = [["photo","materials"],["photo","adsorption"],["photo","carbon"],["photo","thermal"],["materials","adsorption"],["adsorption","carbon"],["carbon","thermal"]];
  const escape = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const bilingual = (value,lang) => value[lang === "ko" ? 0 : 1];
  const gridIcon = '<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><rect x="2" y="2" width="5" height="5"/><rect x="11" y="2" width="5" height="5"/><rect x="2" y="11" width="5" height="5"/><rect x="11" y="11" width="5" height="5"/></svg>';

  function markup({lang,report}) {
    const ko=lang==="ko";
    const units = count => ko ? count+"편" : count+(count===1?" paper":" papers");
    const nodes=report.topics.map((topic,slot)=>{
      const name=names[topic.id], label=name[lang], material=bilingual(name.material,lang);
      const scale=1.19-.0475*((topic.rank || 5)-1);
      return `<button type="button" class="atlas-node atlas-slot-${slot}" style="--rank-scale:${scale.toFixed(4)}" data-atlas-node="${topic.id}" aria-controls="atlas-detail" aria-expanded="false" aria-label="${escape(label+" · "+material+" · "+units(topic.count))}">
        <span class="atlas-portrait"><img src="./assets/atlas/${topic.id}.webp" alt="" decoding="async" ${slot===0?'fetchpriority="high"':""}></span>
        <span class="atlas-caption"><span class="atlas-node-title">${escape(label)}</span><span class="atlas-node-meta">${escape(material)}<span aria-hidden="true"> / </span>${units(topic.count)}</span><small class="atlas-illustration-note">${ko?"소재 구조 개념도":"Illustrative structure"}</small></span></button>`;
    }).join("");
    return `<section class="material-atlas" aria-labelledby="home-title">
      <div class="atlas-shell">
        <header class="atlas-head"><div><p class="atlas-affiliation">${ko?"한양대학교 건설환경공학과":"Hanyang University · Civil & Environmental Engineering"}</p>
        <h1 id="home-title">${ko?"연구 소재 지도":"Research materials atlas"}</h1></div>
        <p class="atlas-intro">${ko?"기공에서 표면 반응까지, 다섯 가지 소재로 연구실을 탐색하세요.":"Explore the lab through five materials, from pore structures to surface reactions."}</p></header>
        <div class="atlas-board" role="group" aria-label="${ko?"연구 소재 지도":"Research materials atlas"}">
          <canvas class="atlas-wires" aria-hidden="true"></canvas>
          <div class="atlas-nodes">${nodes}</div>
          <section class="atlas-detail" id="atlas-detail" aria-labelledby="atlas-detail-title" hidden></section>
        </div>
        <div class="atlas-foot"><p class="atlas-key"><span class="atlas-ticks" aria-hidden="true"><i></i><i></i><i></i></span><span>${ko?"크기는 분야별 논문 빈도순":"Size follows each topic’s publication rank"}<small>${report.from}–${report.to} · ${ko?"논문 제목 "+report.total+"편 기준":report.total+" publication titles"}</small></span></p>
          <nav class="atlas-shortcuts" aria-label="${ko?"논문 탐색":"Explore publications"}"><a href="#/publications/insights">${ko?"논문 통계":"Research trends"}</a><a href="#/publications">${ko?"논문 아카이브":"Publications"}</a></nav>
        </div>
      </div></section>`;
  }

  function mount(root,{lang,topics,report,selected,onSelect}) {
    const ko=lang==="ko", board=root.querySelector(".atlas-board"), panel=root.querySelector(".atlas-detail");
    const nodes=[...root.querySelectorAll("[data-atlas-node]")], byId=new Map(nodes.map(n=>[n.dataset.atlasNode,n]));
    const canvas=board.querySelector("canvas"), context=canvas.getContext("2d");
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    const pointer=matchMedia("(hover: hover) and (pointer: fine)");
    let active="",hover="",handle=0,dx=0,dy=0,disposed=false,redrawUntil=0;
    function detail(topic) {
      const model=names[topic.id], row=report.topics.find(x=>x.id===topic.id);
      const label=escape(topic.title[lang]), img=bilingual(model.material,lang);
      const switches=report.topics.filter(x=>x.id!==topic.id).map(x=>`<button type="button" data-atlas-switch="${x.id}">${escape(names[x.id][lang])}</button>`).join("");
      return `<button class="atlas-back" type="button" data-atlas-back>${gridIcon}${ko?"전체 소재 지도":"All materials"}</button>
        <p class="atlas-material-name">${escape(img)}</p><h2 id="atlas-detail-title" tabindex="-1">${label}</h2>
        <p class="atlas-detail-copy">${escape(bilingual(model.detail,lang))}</p>
        <p class="atlas-detail-meta">${report.from}–${report.to} · ${ko?"분야 관련 논문 "+row.count+"편":row.count+" papers in this topic"}</p>
        <button type="button" class="atlas-sim" data-simulation="${topic.sim}" data-sim-topic="${topic.id}">${ko?"3D 반응 시뮬레이션":"3D reaction simulation"}</button>
        <div class="atlas-related"><span>${ko?"다른 소재":"Other materials"}</span><div>${switches}</div></div>`;
    }
    function draw(){
      if(!context||disposed) return;
      const box=board.getBoundingClientRect(), w=box.width,h=box.height;
      if(!w||!h)return;
      const dpr=Math.min(2,devicePixelRatio||1);
      const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
      if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
      context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,w,h);
      if(active)return;
      const pts={};
      for (const node of nodes){
        const b=node.querySelector(".atlas-portrait").getBoundingClientRect();
        pts[node.dataset.atlasNode]={x:b.left+b.width/2-box.left,y:b.top+b.height*.5-box.top};
      }
      for(const [i,[a,b]] of links.entries()){
        const p=pts[a],q=pts[b];if(!p||!q) continue;
        const hot=hover===a||hover===b;
        context.beginPath();context.moveTo(p.x,p.y);
        const m={x:p.x+(q.x-p.x)*.55, y:p.y+(q.y-p.y)*.55+(i%2===0?1:-1)*Math.min(20,h*.08)};
        context.lineTo(m.x,m.y);context.lineTo(q.x,q.y);context.setLineDash(i<4?[]:[2,5]);
        context.strokeStyle=hot?"rgba(124,58,237,.72)":i<4?"rgba(48,38,72,.28)":"rgba(91,67,131,.34)";
        context.lineWidth=hot?1.3:.85;context.stroke();context.setLineDash([]);
        context.beginPath();context.arc(m.x,m.y,hot?3.1:2,0,2*Math.PI);
        context.fillStyle=hot?"#7c3aed":"#aa97cb";context.fill();
      }
    }
    function schedule(){
      if(handle||disposed)return;
      handle=requestAnimationFrame(now=>{
        handle=0;draw();
        if(now<redrawUntil)schedule();
      });
    }
    function drift(x,y){root.style.setProperty("--atlas-dx",x+"px");root.style.setProperty("--atlas-dy",y+"px");}
    function choose(id,focus){
      const topic=topics.find(x=>x.id===id), previous=active;
      active=topic?topic.id:"";hover="";drift(0,0);
      root.classList.toggle("atlas-focused",Boolean(active));
      nodes.forEach(n=>{
        const isActive=n.dataset.atlasNode===active;
        n.classList.toggle("atlas-chosen",isActive);
        n.setAttribute("aria-expanded",String(isActive));
        n.inert=Boolean(active)&&!isActive;
      });
      panel.hidden=!active;
      if(active){panel.innerHTML=detail(topic);if(focus)panel.querySelector("h2").focus({preventScroll:true});}
      else{panel.replaceChildren();if(focus)byId.get(previous)?.focus({preventScroll:true});}
      redrawUntil=previous&&!active&&!motion.matches?performance.now()+650:0;
      onSelect(active);schedule();
    }
    function click(e){
      const n=e.target.closest("[data-atlas-node], [data-atlas-switch], [data-atlas-back]");
      if(!n || !root.contains(n))return;
      if(n.hasAttribute("data-atlas-back"))choose("",true);
      else {const id=n.dataset.atlasSwitch || n.dataset.atlasNode;choose(id===active?"":id,true);}
    }
    function key(e){if(e.key==="Escape"&&active&&!document.querySelector("dialog[open]")){e.preventDefault();choose("",true);}}
    function move(e){
      if(active||motion.matches||!pointer.matches)return;
      const b=board.getBoundingClientRect();
      dx=((e.clientX-b.left)/b.width-.5)*7;dy=((e.clientY-b.top)/b.height-.5)*6;
      drift(dx,dy);
      const id=e.target.closest("[data-atlas-node]")?.dataset.atlasNode || "";
      if(id!==hover){hover=id;schedule();}
    }
    function leave(){drift(0,0);hover="";schedule();}
    function focused(e){hover=e.target.closest("[data-atlas-node]")?.dataset.atlasNode || "";schedule();}
    root.addEventListener("click",click);root.addEventListener("keydown",key);
    board.addEventListener("pointermove",move);board.addEventListener("pointerleave",leave);
    board.addEventListener("focusin",focused);board.addEventListener("focusout",leave);
    const observer=new ResizeObserver(schedule);observer.observe(board);
    choose(selected,false);document.fonts?.ready.then(schedule);
    return ()=>{disposed=true;cancelAnimationFrame(handle);observer.disconnect();
      root.removeEventListener("click",click);root.removeEventListener("keydown",key);
      board.removeEventListener("pointermove",move);board.removeEventListener("pointerleave",leave);
      board.removeEventListener("focusin",focused);board.removeEventListener("focusout",leave);};
  }
  window.AQMA_MAP={markup,mount};
})();
