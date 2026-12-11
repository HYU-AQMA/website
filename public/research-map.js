(() => {
  "use strict";
  const materials = [
    { id:"carbon", short:["탄소 포집","Carbon capture"], material:["층상 다공성 골격","Layered porous framework"],
      detail:["층상 골격의 기공에 CO₂가 머무는 과정을 살펴봅니다. 포집한 탄소를 저장하거나 전기·빛·수소를 이용해 CO 또는 메탄으로 전환하는 경로를 연구합니다.","Pores in a layered framework provide sites for CO₂ capture. We study carbon storage and routes that use electricity, light or hydrogen to convert CO₂ into CO or methane."] },
    { id:"materials", short:["다공성 소재","Porous materials"], material:["금속–유기 골격체","Metal–organic framework"],
      detail:["금속 이온과 유기 연결체가 이어지면 분자가 드나들 수 있는 기공이 생깁니다. 기공의 크기와 표면 화학에 따라 어떤 공기 중 분자가 선택적으로 흡착되는지 연구합니다.","Metal ions and organic linkers form a framework of connected pores. We tune pore size and surface chemistry to study which airborne molecules the framework retains."] },
    { id:"adsorption", short:["반응성 흡착","Reactive adsorption"], material:["MnO₂–활성탄 복합체","MnO₂–activated carbon composite"],
      detail:["활성탄의 기공이 포름알데히드와 톨루엔을 붙잡습니다. 이어서 복합체의 촉매 표면에서 흡착종이 산소와 반응하고 산화 생성물이 표면을 떠납니다.","Activated-carbon pores capture formaldehyde and toluene. On the composite’s catalytic surface, adsorbed molecules react with oxygen and oxidation products leave the surface."] },
    { id:"photo", short:["광촉매","Photocatalysis"], material:["TiO₂ 이종접합체","TiO₂ heterojunction"],
      detail:["서로 다른 반도체가 만나는 면에서 빛이 만든 전자와 정공의 이동을 살핍니다. 이 전하가 관여하는 공기 중 오염물질의 산화와 CO₂의 광환원을 연구합니다.","Light generates electrons and holes in the semiconductor heterojunction. We study how these charges participate in the oxidation of airborne pollutants and the photoreduction of CO₂."] },
    { id:"thermal", short:["열촉매","Thermal catalysis"], material:["금속 담지 촉매","Supported metal catalyst"],
      detail:["산화물 지지체 위의 금속 입자가 반응 자리를 제공합니다. 온도에 따른 유기물 산화를 측정하고, 저항에서 발생하는 열로 촉매를 가열하는 줄 히팅 장치를 구축하고 있습니다.","Metal particles on an oxide support provide reaction sites. We measure how temperature affects oxidation and are building a Joule heating setup to heat the catalyst electrically."] }
  ];
  const esc = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const materialImage = id => `./assets/atlas/${id}.webp`;
  const arrow = '<span aria-hidden="true">↗</span>';
  const motionIcon = (playing) => playing ? '<path d="M7 4v12m6-12v12"/>' : '<path d="m6 4 9 6-9 6z"/>';
  const motionSvg = (playing) => `<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">${motionIcon(playing)}</svg>`;

  function markup({lang}) {
    const ko=lang==="ko", i=ko?0:1;
    const nodes=materials.map(m=>`<button type="button" class="atlas-node" data-atlas-node="${m.id}" aria-controls="atlas-detail" aria-expanded="false">
      <span class="atlas-portrait"><img src="${materialImage(m.id)}" alt="" decoding="async" draggable="false"></span>
      <span class="atlas-node-title">${esc(m.short[i])}</span></button>`).join("");
    return `<section class="material-atlas" id="home-materials" aria-labelledby="atlas-title"><div class="atlas-shell">
      <header class="atlas-mast"><div class="atlas-identity"><p class="atlas-affiliation">${ko?"한양대학교 건설환경공학과":"Hanyang University · Civil & Environmental Engineering"}</p>
        <h1 id="atlas-title" lang="en">AQMA <span>Lab</span></h1></div>
        <div class="atlas-introduction"><p class="atlas-full-name">${ko?"대기질 및 소재응용 연구실":"Air Quality & Materials Application Lab"}</p>
        <p>${ko?"공기 중 오염물질을 측정하고, 다공성 소재와 촉매로 오염물질을 포집하고 전환하는 방법을 연구합니다.":"We measure airborne pollutants and study how porous materials and catalysts capture and transform them."}</p></div>
      </header>
      <div class="atlas-board" role="group" aria-label="${ko?"연구 소재 지도":"Research materials atlas"}">
        <div class="atlas-nodes">${nodes}</div>
        <div class="atlas-focus-portrait" aria-hidden="true"><img alt="" draggable="false"></div>
        <section class="atlas-detail" id="atlas-detail" aria-labelledby="atlas-detail-title" aria-hidden="true" inert>
          <p class="atlas-material-name"></p><h2 id="atlas-detail-title" tabindex="-1"></h2><p class="atlas-detail-copy"></p>
          <div class="atlas-actions"><button type="button" class="atlas-sim" data-simulation>${ko?"3D 반응 시뮬레이션":"3D reaction simulation"} <span aria-hidden="true">↗</span></button>
          <a class="atlas-research" data-atlas-research href="#/research">${ko?"연구 자세히":"Research details"} <span aria-hidden="true">→</span></a></div>
        </section>
        <nav class="atlas-browse" aria-label="${ko?"소재 탐색":"Browse materials"}" aria-hidden="true" inert><button type="button" class="atlas-back" data-atlas-back><span aria-hidden="true">←</span> ${ko?"전체 소재":"All materials"}</button>
          <select data-atlas-switch aria-label="${ko?"다른 소재 선택":"Choose another material"}"><option value="">${ko?"다른 소재":"Switch material"}</option>${materials.map(m=>`<option value="${m.id}">${esc(m.short[i])}</option>`).join("")}</select></nav>
        <canvas class="atlas-particles" aria-hidden="true"></canvas>
      </div>
      <div class="atlas-foot">
        <div class="atlas-tools"><button type="button" class="atlas-motion" data-atlas-motion aria-label="${ko?"입자 움직임 일시 정지":"Pause particle motion"}">${motionSvg(true)}</button>
        <p class="atlas-hint">${ko?"입자를 움직여 보고 소재를 선택하세요.":"Stir the particles and select a material."}</p></div>
        <nav class="atlas-shortcuts" aria-label="${ko?"논문 탐색":"Explore publications"}"><a href="#/publications/insights">${ko?"대표 성과":"Research highlights"} ${arrow}</a><a href="#/publications/stats">${ko?"5년 통계":"Five-year statistics"} ${arrow}</a></nav>
      </div>
    </div></section>`;
  }

  function mount(root,{lang,topics,selected,onSelect}) {
    const ko=lang==="ko", i=ko?0:1;
    const board=root.querySelector(".atlas-board"), panel=board.querySelector(".atlas-detail");
    const heading=panel.querySelector("h2"), sim=panel.querySelector(".atlas-sim");
    const nodes=[...board.querySelectorAll("[data-atlas-node]")], focusImage=board.querySelector(".atlas-focus-portrait img");
    const motion=root.querySelector("[data-atlas-motion]"), hint=root.querySelector(".atlas-hint");
    const browse=board.querySelector(".atlas-browse"), switcher=browse.querySelector("[data-atlas-switch]");
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    const motionKey="aqma-atlas-motion";
    function storedMotion() {
      try {return localStorage.getItem(motionKey);} catch {return null;}
    }
    let preference=storedMotion(), active="", paused=false, restoreFocus=false;
    function complete() {
      if(active && restoreFocus) heading.focus({preventScroll:true});
      restoreFocus=false;
    }
    const renderer=window.AQMA_MATERIAL_PARTICLES?.create({
      canvas:board.querySelector(".atlas-particles"),board,nodes,onComplete:complete
    });
    function choose(id,focus) {
      const m=materials.find(entry=>entry.id===id), topic=topics.find(entry=>entry.id===id);
      const previous=active;
      active=m&&topic?id:"";
      restoreFocus=Boolean(active&&focus);
      nodes.forEach(n=>{
        n.setAttribute("aria-expanded",String(n.dataset.atlasNode===active));
        n.inert=Boolean(active);
      });
      if(active){
        switcher.value="";
        for(const option of switcher.options)option.disabled=option.value===active;
        focusImage.src=materialImage(active);
        panel.querySelector(".atlas-material-name").textContent=m.material[i];
        heading.textContent=topic.title[lang];
        panel.querySelector(".atlas-detail-copy").textContent=m.detail[i];
        panel.querySelector("[data-atlas-research]").href="#/research/"+active;
        sim.dataset.simulation=topic.sim;
        sim.dataset.simTopic=active;
      }
      panel.inert=!active;
      panel.setAttribute("aria-hidden",String(!active));
      browse.inert=!active;
      browse.setAttribute("aria-hidden",String(!active));
      root.classList.toggle("atlas-focused",Boolean(active));
      board.classList.toggle("atlas-selected",Boolean(active));
      updateHint();
      if(active){
        renderer?.select(active);
        if(!board.classList.contains("atlas-in-flight")) complete();
      } else {
        renderer?.reset();
        if(focus)nodes.find(n=>n.dataset.atlasNode===previous)?.focus({preventScroll:true});
      }
      onSelect(active);
    }
    function updateHint() {
      hint.textContent=paused ? (ko?"재생을 누르면 입자를 움직일 수 있습니다.":"Press play to stir the particles.") :
        active ? (ko?"확대한 소재의 입자를 움직여 보세요.":"Stir the enlarged material to explore its surface.") :
        (ko?"입자를 움직여 보고 소재를 선택하세요.":"Stir the particles and select a material.");
    }
    function setMotion() {
      paused=preference==="pause" || (preference!=="play"&&reduced.matches);
      motion.hidden=!renderer;
      const playing=!paused;
      motion.innerHTML=motionSvg(playing);
      motion.setAttribute("aria-label",playing?(ko?"입자 움직임 일시 정지":"Pause particle motion"):(ko?"입자 움직임 재생":"Play particle motion"));
      motion.title=motion.getAttribute("aria-label");
      renderer?.setPaused(paused);
      updateHint();
    }
    function motionStorage(event) {
      if(event.key===motionKey||event.key===null){preference=storedMotion();setMotion();}
    }
    function onClick(event) {
      const button=event.target.closest("button");
      if(!button)return;
      if(button===motion){
        preference=paused?"play":"pause";
        try {localStorage.setItem(motionKey,preference);} catch {}
        setMotion();
      }
      else if(button.hasAttribute("data-atlas-back"))choose("",true);
      else if(button.dataset.atlasNode)choose(button.dataset.atlasNode,true);
    }
    function onKey(event) {
      if(event.key==="Escape"&&active&&!document.querySelector("dialog[open]")){
        event.preventDefault();choose("",true);
      }
    }
    function switchMaterial(){if(switcher.value)choose(switcher.value,true);}
    root.addEventListener("click",onClick);document.addEventListener("keydown",onKey);
    switcher.addEventListener("change",switchMaterial);
    reduced.addEventListener("change",setMotion);
    window.addEventListener("storage",motionStorage);
    setMotion();
    if(selected)choose(selected,false);
    return ()=>{
      switcher.removeEventListener("change",switchMaterial);
      window.removeEventListener("storage",motionStorage);
      root.removeEventListener("click",onClick);document.removeEventListener("keydown",onKey);
      reduced.removeEventListener("change",setMotion);renderer?.destroy();
    };
  }
  window.AQMA_MAP={markup,mount};
})();
