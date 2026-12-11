(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const unit = x => clamp(x, 0, 1);
  const smooth = x => { x = unit(x); return x * x * (3 - 2 * x); };
  const mix = (a, b, t) => a + (b - a) * t;
  const noop = () => {};
  // Shadow, body and highlight colours. The source image controls the shading.
  const pigments = {
    carbon:     [[12,65,72], [54,183,160], [211,249,226]],
    materials:  [[55,35,90], [166,126,223], [240,222,255]],
    adsorption: [[86,51,19], [223,161,69], [255,231,175]],
    photo:      [[23,51,92], [82,161,225], [209,239,255]],
    thermal:    [[91,36,35], [223,111,89], [255,222,196]]
  };

  function grainColor(channels,pigment,glint,dark) {
    const luminance=(.213*channels[0]+.715*channels[1]+.072*channels[2])/255;
    const base=dark ? .10+.89*Math.pow(luminance,.74) : .025+.84*luminance;
    const tone=glint ? mix(base,glint===2?.99:.86,.68) : base;
    const segment=tone<.5?0:1, weight=tone*2-segment;
    const rgb=channels.map((original,j)=>{
      const tinted=mix(pigment[segment][j],pigment[segment+1][j],weight);
      const natural=dark?29+219*Math.pow(luminance,.65)+(original-255*luminance)*.32:original;
      return Math.round(clamp(mix(natural,tinted,.82),0,255));
    });
    return "rgb("+rgb.join(",")+")";
  }

  function randomSource(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function boxIn(element, origin) {
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return { x: rect.left - origin.left, y: rect.top - origin.top, w: rect.width, h: rect.height };
  }

  function contain(box, image) {
    if (!box || !image.naturalWidth) return null;
    const ratio = Math.min(box.w / image.naturalWidth, box.h / image.naturalHeight);
    const w = ratio * image.naturalWidth, h = ratio * image.naturalHeight;
    return { x: box.x + (box.w-w)/2, y: box.y + (box.h-h)/2, w, h };
  }

  function springState(count) {
    return {
      x: new Float32Array(count), y: new Float32Array(count),
      vx: new Float32Array(count), vy: new Float32Array(count),
    };
  }

  // The alpha channel defines both the external silhouette and the internal pores.
  // A shuffled stratified raster keeps every short prefix representative on small screens.
  function sampleMaterial(image, seed, pigment) {
    const aspect = image.naturalWidth / image.naturalHeight;
    const raster = document.createElement("canvas");
    raster.width = Math.round(310 * Math.min(1, aspect));
    raster.height = Math.round(310 * Math.min(1, 1/aspect));
    const ctx = raster.getContext("2d", {willReadFrequently:true});
    ctx.drawImage(image, 0, 0, raster.width, raster.height);
    const {data} = ctx.getImageData(0, 0, raster.width, raster.height);
    const occupied = [];
    for (let p = 0; p < data.length; p += 4) if (data[p+3] > 100) occupied.push(p/4);
    if (!occupied.length) throw Error("Empty material mask");
    const random = randomSource(seed);
    const count = Math.min(24900, occupied.length);
    const indices = new Uint32Array(count);
    for (let i=0; i<count; i++) indices[i] = occupied[Math.min(occupied.length-1, Math.floor((i+random())*occupied.length/count))];
    for (let i=count-1; i>0; i--) {
      const j = Math.floor(random()*(i+1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    const u=new Float32Array(count), v=new Float32Array(count), depth=new Float32Array(count), phase=new Float32Array(count);
    const color=new Uint16Array(count), palettes=[[],[]], bins=new Map();
    for (let i=0; i<count; i++) {
      const p=indices[i], k=p*4;
      u[i]=(p%raster.width+random())/raster.width;
      v[i]=(Math.floor(p/raster.width)+random())/raster.height;
      depth[i]=random(); phase[i]=random()*TAU;
      const r=data[k]>>4, g=data[k+1]>>4, b=data[k+2]>>4;
      const luminance=.213*data[k]+.715*data[k+1]+.072*data[k+2];
      const glint=luminance>62&&depth[i]>.963?(depth[i]>.988?2:1):0;
      const key=(r<<8)|(g<<4)|b|(glint<<12);
      if (!bins.has(key)) {
        const channels=[r,g,b].map(value=>value*16+7);
        bins.set(key,palettes[0].length);
        palettes[0].push(grainColor(channels,pigment,glint,false));
        palettes[1].push(grainColor(channels,pigment,glint,true));
      }
      color[i]=bins.get(key);
    }
    const dust=[grainColor([140,140,140],pigment,0,false),grainColor([165,165,165],pigment,0,true)];
    const glimmer=[grainColor([185,185,185],pigment,1,false),grainColor([205,205,205],pigment,1,true)];
    return {count,u,v,depth,phase,color,palettes,dust,glimmer,state:springState(count),coverage:occupied.length/(raster.width*raster.height)};
  }

  // Range gives the browser's actual wrapping, character positions and baselines
  // in the chosen Korean/English font, including nested text nodes and letter spacing.
  function textMask(element, origin, panelBox) {
    const box=boxIn(element,origin);
    if (!box) return null;
    const x=Math.floor(Math.max(-1,box.x-2,panelBox?.x??-Infinity));
    const y=Math.floor(Math.max(-1,box.y-2,panelBox?.y??-Infinity));
    const right=Math.ceil(Math.min(origin.width+1,box.x+box.w+2,panelBox?panelBox.x+panelBox.w:Infinity));
    const bottom=Math.ceil(Math.min(origin.height+1,box.y+box.h+2,panelBox?panelBox.y+panelBox.h:Infinity));
    if(right<=x||bottom<=y)return null;
    const mask=document.createElement("canvas");
    mask.width=right-x; mask.height=bottom-y;
    const c=mask.getContext("2d",{willReadFrequently:true});
    c.textBaseline="alphabetic";
    const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
    const range=document.createRange();
    let node;
    while((node=walker.nextNode())) {
      const style=getComputedStyle(node.parentElement);
      const px=parseFloat(style.fontSize);
      c.font=[style.fontStyle,style.fontWeight,style.fontSize,style.fontFamily].join(" ");
      c.fillStyle=style.color;
      const metrics=c.measureText("Hg한");
      const ascent=metrics.fontBoundingBoxAscent??px*.84;
      const descent=metrics.fontBoundingBoxDescent??px*.22;
      let pos=0;
      for(const glyph of node.textContent) {
        const start=pos; pos+=glyph.length;
        if(!glyph.trim())continue;
        range.setStart(node,start); range.setEnd(node,pos);
        const rect=range.getBoundingClientRect();
        if(!rect.width||!rect.height)continue;
        const baseline=rect.top-origin.top-y+(rect.height-ascent-descent)/2+ascent;
        c.fillText(glyph,rect.left-origin.left-x,baseline);
      }
    }
    const pixels=c.getImageData(0,0,mask.width,mask.height).data, ink=[];
    for(let i=3;i<pixels.length;i+=4)if(pixels[i]>73)ink.push((i-3)/4);
    return ink.length?{mask,x,y,ink,color:getComputedStyle(element).color}:null;
  }

  function glyphFlight(node,board,origin,budget) {
    const source=textMask(node.querySelector(".atlas-node-title"),origin);
    const panel=board.querySelector(".atlas-detail"), clip=boxIn(panel,origin);
    if(!source||!clip)return null;
    const targets=[".atlas-material-name","#atlas-detail-title",".atlas-detail-copy"]
      .map(selector=>textMask(panel.querySelector(selector),origin,clip)).filter(Boolean);
    if(!targets.length)return null;
    const weight=targets.reduce((sum,mask)=>sum+mask.ink.length,0);
    const random=randomSource(136089);
    const grains=[];
    for(const target of targets) {
      const count=Math.max(45,Math.round(budget*target.ink.length/weight));
      const diameter=clamp(Math.sqrt(target.ink.length/count)*.94,.76,2.6);
      for(let i=0;i<count;i++) {
        const a=source.ink[Math.floor(random()*source.ink.length)];
        const b=target.ink[Math.min(target.ink.length-1,Math.floor((i+random())*target.ink.length/count))];
        const endY=target.y+Math.floor(b/target.mask.width)+.5;
        grains.push({
          x0:source.x+a%source.mask.width+.5,y0:source.y+Math.floor(a/source.mask.width)+.5,
          x1:target.x+b%target.mask.width+.5,y1:endY,
          phase:random()*TAU,noise:random()*2-1,depth:random(),diameter,color:target.color,
          delay:.035+random()*.085+.04*(endY-clip.y)/clip.h,
        });
      }
    }
    return {source,targets,grains};
  }

  const emptyApi = done => ({select:id=>done?.(id),reset:noop,sync:noop,setPaused:noop,destroy:noop});

  function create({canvas,board,nodes,onComplete}) {
    const ctx=canvas?.getContext("2d");
    if(!ctx||!board||!nodes?.length)return emptyApi(onComplete);
    const entries=Array.from(nodes,(node,index)=>({
      node, index,id:node.dataset.atlasNode,portrait:node.querySelector(".atlas-portrait"),
      image:node.querySelector(".atlas-portrait img"),model:null,box:null,failed:false,
    }));
    const byId=new Map(entries.map(entry=>[entry.id,entry]));
    const compactQuery=matchMedia("(max-width: 700px)");
    const ambient=springState(180);
    const random=randomSource(957643);
    const motes=Array.from({length:180},(_,i)=>({
      material:i%entries.length,background:i%6===0,
      phase:random(),band:random()*2-1,spread:random()*2-1,depth:random(),
    }));
    let active="", flight=null, selectedBox=null, ready=false, disposed=false, paused=false;
    let visible=false, pageVisible=true, width=0,height=0,dpr=1,small=compactQuery.matches;
    let dark=true,ink="",accent="",origin=null,frame=0,lastStamp=0,localTime=0,layoutDirty=true;
    let marks=[],lastPointer=null,activeTouch=null,wakeUntil=0;
    const scratch={x:0,y:0};

    function displayState() {
      board.classList.toggle("atlas-particles-ready",ready);
      board.classList.toggle("atlas-in-flight",!!flight);
    }
    function complete(notify=true) {
      flight=null;
      displayState();
      if(notify&&active)onComplete?.(active);
    }
    function canDraw() { return !disposed && visible && pageVisible && !document.hidden && width>0 && height>0; }
    function rate() { return small?24:30; }

    function geometry() {
      origin=canvas.getBoundingClientRect();
      width=origin.width; height=origin.height; small=compactQuery.matches;
      dpr=Math.min(window.devicePixelRatio||1,small?1.4:1.7);
      const w=Math.round(width*dpr),h=Math.round(height*dpr);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      dark=document.documentElement.dataset.theme==="dark";
      ink=dark?"#e9e6eb":"#37383a"; accent=dark?"#d7f858":"#718300";
      for(const entry of entries) {
        entry.box=entry.image?contain(boxIn(entry.image,origin)||boxIn(entry.portrait,origin),entry.image):null;
      }
      selectedBox=null;
      const selected=byId.get(active),focus=board.querySelector(".atlas-focus-portrait");
      if(selected&&focus)selectedBox=contain(boxIn(focus.querySelector?.("img"),origin)||boxIn(focus,origin),selected.image);
      ready=width>0&&height>0&&(!active||!!selectedBox)&&entries.every(entry=>entry.model&&entry.box);
      if(flight) {
        if(ready&&selectedBox) flight.text=glyphFlight(selected.node,board,origin,small?1550:2900);
        else complete();
      }
      layoutDirty=false; displayState();
    }

    function queueFrame() {
      if(!frame&&!disposed&&visible&&pageVisible&&!document.hidden)frame=requestAnimationFrame(tick);
    }
    function sync() {
      if(disposed)return;
      layoutDirty=true;
      if(!visible||!pageVisible||document.hidden) {
        if(flight)complete();
        cancelAnimationFrame(frame);frame=0;lastStamp=0;
      }
      queueFrame();
    }
    function loadImage(entry) {
      if(disposed||entry.model||entry.failed||!entry.image?.naturalWidth)return;
      try { entry.model=sampleMaterial(entry.image,230501+entry.index*33,pigments[entry.id]); }
      catch { entry.failed=true; }
      sync();
    }
    const imageListeners=entries.map(entry=>{
      const loaded=()=>loadImage(entry);
      entry.image?.addEventListener("load",loaded);
      if(entry.image?.complete)loaded();
      return loaded;
    });

    function motionPoint(event) {
      if(disposed||paused||!visible||document.hidden||!origin)return;
      const touch=event.pointerType==="touch";
      if(touch&&event.pointerId!==activeTouch)return;
      const bounds=canvas.getBoundingClientRect();
      const x=event.clientX-bounds.left,y=event.clientY-bounds.top,time=performance.now();
      if(x<0||x>width||y<0||y>height){lastPointer=null;return;}
      if(!lastPointer||lastPointer.id!==event.pointerId) {
        lastPointer={x,y,time,id:event.pointerId};
        return;
      }
      const dx=x-lastPointer.x,dy=y-lastPointer.y,len=Math.hypot(dx,dy);
      if(len<1.8)return;
      const speed=clamp(len/clamp(time-lastPointer.time,8,60),.08,2.8);
      const radius=(small?31:43)+(small?10:16)*Math.min(speed,1.8);
      marks.push({
        x:lastPointer.x,y:lastPointer.y,dx,dy,len2:len*len,ux:dx/len,uy:dy/len,
        left:Math.min(x,lastPointer.x)-radius,right:Math.max(x,lastPointer.x)+radius,
        top:Math.min(y,lastPointer.y)-radius,bottom:Math.max(y,lastPointer.y)+radius,
        radius,time,strength:(.27+.66*Math.min(speed,1.65))*Math.min(1,len/12)*(touch?.80:1),
        decay:1,
      });
      if(marks.length>(small?10:16))marks.shift();
      lastPointer={x,y,time,id:event.pointerId};
      wakeUntil=time+2100;queueFrame();
    }
    function move(event) {
      const batch=event.getCoalescedEvents?.();
      if(batch?.length) { for(const e of batch)motionPoint(e); }
      else motionPoint(event);
    }
    function down(e){if(e.pointerType==="touch"){activeTouch=e.pointerId;lastPointer=null;motionPoint(e);}}
    function up(e){if(e.pointerId===activeTouch){activeTouch=null;lastPointer=null;}}
    function leave(){lastPointer=null;}
    function spring(state,i,x,y,depth,dt,segments=marks) {
      let goalX=0,goalY=0;
      for(const s of segments) {
        if(x<s.left||x>s.right||y<s.top||y>s.bottom)continue;
        const progress=unit(((x-s.x)*s.dx+(y-s.y)*s.dy)/s.len2);
        const ox=x-(s.x+progress*s.dx),oy=y-(s.y+progress*s.dy);
        const d2=ox*ox+oy*oy,r2=s.radius*s.radius;
        if(d2>=r2)continue;
        const f=1-d2/r2;
        const side=(-s.uy*ox+s.ux*oy)>=0?1:-1;
        const curl=.20*Math.sin(progress*5+depth*4+(1-s.decay)*4);
        const force=f*f*s.decay*s.strength*s.radius*(.63+depth*.55);
        goalX+=force*(-s.uy*side+s.ux*(.49+curl));
        goalY+=force*( s.ux*side+s.uy*(.49+curl));
      }
      if(goalX===0&&goalY===0&&!state.x[i]&&!state.y[i]&&!state.vx[i]&&!state.vy[i]){
        scratch.x=scratch.y=0;return;
      }
      const max=small?48:75,mag2=goalX*goalX+goalY*goalY;
      if(mag2>max*max){const scale=max/Math.sqrt(mag2);goalX*=scale;goalY*=scale;}
      if(dt>0) {
        // Integrate in at most 1/60 s steps, including low-frame-rate touch screens.
        const steps=Math.ceil(dt*60), step=dt/steps;
        for(let n=0;n<steps;n++){
          state.vx[i]+=((goalX-state.x[i])*119-state.vx[i]*16)*step;
          state.vy[i]+=((goalY-state.y[i])*119-state.vy[i]*16)*step;
          state.x[i]+=state.vx[i]*step;state.y[i]+=state.vy[i]*step;
        }
      }
      scratch.x=state.x[i]; scratch.y=state.y[i];
    }

    function overviewCount(entry) {
      const m=entry.model,b=entry.box;
      return Math.min(m.count, Math.round(clamp(b.w*b.h*m.coverage/(small?1.70:1.38),small?650:1350,small?3100:14900)));
    }
    function focusedCount(entry) {
      const b=selectedBox,m=entry.model;
      return Math.min(m.count,Math.round(clamp(b.w*b.h*m.coverage/1.70,small?1800:4200,small?4550:23000)));
    }
    function dot(x,y,diameter) {
      if(diameter<2.20){ctx.fillRect(x-diameter*.5,y-diameter*.5,diameter,diameter);return;}
      ctx.beginPath();ctx.arc(x,y,diameter*.5,0,TAU);ctx.fill();
    }

    function grainScale(box,m,count) {
      return clamp(Math.sqrt(box.w*box.h*m.coverage/count)*1.01,.76,small?1.85:1.61);
    }
    function restStamp(entry,box,count) {
      const w=Math.max(1,Math.round(box.w*dpr)),h=Math.max(1,Math.round(box.h*dpr));
      const key=[w,h,count,dark].join("/");
      if(entry.stamp?.key===key)return entry.stamp.canvas;
      const sprite=document.createElement("canvas");
      sprite.width=w;sprite.height=h;
      const c=sprite.getContext("2d");
      c.setTransform(w/box.w,0,0,h/box.h,0,0);
      const m=entry.model,palette=m.palettes[dark?1:0],diameter=grainScale(box,m,count);
      for(let i=0;i<count;i++) {
        const d=diameter*(.75+.44*m.depth[i]),x=m.u[i]*box.w,y=m.v[i]*box.h;
        c.fillStyle=palette[m.color[i]];
        if(dark&&m.depth[i]>.985) {
          c.globalAlpha=.105;c.fillRect(x-d*1.32,y-d*1.32,d*2.64,d*2.64);
        }
        c.globalAlpha=.80+.20*m.depth[i];
        c.fillRect(x-d*.5,y-d*.5,d,d);
      }
      entry.stamp={key,canvas:sprite};
      return sprite;
    }

    function drawBody(entry,box,count,dt,now,opacity=1,scatter=0) {
      const m=entry.model,palette=m.palettes[dark?1:0],state=m.state;
      const segments=paused?[]:marks.filter(s=>s.right>=box.x&&s.left<=box.x+box.w&&s.bottom>=box.y&&s.top<=box.y+box.h);
      if(segments.length) entry.relaxUntil=segments[segments.length-1].time+1650;
      const wake=now<wakeUntil&&now<(entry.relaxUntil||0)&&!paused;
      if(!wake&&!scatter) {
        if(entry.wasStirred) {
          state.x.fill(0);state.y.fill(0);state.vx.fill(0);state.vy.fill(0);entry.wasStirred=false;
        }
        const shift=paused?0:Math.sin(localTime*.44+entry.index)*.24;
        ctx.globalAlpha=opacity;
        ctx.drawImage(restStamp(entry,box,count),box.x+shift,box.y,box.w,box.h);
        ctx.globalAlpha=1;
        return;
      }
      entry.wasStirred=wake;
      const diameter=grainScale(box,m,count);
      const time=localTime*.58;
      for(let i=0;i<count;i++){
        const p=m.phase[i],dep=m.depth[i],u=m.u[i],v=m.v[i];
        const breath=paused?0:Math.sin(time+p+u*3)*.48;
        let x=box.x+box.w*u+breath*dep;
        let y=box.y+box.h*v+(paused?0:Math.cos(time*.78+p+v*3)*dep*.38);
        if(wake) { spring(state,i,x,y,dep,dt,segments);x+=scratch.x;y+=scratch.y; }
        else if(state.x[i]||state.y[i]){state.x[i]=state.y[i]=state.vx[i]=state.vy[i]=0;}
        if(scatter){x+=Math.cos(p)*scatter*(.35+dep);y+=Math.sin(p)*scatter*(.35+dep);}
        const d=diameter*(.75+.44*dep);
        ctx.fillStyle=palette[m.color[i]];
        if(dark&&dep>.985){ctx.globalAlpha=opacity*.105;ctx.fillRect(x-d*1.32,y-d*1.32,d*2.64,d*2.64);}
        ctx.globalAlpha=opacity*(.8+.2*dep);
        dot(x,y,d);
      }
      ctx.globalAlpha=1;
    }

    function drawAmbient(dt,now,opacity) {
      if(opacity<.005)return;
      const n=small?72:155, wake=now<wakeUntil&&!paused;
      const t=localTime*.009;
      for(let i=0;i<n;i++){
        const p=motes[i],entry=entries[p.material],box=entry.box;
        const u=(p.phase+t*(.6+p.depth))%1;
        const sway=Math.sin(TAU*(u+p.phase))*.085;
        let x=p.background?width*(1.22*u-.11):box.x+box.w*(.5+p.band*(.59+.26*u)+sway);
        let y=p.background?height*(.5+.45*p.spread+sway):box.y+box.h*(.99-1.15*u+.28*p.spread-.13*p.band);
        let bright=0;
        if(wake){spring(ambient,i,x,y,p.depth,dt);x+=scratch.x;y+=scratch.y;bright=unit((Math.abs(scratch.x)+Math.abs(scratch.y))/25);}
        else if(ambient.x[i]||ambient.y[i])ambient.x[i]=ambient.y[i]=ambient.vx[i]=ambient.vy[i]=0;
        ctx.fillStyle=p.background?(i%4===0?accent:ink):entry.model.dust[dark?1:0];
        ctx.globalAlpha=opacity*Math.sin(u*Math.PI)*(.17+.29*p.depth+.31*bright);
        dot(x,y,.65+p.depth*(small?.9:1.25));
      }
      ctx.globalAlpha=1;
    }

    function transportMaterial(entry,progress) {
      const m=entry.model, from=entry.box, to=selectedBox;
      const sourceCount=overviewCount(entry), count=focusedCount(entry);
      const startDiameter=grainScale(from,m,sourceCount);
      const endDiameter=grainScale(to,m,count);
      const radius=clamp(Math.max(from.w,from.h)*.57,small?23:38,small?55:106);
      const palette=m.palettes[dark?1:0];
      for(let i=0;i<count;i++) {
        const u=m.u[i],v=m.v[i],depth=m.depth[i],phase=m.phase[i];
        const stagger=.065*depth+.035*(1-v);
        const q=unit((progress-stagger)/(1-stagger));
        const travel=smooth((q-.115)/.76);
        const billow=smooth(q/.225)*(1-smooth((q-.58)/.39));
        const arc=Math.sin(Math.PI*travel), angle=phase+billow*1.28+u*1.7;
        const x0=from.x+from.w*u+m.state.x[i], y0=from.y+from.h*v+m.state.y[i];
        const x1=to.x+to.w*u, y1=to.y+to.h*v;
        const dx=radius*(.23+.91*depth)*Math.cos(angle)+(u-.5)*radius*.75;
        const dy=radius*(.24+.89*depth)*Math.sin(angle)+(v-.5)*radius*.55;
        const x=mix(x0,x1,travel)+dx*billow-arc*Math.min(width*.045,38);
        const y=mix(y0,y1,travel)+dy*billow+arc*Math.min(height*.12,68);
        const density=i<sourceCount?1:smooth((q-.045)/.32);
        ctx.globalAlpha=(.80+.20*depth)*density;
        ctx.fillStyle=depth>.979&&billow>.35?m.glimmer[dark?1:0]:palette[m.color[i]];
        dot(x,y,mix(startDiameter,endDiameter,travel)*(.75+.44*depth)*(1-billow*.17));
      }
      ctx.globalAlpha=1;
    }

    function transportGlyphs(text,progress,dustColor) {
      if(!text)return;
      if(progress<.20) {
        ctx.globalAlpha=1-smooth(progress/.20);
        ctx.drawImage(text.source.mask,text.source.x,text.source.y);
      }
      const curl=small?31:57;
      for(const point of text.grains) {
        const q=unit((progress-point.delay)/(1-point.delay-.008));
        const flightTime=smooth((q-.07)/.83);
        const lift=smooth(q/.25)*(1-smooth((q-.59)/.37));
        const arc=Math.sin(Math.PI*flightTime);
        const angle=point.phase+q*2.1;
        const x=mix(point.x0,point.x1,flightTime)
          +Math.cos(angle)*curl*(.32+.78*point.depth)*lift+arc*Math.min(44,width*.047);
        const y=mix(point.y0,point.y1,flightTime)
          +Math.sin(angle)*curl*(.37+.74*point.depth)*lift-arc*Math.min(86,height*.19);
        ctx.globalAlpha=(.67+.33*point.depth)*(1-.35*smooth((progress-.90)/.1));
        ctx.fillStyle=q<.12?text.source.color:q>.78?point.color:point.noise>.46?dustColor:ink;
        dot(x,y,mix(1.05,point.diameter,flightTime)*(.78+.42*point.depth));
      }
      if(progress>.84) {
        ctx.globalAlpha=smooth((progress-.84)/.16);
        for(const target of text.targets)ctx.drawImage(target.mask,target.x,target.y);
      }
      ctx.globalAlpha=1;
    }

    function paint(dt,stamp) {
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.clearRect(0,0,width,height);
      if(!ready)return;
      localTime+=dt;
      marks=marks.filter(mark=>stamp-mark.time<940);
      for(const mark of marks) mark.decay=Math.exp(-Math.max(0,stamp-mark.time)/250);
      if(forceSettle())return;
      if(flight) {
        flight.elapsed+=dt*1000;
        const progress=unit(flight.elapsed/flight.duration);
        const otherOpacity=flight.fromMap?1-smooth(progress/.34):0;
        drawAmbient(dt,stamp,otherOpacity);
        if(otherOpacity>.005) {
          for(const entry of entries)if(entry.id!==active) {
            drawBody(entry,entry.box,overviewCount(entry),dt,stamp,otherOpacity);
          }
        }
        const selected=byId.get(active);
        transportMaterial(selected,progress);
        transportGlyphs(flight.text,progress,selected.model.dust[dark?1:0]);
        if(progress>=1) {
          // Replace the sampled glyphs with their original selectable DOM text.
          complete();
          if(!disposed) {
            ctx.clearRect(0,0,width,height);
            const entry=byId.get(active);
            if(entry&&selectedBox)drawBody(entry,selectedBox,focusedCount(entry),0,stamp);
          }
        }
      } else if(active) {
        const entry=byId.get(active);
        if(selectedBox)drawBody(entry,selectedBox,focusedCount(entry),dt,stamp);
      } else {
        drawAmbient(dt,stamp,1);
        for(const entry of entries)drawBody(entry,entry.box,overviewCount(entry),dt,stamp);
      }
    }
    function forceSettle() {
      if(!flight||selectedBox&&byId.get(active))return false;
      complete();
      return true;
    }
    function tick(stamp) {
      frame=0;
      if(disposed||!visible||!pageVisible||document.hidden)return;
      if(layoutDirty)geometry();
      if(!canDraw()||!ready)return;
      if(!lastStamp||stamp-lastStamp>=1000/rate()-1||paused) {
        const dt=!lastStamp||paused?0:Math.min((stamp-lastStamp)/1000,.075);
        lastStamp=stamp;
        paint(dt,stamp);
      }
      if(!paused)queueFrame();
    }
    function settleNow() {
      if(flight)complete();
      cancelAnimationFrame(frame);frame=0;lastStamp=0;
      marks=[];wakeUntil=0;lastPointer=null;
    }
    function select(id) {
      if(disposed)return;
      if(!byId.has(id)){reset();return;}
      if(active===id&&flight)return;
      const fromMap=!active;
      flight=null;
      active=id;
      // The caller has already updated the right-panel DOM and the left slot.
      // Removing the transition flag before measurement keeps glyph colours real.
      displayState();geometry();
      if(paused||!ready||!selectedBox||!canDraw()) {
        complete();lastStamp=0;queueFrame();return;
      }
      flight={elapsed:0,duration:small?1350:1600,fromMap,
        text:glyphFlight(byId.get(id).node,board,origin,small?1550:2900)};
      marks=[];wakeUntil=0;lastPointer=null;
      displayState();
      paint(0,performance.now());
      lastStamp=0;queueFrame();
    }
    function reset() {
      if(disposed)return;
      active="";flight=null;selectedBox=null;marks=[];wakeUntil=0;lastPointer=null;
      displayState();lastStamp=0;sync();
    }
    function setPaused(value) {
      if(disposed)return;
      paused=Boolean(value);
      if(paused)settleNow();
      lastStamp=0;sync();
    }
    function pageHide(){pageVisible=false;settleNow();}
    function pageShow(){pageVisible=true;sync();}
    function visibility(){if(document.hidden)settleNow();else sync();}
    const headerHeight=Math.round(document.querySelector(".site-head")?.getBoundingClientRect().height||0);
    const intersection=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting&&entry.intersectionRatio>0;
      if(!visible)settleNow();else sync();
    },{rootMargin:"-"+headerHeight+"px 0px 0px"});
    const resize=new ResizeObserver(sync);
    resize.observe(board);
    for(const entry of entries)if(entry.portrait)resize.observe(entry.portrait);
    const focus=board.querySelector(".atlas-focus-portrait");
    if(focus)resize.observe(focus);
    intersection.observe(board);
    board.addEventListener("pointermove",move,{passive:true});
    board.addEventListener("pointerdown",down,{passive:true});
    board.addEventListener("pointerup",up,{passive:true});
    board.addEventListener("pointercancel",up,{passive:true});
    board.addEventListener("pointerleave",leave,{passive:true});
    board.addEventListener("scroll",sync,{capture:true,passive:true});
    compactQuery.addEventListener("change",sync);
    document.addEventListener("visibilitychange",visibility);
    document.fonts?.addEventListener("loadingdone",sync);
    document.fonts?.ready.then(()=>{if(!disposed)sync();});
    window.addEventListener("pagehide",pageHide);
    window.addEventListener("pageshow",pageShow);
    window.addEventListener("aqma-themechange",sync);
    return {select,reset,sync,setPaused,destroy() {
      disposed=true;flight=null;ready=false;
      displayState();cancelAnimationFrame(frame);
      intersection.disconnect();resize.disconnect();
      board.removeEventListener("pointermove",move);
      board.removeEventListener("pointerdown",down);
      board.removeEventListener("pointerup",up);
      board.removeEventListener("pointercancel",up);
      board.removeEventListener("pointerleave",leave);
      board.removeEventListener("scroll",sync,true);
      compactQuery.removeEventListener("change",sync);
      document.removeEventListener("visibilitychange",visibility);
      document.fonts?.removeEventListener("loadingdone",sync);
      window.removeEventListener("pagehide",pageHide);
      window.removeEventListener("pageshow",pageShow);
      window.removeEventListener("aqma-themechange",sync);
      for(let i=0;i<entries.length;i++)entries[i].image?.removeEventListener("load",imageListeners[i]);
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
    }};
  }
  window.AQMA_MATERIAL_PARTICLES={create};
})();
