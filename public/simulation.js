(function molecularViewer() {
  "use strict";

  const TAU = 2 * Math.PI;
  const limit = (value, low, high) => Math.max(low, Math.min(high, value));
  const range = (t, a, b) => limit((t - a) / (b - a), 0, 1);
  function smooth(t, a, b) {
    const p = range(t, a, b);
    return p * p * (3 - 2 * p);
  }
  const mix = (a, b, t) => a + (b - a) * t;
  const along = (a, b, t) => a.map((value, i) => mix(value, b[i], t));
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const scale = (v, k) => v.map(x => x * k);
  const bl = (ko, en) => ({ ko: ko, en: en });
  const instances = new WeakMap();
  const stages = [0, 0.36, 0.64, 1];
  const stageFor = t => t < 0.275 ? 0 : t < 0.55 ? 1 : t < 0.84 ? 2 : 3;

  const text = {
    material: bl("소재", "Material"), feed: bl("유입 분자", "Feed molecule"),
    play: bl("재생", "Play"), pause: bl("일시정지", "Pause"), replay: bl("다시 재생", "Replay"),
    previous: bl("이전 단계", "Previous stage"), next: bl("다음 단계", "Next stage"),
    timeline: bl("반응 단계 탐색", "Explore reaction stages"), stage: bl("단계", "Stage"),
    zoomIn: bl("확대", "Zoom in"), zoomOut: bl("축소", "Zoom out"), reset: bl("시점 초기화", "Reset view"),
    orbit: bl("드래그로 회전", "Drag to orbit"), camera: bl("분자 모형. 방향키로 회전, 더하기와 빼기로 확대·축소, Home 키로 시점을 초기화합니다.", "Molecular model. Use arrow keys to orbit, plus and minus to zoom, and Home to reset the view."),
    scheme: bl("개념 모형 · 분자와 고체의 축척 및 시간은 설명을 위해 조정했습니다.", "Conceptual model · Molecular size, solid structure and timing are illustrative."),
    net: bl("전체 반응식", "Overall reaction"), half: bl("음극 반쪽 반응", "Cathode half-reaction"),
    phase: bl("상태 변화", "Change of state"), unavailable: bl("선택한 단계의 반응 설명과 반응식은 아래에서 확인할 수 있습니다.", "The reaction description and equation for this stage appear below."),
    site: bl("흡착 자리", "Adsorption site"), active: bl("활성점", "Active site"),
    photon: bl("빛", "Light"), heat: bl("열", "Heat"), current: bl("줄 히팅", "Joule heating"),
    electrons: bl("전자", "Electrons"), see: bl("연구 자료", "Research reference")
  };

  const modes = {
    reactive: {
      materials: ["mnCarbon"], feeds: ["formaldehyde", "toluene"],
      steps: [bl("기체 유입", "Gas feed"), bl("반응성 흡착", "Reactive adsorption"),
        bl("촉매 산화", "Catalytic oxidation"), bl("생성물 탈착", "Product release")],
      notes: [
        bl("공기 중 유기 분자가 MnO₂–활성탄 복합체의 기공 입구로 접근합니다.", "An airborne organic molecule approaches a pore in the MnO₂–activated carbon composite."),
        bl("유기 분자가 기공 표면에 머물고, 산화물 근처의 반응 자리에 결합합니다. 반응식의 *는 표면 자리를 뜻합니다.", "The organic molecule is retained in the pore and binds at a reactive site near the oxide. An asterisk denotes a surface site."),
        bl("흡착된 유기종이 MnO₂ 표면에서 산소와 반응합니다. 온도가 올라가면 완전 산화가 촉진됩니다.", "The adsorbed organic species reacts with oxygen on MnO₂. Heating promotes complete oxidation."),
        bl("완전 산화로 만들어진 CO₂와 H₂O가 표면을 떠납니다.", "CO₂ and H₂O formed by complete oxidation leave the surface.")
      ],
      source: "https://doi.org/10.1016/j.scitotenv.2024.172137"
    },
    adsorption: {
      materials: ["mof", "carbon", "cof"], feeds: ["toluene", "formaldehyde", "co2"],
      steps: [bl("유입", "Feed"), bl("기공 진입", "Pore entry"), bl("자리 접근", "Site approach"), bl("흡착", "Adsorption")],
      notes: [bl("기체 분자가 열린 기공에 접근합니다.", "A gas molecule approaches an opening in the porous solid."),
        bl("분자가 고정된 골격 사이의 빈 공간으로 들어갑니다.", "The molecule enters a void in the stationary framework."),
        bl("기공 내부 벽에 가까워지면서 분자의 이동이 줄어듭니다.", "As the molecule approaches the inner wall, its displacement decreases."),
        bl("선택한 분자가 내부 표면에 흡착된 상태로 남습니다.", "The selected molecule remains adsorbed on the inner surface.")],
      source: "https://www.nature.com/articles/srep27813"
    },
    photo: {
      materials: ["heterojunction", "oxide"], feeds: ["formaldehyde", "toluene"],
      steps: [bl("유입", "Feed"), bl("표면 흡착", "Adsorption"), bl("광활성화", "Light activation"), bl("산화 생성물", "Products")],
      notes: [bl("휘발성유기화합물과 산소가 반도체 표면에 접근합니다.", "A volatile organic compound and oxygen approach the semiconductor surface."),
        bl("유기 분자가 표면에 흡착되고 산소가 가까이 모입니다.", "The organic molecule adsorbs and oxygen approaches the surface."),
        bl("흡수된 빛이 전자·정공 쌍을 생성합니다. 표면에 도달한 전하가 산화 반응에 관여합니다.", "Absorbed light generates electron–hole pairs. Carriers reaching the surface participate in oxidation."),
        bl("완전 산화 경로에서는 탄소가 CO₂로, 수소가 H₂O로 표면을 떠납니다.", "Along the complete oxidation pathway, carbon leaves as CO₂ and hydrogen leaves as H₂O.")],
      source: "https://doi.org/10.1016/j.jcis.2025.139453"
    },
    thermal: {
      materials: ["supported", "joule"], feeds: ["formaldehyde", "toluene"],
      steps: [bl("유입", "Feed"), bl("표면 흡착", "Adsorption"), bl("열활성화", "Heat activation"), bl("산화 생성물", "Products")],
      notes: [bl("휘발성유기화합물과 산소가 고체 촉매 쪽으로 이동합니다.", "A volatile organic compound and oxygen move toward the solid catalyst."),
        bl("유기 분자가 담지된 금속의 표면 활성점에 흡착됩니다.", "The organic molecule adsorbs at an active site on the supported metal."),
        bl("가열된 촉매 표면에서 산소와 유기 분자가 반응합니다.", "The heated catalyst promotes reaction between the organic molecule and oxygen."),
        bl("완전 산화를 거친 CO₂와 H₂O가 표면에서 떨어져 나옵니다.", "CO₂ and H₂O desorb after complete oxidation.")],
      source: "https://hanyang.scholarworks.kr/item/45502b7c-2ed9-4efa-bef5-1eb2d2dcc828"
    },
    methanation: {
      materials: ["supported", "joule"], feeds: ["co2"],
      steps: [bl("CO₂와 H₂ 유입", "CO₂ + H₂ feed"), bl("표면 흡착", "Adsorption"), bl("수소화", "Hydrogenation"), bl("메탄 생성", "Methane release")],
      notes: [bl("CO₂와 분자 수소가 담지 금속 촉매로 들어옵니다.", "CO₂ and molecular hydrogen approach the supported metal catalyst."),
        bl("CO₂가 표면에 결합하고 금속에서 수소 분자가 해리됩니다.", "CO₂ binds to the surface and hydrogen dissociates on the metal."),
        bl("표면에서 수소가 전달되면서 탄소를 포함한 흡착종이 단계적으로 수소화됩니다.", "Hydrogen transfers on the surface progressively hydrogenate adsorbed carbon species."),
        bl("CO₂를 출발물질로 한 메탄화의 생성물은 CH₄와 H₂O입니다.", "Methanation of the CO₂ feed produces CH₄ and H₂O.")],
      source: "https://www.mdpi.com/2073-4344/13/2/448"
    },
    co2rr: {
      materials: ["silver", "copper"], feeds: ["co2"],
      steps: [bl("CO₂ 접근", "CO₂ feed"), bl("전극 흡착", "Adsorption"), bl("전자 전달", "Electron transfer"), bl("CO 생성", "CO release")],
      notes: [bl("전해질에 녹은 CO₂가 음극 표면으로 이동합니다.", "Dissolved CO₂ moves through the electrolyte toward the cathode."),
        bl("전극 표면에서 CO₂가 활성점과 상호작용합니다.", "CO₂ interacts with a catalytic site at the electrode surface."),
        bl("외부 회로의 전자와 전해질의 양성자 공급원이 CO₂를 환원합니다. 반쪽 반응식은 산성 표기로 나타냅니다.", "Electrons from the circuit and a proton source in the electrolyte reduce CO₂. The half-reaction uses acidic notation."),
        bl("여기서는 표면에서 CO가 방출되는 2전자 환원 경로를 보여줍니다.", "The illustrated two-electron pathway releases CO from the electrode and forms water.")],
      source: "https://doi.org/10.1002/bbpc.19940981203"
    }
  };

  const materialNames = {
    mnCarbon: bl("이산화망간–활성탄 복합체", "MnO₂–activated carbon composite"),
    mof: bl("금속–유기 골격체 · MOF", "Metal–organic framework · MOF"),
    carbon: bl("다공성 탄소", "Porous carbon"), cof: bl("공유결합 유기 골격체 · COF", "Covalent organic framework · COF"),
    heterojunction: bl("반도체 이종접합", "Semiconductor heterojunction"), oxide: bl("단일 산화물 반도체", "Single oxide semiconductor"),
    supported: bl("산화물 담지 금속", "Oxide-supported metal"), joule: bl("전도성 지지체 · 줄 히팅", "Conductive support · Joule heating"),
    silver: bl("은 전극 · Ag", "Silver electrode · Ag"), copper: bl("구리 전극 · Cu", "Copper electrode · Cu")
  };
  const moleculeNames = {
    toluene: bl("톨루엔 · C₇H₈", "Toluene · C₇H₈"), formaldehyde: bl("포름알데히드 · CH₂O", "Formaldehyde · CH₂O"),
    co2: bl("이산화탄소 · CO₂", "Carbon dioxide · CO₂")
  };
  const formula = {toluene: "C₇H₈", formaldehyde: "CH₂O", co2: "CO₂", h2o: "H₂O", ch4: "CH₄", co: "CO", h2: "H₂", o2: "O₂", proton: "H⁺"};
  const symbol = {
    play: "M7 4.2 19 12 7 19.8Z", pause: "M8 5v14m8-14v14", replay: "M4 10a8 8 0 1 1 .7 7M4 4v6h6",
    previous: "m14.5 5-7 7 7 7", next: "m9.5 5 7 7-7 7", zoomIn: "M5 12h14m-7-7v14", zoomOut: "M5 12h14",
    reset: "m8 3-5 5m0 0h5m-5 0V3m13 18 5-5m0 0h-5m5 0v5M9 16l7-7",
    orbit: "M3 12c0-3 4-5 9-5s9 2 9 5-4 5-9 5c-4 0-8-1.5-8.8-3.6M17 5l4 3-4 2",
    source: "M7 17 17 7M7 7h10v10"
  };
  function icon(key) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", symbol[key]);
    if (key === "play") path.setAttribute("fill", "currentColor");
    svg.append(path);
    return svg;
  }

  const colors = {
    c: ["#dce1e5", "#728493", "#2d404f"], h: ["#ffffff", "#f1efe3", "#99a9a4"],
    o: ["#ffe4ce", "#f08668", "#933f35"], n: ["#d4edff", "#87b8ec", "#3b639a"],
    metal: ["#e4fff7", "#85c8b9", "#386f66"], linker: ["#cde4ce", "#789b84", "#3e645b"],
    graphite: ["#abd3d2", "#536f73", "#283c45"], cof: ["#f2efc5", "#b5c28b", "#597b65"],
    partner: ["#e6efc6", "#afcc86", "#587c54"], oxygen: ["#e9bdab", "#b77e6e", "#714e4b"],
    oxide: ["#cfebee", "#84a9b4", "#466670"], ag: ["#f5f7ff", "#b2c2ce", "#576e83"],
    cu: ["#fff0cf", "#df9e6b", "#925b41"], ni: ["#f6f6d7", "#b8c79b", "#697e66"],
    mn: ["#efe0ff", "#bc9bdd", "#615078"]
  };

  function solidModel() { return { atoms: [], bonds: [] }; }
  function atom(model, point, r, key) {
    model.atoms.push({ p: point, r: r, key: key });
    return model.atoms.length - 1;
  }
  function bond(model, a, b, r, color, order) {
    model.bonds.push({ a: a, b: b, r: r || 0.021, color: color || "#82a59a", order: order || 1 });
  }
  function linkedRing(model, a, b) {
    const pa = model.atoms[a].p, pb = model.atoms[b].p;
    const center = along(pa, pb, 0.5);
    const direct = pb.map((v, i) => v - pa[i]);
    const side = Math.abs(direct[1]) > 0.5 ? [0.15, 0, 0.10] : [0, 0.14, 0];
    const ring = [];
    for (let i = 0; i < 6; i++) {
      const ang = i * TAU / 6;
      ring.push(atom(model, add(center, add(scale(direct, 0.27 * Math.cos(ang)), scale(side, Math.sin(ang)))), 0.053, "linker"));
    }
    ring.forEach((id, i) => bond(model, id, ring[(i + 1) % 6], 0.022));
    bond(model, a, ring[3], 0.035); bond(model, b, ring[0], 0.035);
  }
  function framework() {
    const model = solidModel(), map = new Map();
    for (let x = 0; x < 3; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 2; z++) {
      const point = [-1.15 + x * 1.54, -1.06 + y * 1.55, -0.82 + z * 1.64];
      const id = atom(model, point, 0.17, "metal");
      for (const offset of [[0.12, 0.09, 0], [-0.12, -0.09, 0], [0, -0.09, 0.12]]) {
        const ligand = atom(model, add(point, offset), 0.073, "oxygen");
        bond(model, id, ligand, 0.018);
      }
      for (const prior of [[x - 1, y, z], [x, y - 1, z], [x, y, z - 1]]) {
        const other = map.get(prior.join(","));
        if (other !== undefined) linkedRing(model, other, id);
      }
      map.set([x, y, z].join(","), id);
    }
    return model;
  }

  const molecular = {};
  function smallMolecule(key, atoms, edges) {
    const model = solidModel();
    atoms.forEach(([element, x, y, z]) => atom(model, [x,y,z], {c:0.126,o:0.137,h:0.085}[element], element));
    edges.forEach(([a,b,order]) => bond(model,a,b,0.034,"#b2bfb5",order));
    molecular[key] = model;
  }
  smallMolecule("co2", [["o",-0.31,0,0],["c",0,0,0],["o",0.31,0,0]],[[0,1,2],[1,2,2]]);
  smallMolecule("co", [["c",-0.14,0,0],["o",0.14,0,0]],[[0,1,3]]);
  smallMolecule("o2", [["o",-0.156,0,0],["o",0.156,0,0]],[[0,1,2]]);
  smallMolecule("h2", [["h",-0.108,0,0],["h",0.108,0,0]],[[0,1]]);
  smallMolecule("proton", [["h",0,0,0]],[]);
  smallMolecule("surfaceH", [["h",0,0,0]],[]);
  smallMolecule("h2o", [["o",0,0,0],["h",-0.188,0.145,0],["h",0.188,0.145,0]],[[0,1],[0,2]]);
  smallMolecule("formaldehyde", [["c",0,0,0],["o",0.285,0,0],["h",-0.142,0.209,0],["h",-0.142,-0.209,0]],[[0,1,2],[0,2],[0,3]]);
  smallMolecule("ch4", [["c",0,0,0],["h",.17,.17,.17],["h",-.17,-.17,.17],["h",.17,-.17,-.17],["h",-.17,.17,-.17]],[[0,1],[0,2],[0,3],[0,4]]);
  (function toluene() {
    const atoms = [], bonds = [];
    for (let i=0; i<6; i++) {
      const angle = TAU*i/6;
      atoms.push(["c",0.36*Math.cos(angle),0.36*Math.sin(angle),0]);
      bonds.push([i,(i+1)%6,i%2 ? 1 : 2]);
    }
    for (let i=1; i<6; i++) {
      const angle=TAU*i/6;
      atoms.push(["h",0.59*Math.cos(angle),0.59*Math.sin(angle),0]);
      bonds.push([i,atoms.length-1]);
    }
    atoms.push(["c",.69,0,0], ["h",.79,.19,0], ["h",.79,-.10,.17], ["h",.79,-.10,-.17]);
    bonds.push([0,11],[11,12],[11,13],[11,14]);
    smallMolecule("toluene",atoms,bonds);
  })();

  const sprites = new Map();
  function sphere(key) {
    if (sprites.has(key)) return sprites.get(key);
    const tile=document.createElement("canvas");
    tile.width=tile.height=64;
    const ctx=tile.getContext("2d");
    if (!ctx) return null;
    const palette=colors[key];
    const paint=ctx.createRadialGradient(23,19,1,34,35,32);
    paint.addColorStop(0,palette[0]); paint.addColorStop(.40,palette[1]); paint.addColorStop(.82,palette[2]); paint.addColorStop(1,palette[2]);
    ctx.fillStyle=paint; ctx.beginPath(); ctx.arc(32,32,30,0,TAU); ctx.fill();
    ctx.strokeStyle="rgba(236,248,230,.19)"; ctx.lineWidth=1.1; ctx.stroke();
    sprites.set(key,tile); return tile;
  }
  function roundedBox(c,x,y,w,h,r) {
    c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r);
    c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath();
  }
  function projection(cam,w,h) {
    const ca=Math.cos(cam.yaw),sa=Math.sin(cam.yaw),cb=Math.cos(cam.pitch),sb=Math.sin(cam.pitch);
    const focal=Math.min(w/7.65,h/4.02)*cam.zoom;
    return point => {
      const [x,y,z]=point, u=x*ca+z*sa, depth=z*ca-x*sa;
      const v=y*cb-depth*sb, q=y*sb+depth*cb;
      const mag=focal*8.9/(8.9-q);
      return {x:w*.5+u*mag, y:h*.53-v*mag, z:q, s:mag};
    };
  }
  function forms(mode, material) {
    if (mode==="reactive") return {entrance:[-.89,-.14,.48], site:[.34,.12,.36]};
    if (mode==="adsorption") {
      if (material==="mof") return {site:[.56,-.69,.38], entrance:[-.74,.12,1.07]};
      if (material==="cof") return {site:[.75,-.64,.15], entrance:[.21,.35,.30]};
      return {site:[.78,-.68,.09], entrance:[.30,.08,.15]};
    }
    if (mode==="co2rr") return {site:[.19,-.14,.39]};
    if (mode==="photo") return {site:[.14,-.16,.53]};
    return {site:[.38,.30,.24]};
  }
  function track(mode, material, feed, t) {
    const shape=forms(mode,material), site=shape.site;
    const objects=[], marks=[], lines=[], cues=[];
    const ads=mode==="adsorption";
    const reactive=mode==="reactive";
    const clip=mode==="co2rr";
    const start=[-2.23,.85,.60];
    const arc=(a,b,v,height) => {
      const pos=along(a,b,v);
      pos[1]+=Math.sin(v*Math.PI)*height;
      return pos;
    };
    function molecule(key,pos,size,fade,tilt,tag) {
      if (fade<=.014) return;
      objects.push({key:key, pos:pos, size:size, a:fade, tilt:tilt||0});
      if (tag && fade>.48) marks.push({p:pos,label:tag,side:-1,offset: key==="toluene"?0.58:0.36});
    }
    if (ads) {
      const inPore=smooth(t,.05,.58);
      const atSite=smooth(t,.48,.84);
      const primary=arc(arc(start,shape.entrance,inPore,.18),site,atSite,.08);
      molecule(feed,primary,1.25,1,-.24+.20*inPore,formula[feed]);
      cues.push({kind:"focus",p:primary,r:feed==="toluene"?.85:.49,a:.35});
      cues.push({kind:"target",p:site,r:.36,a:.45});
      if (t<.55) lines.push({points:[start,[-1.47,.80,.92],shape.entrance,site],a:.23*(1-smooth(t,.26,.55)),color:"#abdbb8",dash:true});
      return {objects,marks,lines,cues};
    }
    const arrive=smooth(t,.005,.39);
    const primary=reactive
      ? arc(arc(start,shape.entrance,smooth(t,.01,.20),.18),site,smooth(t,.20,.35),.08)
      : arc(start,site,arrive,.32);
    const reacted=smooth(t,.62,.795);
    molecule(feed,primary,1.25,1-reacted,-.27+.21*arrive,formula[feed]);
    cues.push({kind:"focus",p:primary,r:feed==="toluene"?.85:.49,a:.31*(1-reacted)});
    cues.push({kind:"target",p:site,r:.34,a:0.42*(1-smooth(t,.62,.88))});
    if (reactive) {
      const surfaceO=[.49,-.02,.33];
      const binding=smooth(t,.26,.35)*(1-smooth(t,.64,.80));
      lines.push({points:[primary,surfaceO],a:.92*binding,color:"#d5f26a",dash:true});
      if(t>.27 && t<.81) marks.push({p:surfaceO,label:"MnO₂",side:1,offset:.42});
    }
    const active = smooth(t,.38,.58)*(1-smooth(t,.74,.9));
    if (active>.01) {
      if (mode==="photo") {
        for (let k=0;k<3;k++) {
          const x=-.58+k*.43, p=[x,-.19,.04];
          const ray=[];
          for(let j=0;j<=29;j++) {
            const u=j/29;
            ray.push([mix(x-.68,x,u)+.035*Math.sin(6*TAU*u-t*27),mix(1.75,p[1],u),mix(-.45,p[2],u)]);
          }
          lines.push({points:ray,a:.58*active,color:"#e0cd74"});
        }
        const q=smooth(t,.44,.72), split=material==="heterojunction";
        cues.push({kind:"charge",p:arc([.02,-.15,.35],[split?1.10:.62,.02,.44],q,.12),symbol:"e⁻",a:active,color:"#87dff5"});
        cues.push({kind:"charge",p:arc([.02,-.15,.35],[split?-1.00:-.54,.04,.48],q,.18),symbol:"h⁺",a:active,color:"#ffe5a0"});
      } else if (reactive) {
        cues.push({kind:"target",p:site,r:.52,a:.78*active});
      } else if (!clip) {
        cues.push({kind:"thermal",p:[.35,-.36,.28],r:1.58,a:active});
        if (material==="joule") {
          const pts=[[-1.58,-.60,.78],[-.92,-.57,.70],[-.28,-.55,.70],[.40,-.53,.70],[1.08,-.52,.70],[1.95,-.52,.70]];
          lines.push({points:pts,a:.78*active,color:"#ffbc73"});
          for(let k=0;k<3;k++) {
            const p=along(pts[0],pts[5],(range(t,.38,.90)*2+k/3)%1);
            cues.push({kind:"spark",p:p,r:.084,a:active,color:"#ffda89"});
          }
        }
      } else {
        const q=smooth(t,.40,.79);
        for(let k=0;k<2;k++) {
          const source=[-1.64,-.20,1.05+k*.11];
          const dest=add(site,[k*.12,.10,k*.05]);
          lines.push({points:[source,arc(source,dest,.5,.12),dest],a:.58*active,color:"#7cd3e0",dash:true});
          cues.push({kind:"charge",p:arc(source,dest,limit(q*1.16-.31*k,0,1),.12),symbol:"e⁻",a:active,color:"#92d9ff"});
        }
      }
    }
    const reagent=clip?"proton":mode==="methanation"?"h2":"o2";
    const count=clip?2:mode==="methanation"?4:feed==="toluene"?9:1;
    const supply=1-smooth(t,.57,.77);
    for(let k=0;k<count;k++) {
      const a=k*2.39996;
      const many=count>5;
      const from=many?[.55+.79*(k%3),1.03+.43*Math.floor(k/3),-.56+.28*((k+1)%3)]:[1.8+.55*Math.cos(a),.69+.28*Math.sin(a)+.13*(k%3),-.72+.44*Math.sin(a)];
      const dest=many?[site[0]-1.05+(k%3)*1.02,site[1]+.12+.09*(k%2),-.62+Math.floor(k/3)*.70]:add(site,[.43*Math.cos(a),.12+.06*(k%2),.42*Math.sin(a)]);
      const arrival=reactive?smooth(t,.43+k*.005,.61+k*.005):smooth(t,.06+k*.013,.53+k*.013);
      const p=arc(from,dest,arrival,.19);
      const displayTag=k===0 && (t<(reactive?.65:.45) || clip&&t<.55);
      const splitH=mode==="methanation"?smooth(t,.36,.56):0;
      molecule(reagent,p,count>3?.80:.99,supply*(1-splitH),.45+k*.54,null);
      if(splitH>0) {
        for(const side of [-1,1]) {
          const delta=side*(.11+.16*splitH);
          molecule("surfaceH",add(p,[delta,.03-.10*splitH,delta*.58]),1.1,splitH*(1-smooth(t,.64,.81)),0,null);
        }
      }
      if (displayTag && supply>.78) marks.push({p:p,label:formula[reagent],side:1,offset:.25});
    }
    const productKeys=clip?["co","h2o"]:mode==="methanation"?["ch4","h2o","h2o"]:feed==="toluene"?["co2","h2o","co2","co2","h2o","co2","co2","h2o","co2","co2","h2o"]:["co2","h2o"];
    const seen=new Set();
    productKeys.forEach((key,k) => {
      const small=productKeys.length>4;
      const row=Math.floor(k/4), col=k%4;
      const target=small?[-1.56+col*1.0+.12*row,.40+row*.55,-.67+.44*((k*5)%4)]:[k===0?-.83:k===1?1.20:1.92,k===0?1.10:k===1?1.18:.48,k===0?.60:k===1?.20:-.38];
      const init=add(site,[.12*Math.cos(k),.05,.11*Math.sin(k)]);
      const pos=arc(init,target,smooth(t,.68+Math.min(k,5)*.008,.98),.22);
      const fade=smooth(t,.66+Math.min(k,5)*.008,.84);
      molecule(key,pos,small?.77:1.13,fade,k*.55-.28,null);
      if (!seen.has(key) && t>.835) {
        marks.push({p:pos,label:formula[key],side:key==="h2o"?1:-1,offset:.29});
        seen.add(key);
      }
    });
    return {objects,marks,lines,cues};
  }

  function render(ctx,w,h,cam,solid,state) {
    const pr=projection(cam,w,h);
    const draw=[];
    ctx.clearRect(0,0,w,h);
    // The ground grid supplies depth cues as the visitor orbits the model.
    ctx.lineWidth=.75;
    for(let u=-6;u<=6;u++) {
      for(const direction of [0,1]){
        const a=pr(direction?[-5,-1.36,u*.68]:[u*.68,-1.36,-4.6]);
        const b=pr(direction?[5,-1.36,u*.68]:[u*.68,-1.36,4.6]);
        ctx.strokeStyle="rgba(134,183,164,.12)";
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      }
    }
    function modelCommands(model,coords,opacity,factor) {
      const nodes=model.atoms.map((a,i)=>pr(coords?coords[i]:a.p));
      model.atoms.forEach((a,i)=>{
        const q=nodes[i]; draw.push({kind:0,q:q,r:a.r*q.s*factor,key:a.key,a:opacity,z:q.z});
      });
      model.bonds.forEach(b=>{
        const a=nodes[b.a], end=nodes[b.b];
        draw.push({kind:1,p:a,q:end,color:b.color,r:b.r*(a.s+end.s)*.5*factor,order:b.order,a:opacity,z:(a.z+end.z)*.5-.05});
      });
    }
    modelCommands(solid,null,1,1);
    state.objects.forEach(obj=>{
      const model=molecular[obj.key], an=obj.tilt, co=Math.cos(an),si=Math.sin(an);
      const coords=model.atoms.map(a=>{
        const p=a.p;
        return add(obj.pos,scale([p[0]*co-p[1]*si,p[0]*si+p[1]*co,p[2]+.08*p[0]],obj.size));
      });
      modelCommands(model,coords,obj.a,obj.size);
    });
    state.lines.forEach(line=>{
      for (let i=1;i<line.points.length;i++) {
        const a=pr(line.points[i-1]), b=pr(line.points[i]);
        draw.push({kind:1,p:a,q:b,r:line.dash?.7:1.0,color:line.color,a:line.a,z:(a.z+b.z)/2,order:1,dash:line.dash});
      }
    });
    state.cues.forEach(cue=>{
      const q=pr(cue.p);
      const offset=cue.kind==="charge"?.35:cue.kind==="thermal"?2.5:cue.kind==="focus"?-.85:-.01;
      draw.push({kind:2,q:q,cue:cue,a:cue.a,z:q.z+offset});
    });
    draw.sort((a,b)=>a.z-b.z);
    ctx.lineCap="round"; ctx.lineJoin="round";
    for(const d of draw) {
      const q=d.q;
      ctx.globalAlpha=d.a;
      if(d.kind===0) {
        const r=Math.max(.73,d.r);
        const img=sphere(d.key);
        if(img) ctx.drawImage(img,q.x-r,q.y-r,r*2,r*2);
      } else if(d.kind===1) {
        const p=d.p, count=d.order, dx=q.x-p.x,dy=q.y-p.y, len=Math.hypot(dx,dy)||1;
        const offset=count>1?Math.max(1.35,d.r*1.13):0;
        const nx=-dy/len*offset, ny=dx/len*offset;
        ctx.strokeStyle=d.color; ctx.lineWidth=Math.max(.64,(count>1?1.13:1.90)*d.r);
        if(d.dash)ctx.setLineDash([3,5]);
        for(let i=0;i<count;i++){
          const shift=i-(count-1)/2;
          ctx.beginPath();ctx.moveTo(p.x+nx*shift,p.y+ny*shift);ctx.lineTo(q.x+nx*shift,q.y+ny*shift);ctx.stroke();
        }
        if(d.dash)ctx.setLineDash([]);
      } else {
        const c=d.cue;
        if(c.kind==="focus") {
          const rad=c.r*q.s,g=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,rad);
          g.addColorStop(0,"rgba(231,241,189,.81)");g.addColorStop(.52,"rgba(183,218,172,.28)");g.addColorStop(1,"rgba(201,237,180,0)");
          ctx.fillStyle=g;ctx.fillRect(q.x-rad,q.y-rad,2*rad,2*rad);
        } else if(c.kind==="thermal") {
          const rad=c.r*q.s;
          const gradient=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,rad);
          gradient.addColorStop(0,"rgba(255,160,64,.25)"); gradient.addColorStop(.5,"rgba(238,112,48,.14)"); gradient.addColorStop(1,"rgba(244,104,54,0)");
          ctx.fillStyle=gradient;ctx.fillRect(q.x-rad,q.y-rad,2*rad,2*rad);
          ctx.strokeStyle="rgba(255,179,105,.76)";ctx.lineWidth=1.5;
          for(let i=-1;i<=1;i++){
            const x=q.x+i*rad*.72, y=q.y-rad*.08;
            ctx.beginPath();ctx.moveTo(x,y);
            ctx.bezierCurveTo(x-8,y-rad*.18,x+8,y-rad*.26,x,y-rad*.45);ctx.stroke();
          }
        } else if(c.kind==="target") {
          ctx.lineWidth=1.1;ctx.strokeStyle="#d9eac0";ctx.setLineDash([2,4]);ctx.beginPath();ctx.ellipse(q.x,q.y,c.r*q.s,c.r*q.s*.46,0,0,TAU);ctx.stroke();ctx.setLineDash([]);
        } else if(c.kind==="charge") {
          const rr=limit(.115*q.s,8.4,13);
          ctx.beginPath();ctx.arc(q.x,q.y,rr,0,TAU);ctx.fillStyle="#152e35";ctx.fill();ctx.lineWidth=1.3;ctx.strokeStyle=c.color;ctx.stroke();
          ctx.fillStyle=c.color;ctx.font="bold "+Math.round(rr*1.38)+"px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(c.symbol,q.x,q.y+.4);
        } else {
          ctx.fillStyle=c.color;ctx.beginPath();ctx.arc(q.x,q.y,c.r*q.s,0,TAU);ctx.fill();
        }
      }
    }
    ctx.globalAlpha=1;
    const labels=[];
    state.marks.forEach(m=>{
      const q=pr(m.p);
      ctx.font="600 12px system-ui, sans-serif";ctx.textAlign="left";ctx.textBaseline="middle";
      const bw=ctx.measureText(m.label).width+14, bh=23;
      let x=limit(q.x+(m.side>0?m.offset*q.s+5:-bw-m.offset*q.s-5),6,w-bw-6);
      let y=limit(q.y-17,34,h-bh-39);
      if(labels.some(l=>x<l.x+l.w+3&&x+bw+3>l.x&&y<l.y+bh+3&&y+bh+3>l.y))y=limit(y+bh+8,34,h-bh-37);
      labels.push({x:x,y:y,w:bw});
      const edgeX=m.side>0?x:x+bw;
      ctx.strokeStyle="rgba(206,231,210,.62)";ctx.lineWidth=.9;
      ctx.beginPath();ctx.moveTo(q.x+m.side*m.offset*q.s*.72,q.y-2);ctx.lineTo(edgeX,y+bh/2);ctx.stroke();
      roundedBox(ctx,x,y,bw,bh,5);ctx.fillStyle="rgba(13,31,34,.93)";ctx.fill();ctx.strokeStyle="rgba(173,207,178,.48)";ctx.stroke();
      ctx.fillStyle="#f0f4e9";ctx.fillText(m.label,x+7,y+bh/2+.4);
    });
  }
  function hexSheet(model, y, radius, isCof, pore, shift) {
    const seen = new Map(), edges = new Set();
    const zStride = Math.sqrt(3) * radius;
    function vertex(p, i) {
      const key = p.map(v => Math.round(v * 100)).join(",");
      if (!seen.has(key)) seen.set(key, atom(model, p, isCof ? 0.085 : 0.068, isCof ? (i % 3 === 0 ? "n" : "cof") : "graphite"));
      return seen.get(key);
    }
    for (let col = -6; col <= 6; col++) for (let row = -5; row <= 5; row++) {
      const cx = col * 1.5 * radius + shift + 0.45;
      const cz = (row + (Math.abs(col) % 2) / 2) * zStride;
      if (Math.abs(cx - 0.4) > 1.6 || Math.abs(cz) > 1.04 || (pore && Math.hypot(cx - 0.40, cz) < 0.51)) continue;
      const corners = [];
      for (let i = 0; i < 6; i++) {
        const ang = i * TAU / 6;
        corners.push(vertex([cx + radius * Math.cos(ang), y, cz + radius * Math.sin(ang)], i));
      }
      corners.forEach((a, i) => {
        const b = corners[(i + 1) % 6], key = Math.min(a, b) + ":" + Math.max(a, b);
        if (edges.has(key)) return;
        edges.add(key);
        if (isCof) {
          const mid = atom(model, along(model.atoms[a].p, model.atoms[b].p, 0.5), 0.047, "linker");
          bond(model, a, mid, 0.025, "#98a981"); bond(model, mid, b, 0.025, "#98a981");
        } else bond(model, a, b, 0.026, "#759795");
      });
    }
  }
  function oxideSlab(model, split) {
    const points = new Map();
    for (let x = 0; x < 6; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 4; z++) {
      const point = [-1.34 + 0.62*x, -1.02 + y*0.48, -0.77 + z*0.52];
      const region = split && x > 2;
      const id = atom(model, point, 0.15, region ? "partner" : "oxide");
      for (const coords of [[x-1,y,z], [x,y-1,z], [x,y,z-1]]) {
        const previous = points.get(coords.join(","));
        if (previous === undefined) continue;
        const center = atom(model, along(model.atoms[previous].p, point, 0.5), 0.071, region ? "linker" : "oxygen");
        bond(model, previous, center, 0.027, region ? "#7a9c74" : "#90aaa6");
        bond(model, center, id, 0.027, region ? "#7a9c74" : "#90aaa6");
      }
      points.set([x,y,z].join(","), id);
    }
  }
  function metalPatch(model, key) {
    const coords = [];
    for (let z = 0; z < 3; z++) for (let x = 0; x < 4; x++) {
      if ((x === 0 && z === 0) || (x === 3 && z === 2)) continue;
      const px = -0.27 + x * 0.357 + (z % 2) * 0.15, pz = -0.26 + z * 0.31;
      coords.push([px, -0.32, pz]);
      if (x > 0 && x < 3 && z < 2) coords.push([px + 0.09, -0.03, pz + 0.09]);
    }
    coords.forEach(p => atom(model, p, 0.202, key));
  }
  function electrode(model, key) {
    for (let y = 0; y < 2; y++) for (let z = 0; z < 5; z++) for (let x = 0; x < 8; x++) {
      const dx = (z % 2) * 0.18 + (y%2)*0.08;
      const p = [-1.38 + x*0.42 + dx, -0.89 + y*0.33, -0.65 + z*0.37];
      atom(model, p, 0.221, key);
    }
  }
  function buildSolid(mode, material) {
    if (material === "mof") return framework();
    const model = solidModel();
    if (material === "mnCarbon") {
      for (const height of [-.91,-.57]) hexSheet(model,height,.27,false,true,0);
      for (const [x,z] of [[.18,.02],[.69,.04],[.45,.44]]) {
        const metal=atom(model,[x,-.30,z],.17,"mn");
        const upper=atom(model,[x+.04,-.02,z-.11],.11,"o");
        const lower=atom(model,[x-.14,-.48,z+.14],.11,"o");
        bond(model,metal,upper,.032,"#b09aae");
        bond(model,metal,lower,.032,"#b09aae");
      }
    } else if (material === "carbon" || material === "cof") {
      const cof = material === "cof";
      for (let layer = 0; layer < (cof ? 2 : 3); layer++)
        hexSheet(model, -1.1 + layer*(cof ? 0.57 : 0.37), cof ? 0.61 : 0.24, cof, !cof, cof ? 0.03*layer : 0.07*(layer%2));
    } else if (mode === "photo") oxideSlab(model, material === "heterojunction");
    else if (mode === "co2rr") electrode(model, material === "silver" ? "ag" : "cu");
    else {
      if (material === "joule") {
        hexSheet(model, -1.02, 0.29, false, false, 0);
        hexSheet(model, -0.59, 0.29, false, false, 0.1);
        for (const x of [-1.45, 1.95]) {
          const a = atom(model, [x,-0.68,-0.7], 0.12, "cu"), b = atom(model, [x,-0.68,0.75], 0.12,"cu");
          bond(model, a,b,0.12,"#bc926b");
        }
      } else oxideSlab(model, false);
      metalPatch(model, mode === "methanation" ? "ni" : "ag");
    }
    return model;
  }

  function eq(mode,feed,lang) {
    if (mode==="adsorption") return formula[feed]+(lang==="ko"?" (기체) ⇌ ":" (gas) ⇌ ")+formula[feed]+(lang==="ko"?" (흡착)":" (adsorbed)");
    if (mode==="co2rr") return "CO₂ + 2H⁺ + 2e⁻ → CO + H₂O";
    if (mode==="methanation") return "CO₂ + 4H₂ → CH₄ + 2H₂O";
    return feed==="toluene"?"C₇H₈ + 9O₂ → 7CO₂ + 4H₂O":"CH₂O + O₂ → CO₂ + H₂O";
  }
  function stageNote(mode,material,stage,lang) {
    if (stage===2 && material==="joule")
      return (mode==="methanation"
        ?bl("전도성 지지체에서 전류가 열로 전환됩니다. 가열된 금속 표면에서 CO₂ 유래 흡착종이 수소화됩니다.", "Current heats the conductive support through electrical resistance. Adsorbed carbon species are hydrogenated on the heated metal.")
        :bl("전도성 지지체에 흐르는 전류가 저항열을 만듭니다. 이 열이 표면 산화 반응을 활성화합니다.", "Current through the conductive support generates resistive heat, which drives surface oxidation."))[lang];
    if (mode==="photo" && stage===2 && material==="heterojunction")
      return bl("빛으로 생성된 전자와 정공이 서로 다른 영역으로 이동하는 대표적인 전하 분리 경로를 보여줍니다.", "Light generates electrons and holes. The model shows a representative pathway in which they separate across the junction.")[lang];
    if (mode==="co2rr" && material==="copper" && stage===3)
      return bl("구리에서 가능한 여러 환원 생성물 중 CO가 탈착되는 경로입니다. 반쪽 반응에서 물도 생성됩니다.", "On copper, CO desorption is one possible branch among several products. Water also forms in this half-reaction.")[lang];
    return modes[mode].notes[stage][lang];
  }
  function make(tag,className,content) {
    const item=document.createElement(tag);
    if(className) item.className=className;
    if(content!==undefined) item.textContent=content;
    return item;
  }
  function button(cls,key,label,withText) {
    const btn=make("button",cls);
    btn.type="button";
    btn.setAttribute("aria-label",label);btn.title=label;btn.append(icon(key));
    if(withText)btn.append(make("span","",label));
    return btn;
  }
  function selectField(label,values,names,selected,lang) {
    const field=make("label","aqs-field");
    field.append(make("span","aqs-field-label",label));
    const select=make("select","aqs-select");
    values.forEach(v=>{
      const opt=make("option","",names[v][lang]);opt.value=v;select.append(opt);
    });
    select.value=selected;field.append(select);
    return {field,select};
  }

  function mount(container,options) {
    if(!container || typeof container.append!=="function") throw new TypeError("A viewer container element is required.");
    instances.get(container)?.destroy();
    const opts=options||{};
    const mode=Object.prototype.hasOwnProperty.call(modes,opts.mode)?opts.mode:"adsorption";
    const def=modes[mode],lang=opts.lang==="en"?"en":"ko";
    const tr=key=>text[key][lang];
    let material=def.materials.includes(opts.material)?opts.material:def.materials[0];
    let feed=def.feeds.includes(opts.molecule)?opts.molecule:def.feeds[0];
    let solid=buildSolid(mode,material);
    const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let playing=!(reduced && reduced.matches), progress=0, frameId=0, lastTime=null, destroyed=false;
    let lastStage=-1, width=0,height=0,dpr=1;
    const cameraStart={yaw:-.34,pitch:.31,zoom:1};
    const cam={...cameraStart};
    const events=[],pointers=new Map();
    function on(el,type,callback,opts) {
      el.addEventListener(type,callback,opts);events.push(()=>el.removeEventListener(type,callback,opts));
    }
    const root=make("section","aqsim");root.lang=lang;root.dataset.mode=mode;
    const settings=make("div","aqs-settings");
    const materialBox=selectField(tr("material"),def.materials,materialNames,material,lang);
    settings.append(materialBox.field);
    let feedBox;
    if(def.feeds.length>1) {
      feedBox=selectField(tr("feed"),def.feeds,moleculeNames,feed,lang);
      settings.append(feedBox.field);
    } else {
      const field=make("div","aqs-field aqs-fixed");
      field.append(make("span","aqs-field-label",tr("feed")),make("span","aqs-fixed-value",mode==="methanation"?"CO₂ + H₂":moleculeNames.co2[lang]));
      settings.append(field);
    }
    root.append(settings);
    const view=make("div","aqs-view"),canvas=make("canvas","aqs-canvas");
    canvas.tabIndex=0;canvas.setAttribute("aria-label",tr("camera"));canvas.setAttribute("role","img");
    canvas.textContent=tr("unavailable");view.append(canvas);
    const ctx=canvas.getContext("2d");
    const hint=make("span","aqs-orbit-hint");hint.append(icon("orbit"),make("span","",tr("orbit")));view.append(hint);
    const camTools=make("div","aqs-cam-tools");
    const plus=button("aqs-cam-btn","zoomIn",tr("zoomIn")),minus=button("aqs-cam-btn","zoomOut",tr("zoomOut")),reset=button("aqs-cam-btn","reset",tr("reset"));
    camTools.append(minus,plus,reset);view.append(camTools);
    const legend=make("div","aqs-legend");
    const elements=[["C","c"],["O","o"],["H","h"]];
    if (mode==="reactive") elements.push(["Mn","mn"]);
    elements.forEach(([label,k])=>{
      const item=make("span","aqs-element"),swatch=make("i","");swatch.style.backgroundColor=colors[k][1];item.append(swatch,make("span","",label));legend.append(item);
    });
    view.append(legend);
    const energy=make("span","aqs-energy");energy.hidden=true;view.append(energy);
    if(!ctx) view.append(make("p","aqs-fallback",tr("unavailable")));
    root.append(view);
    const navigation=make("div","aqs-nav");navigation.setAttribute("role","group");navigation.setAttribute("aria-label",tr("timeline"));
    const stepButtons=def.steps.map((s,i)=>{
      const b=make("button","aqs-phase",s[lang]);b.type="button";b.dataset.index=String(i);
      navigation.append(b);return b;
    });
    root.append(navigation);
    const detail=make("div","aqs-detail");
    const stepText=make("p","aqs-step-text");stepText.setAttribute("aria-live","polite");stepText.setAttribute("aria-atomic","true");
    const equation=make("div","aqs-equation");
    const equationLabel=make("span","aqs-field-label",tr(mode==="adsorption"?"phase":mode==="co2rr"?"half":"net"));
    equation.append(equationLabel);
    const equationValue=make("strong","",eq(mode,feed,lang));equation.append(equationValue);
    detail.append(stepText,equation);root.append(detail);
    const transport=make("div","aqs-transport");
    const play=button("aqs-play",playing?"pause":"play",tr(playing?"pause":"play"),true);
    const prev=button("aqs-nav-btn","previous",tr("previous"));
    const next=button("aqs-nav-btn","next",tr("next"));
    const scrub=make("input","aqs-scrub");
    scrub.type="range";scrub.min="0";scrub.max="1000";scrub.step="1";scrub.value="0";scrub.setAttribute("aria-label",tr("timeline"));
    transport.append(play,prev,scrub,next);root.append(transport);
    const footer=make("div","aqs-foot");footer.append(make("span","",tr("scheme")));
    const ref=make("a","aqs-reference",tr("see"));ref.href=def.source;ref.target="_blank";ref.rel="noopener noreferrer";ref.append(icon("source"));footer.append(ref);root.append(footer);
    container.append(root);
    function sync(force) {
      const phase=stageFor(progress);
      if (phase!==lastStage||force) {
        stepText.textContent=stageNote(mode,material,phase,lang);
        stepButtons.forEach((b,i)=>{
          if(i===phase)b.setAttribute("aria-current","step");else b.removeAttribute("aria-current");
          b.classList.toggle("aqs-past",i<phase);
        });
        root.dataset.stage=String(phase);
        energy.hidden=phase!==2||mode==="adsorption";
        energy.textContent=mode==="reactive"?bl("MnO₂ · 표면 산화","MnO₂ · surface oxidation")[lang]:mode==="photo"?tr("photon")+" · hν":mode==="co2rr"?tr("electrons")+" · e⁻":material==="joule"?tr("current")+" · P = I²R":tr("heat")+" · Δ";
        energy.dataset.kind=mode==="photo"?"photo":mode==="co2rr"?"co2rr":"heat";
        equationValue.textContent=eq(mode,feed,lang);
        if (mode==="reactive" && phase<2) {
          equationLabel.textContent=def.steps[phase][lang];
          equationValue.textContent=phase===0?formula[feed]+" (g)":formula[feed]+" (g) + * → "+formula[feed]+"*";
        } else if (mode==="reactive") equationLabel.textContent=tr("net");
        scrub.setAttribute("aria-valuetext",tr("stage")+" "+(phase+1)+" · "+def.steps[phase][lang]);
        lastStage=phase;
      }
      const choice=playing?"pause":progress>=1?"replay":"play";
      if (play.dataset.action!==choice) {
        play.replaceChildren(icon(choice),make("span","",tr(choice)));
        play.title=tr(choice);play.setAttribute("aria-label",tr(choice));play.dataset.action=choice;
      }
      const value=Math.round(progress*1000);
      scrub.value=String(value);scrub.style.setProperty("--aqs-progress",(value/10)+"%");
      prev.disabled=progress<=0;next.disabled=progress>=1;
      plus.disabled=cam.zoom>=1.80;minus.disabled=cam.zoom<=.66;
    }
    function draw() {
      if(ctx && width>0 && height>0) {
        ctx.setTransform(dpr,0,0,dpr,0,0);
        render(ctx,width,height,cam,solid,track(mode,material,feed,progress));
      }
    }
    function queue() {
      if(!frameId&&!destroyed&&!document.hidden) frameId=requestAnimationFrame(tick);
    }
    function tick(now) {
      frameId=0;
      if(destroyed||!root.isConnected)return;
      if(playing) {
        if(lastTime!==null)progress=limit(progress+Math.min(now-lastTime,90)/13500,0,1);
        lastTime=now;
        if(progress>=1){playing=false;lastTime=null;}
      }
      sync(false);draw();
      if(playing)queue();
    }
    function resize() {
      const box=canvas.getBoundingClientRect();
      width=box.width;height=box.height;dpr=limit(window.devicePixelRatio||1,1,2);
      const pw=Math.max(1,Math.round(width*dpr)),ph=Math.max(1,Math.round(height*dpr));
      if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
      queue();
    }
    function seek(t,halt=true) {
      progress=limit(t,0,1);if(halt)playing=false;lastTime=null;sync(false);queue();
    }
    function toggle() {
      if(!playing&&progress>=1)progress=0;
      playing=!playing;lastTime=null;sync(false);queue();
    }
    function zoom(value) {cam.zoom=limit(value,.66,1.8);sync(false);queue();}
    function orbit(dx,dy) {cam.yaw+=dx;cam.pitch=limit(cam.pitch+dy,-1.15,1.15);queue();}
    function resetCamera() {Object.assign(cam,cameraStart);sync(false);queue();}
    function changeSelection() {
      material=materialBox.select.value;feed=feedBox?feedBox.select.value:def.feeds[0];
      solid=buildSolid(mode,material);progress=0;lastTime=null;sync(true);queue();
    }
    on(materialBox.select,"change",changeSelection);
    if(feedBox)on(feedBox.select,"change",changeSelection);
    on(play,"click",toggle);
    on(prev,"click",()=>{const i=stageFor(progress);seek(stages[Math.max(0,i-1)]);});
    on(next,"click",()=>{const i=stageFor(progress);seek(stages[Math.min(3,i+1)]);});
    stepButtons.forEach((b,i)=>on(b,"click",()=>seek(stages[i])));
    on(scrub,"input",()=>seek(Number(scrub.value)/1000));
    on(plus,"click",()=>zoom(cam.zoom+.16));on(minus,"click",()=>zoom(cam.zoom-.16));on(reset,"click",resetCamera);
    function pinchDistance() {
      const p=Array.from(pointers.values());
      return p.length>=2?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0;
    }
    on(canvas,"pointerdown",e=>{
      if(e.pointerType==="mouse"&&e.button!==0)return;
      canvas.focus({preventScroll:true});pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      try{canvas.setPointerCapture(e.pointerId);}catch(error){/* Pointer capture may have ended. */}
      view.classList.add("aqs-dragging");
    });
    on(canvas,"pointermove",e=>{
      const before=pointers.get(e.pointerId);if(!before)return;
      const d=pinchDistance();
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pointers.size>1) {if(d>8)zoom(cam.zoom*pinchDistance()/d);}
      else orbit((e.clientX-before.x)*.009,(e.clientY-before.y)*.008);
    });
    function release(e) {pointers.delete(e.pointerId);view.classList.toggle("aqs-dragging",pointers.size>0);}
    on(canvas,"pointerup",release);on(canvas,"pointercancel",release);on(canvas,"lostpointercapture",release);
    on(canvas,"wheel",e=>{e.preventDefault();zoom(cam.zoom*Math.exp(-limit(e.deltaY,-150,150)*.0021));},{passive:false});
    on(canvas,"keydown",e=>{
      switch(e.key) {
        case "ArrowLeft":orbit(-.13,0);break;case "ArrowRight":orbit(.13,0);break;
        case "ArrowUp":orbit(0,.11);break;case "ArrowDown":orbit(0,-.11);break;
        case "+":case "=":zoom(cam.zoom+.14);break;case "-":case "_":zoom(cam.zoom-.14);break;
        case "Home":case "r":case "R":resetCamera();break;case " ":toggle();break;default:return;
      }
      e.preventDefault();
    });
    const observer=window.ResizeObserver?new ResizeObserver(resize):null;
    if(observer)observer.observe(view);
    on(window,"resize",resize);
    on(document,"visibilitychange",()=>{
      lastTime=null;
      if(document.hidden){if(frameId)cancelAnimationFrame(frameId);frameId=0;}
      else queue();
    });
    if(reduced) {
      const reduce=e=>{if(e.matches){playing=false;lastTime=null;sync(false);queue();}};
      if(reduced.addEventListener)on(reduced,"change",reduce);
      else if(reduced.addListener){reduced.addListener(reduce);events.push(()=>reduced.removeListener(reduce));}
    }
    const api={destroy(){
      if(destroyed)return;destroyed=true;
      if(frameId)cancelAnimationFrame(frameId);if(observer)observer.disconnect();
      events.forEach(remove=>remove());pointers.clear();root.remove();instances.delete(container);
    }};
    instances.set(container,api);
    sync(true);resize();
    return api;
  }
  window.AQMASimulation=Object.freeze({mount:mount});
})();

