(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const copy = {
    ko: {
      affiliation: "한양대학교 건설환경공학과",
      name: "대기질 및 소재응용 연구실",
      intro: "공기 중 오염물질을 측정하고, 다공성 소재와 촉매가 이를 어떻게 포집하고 전환하는지 연구합니다.",
      explore: "연구 소재 지도 보기",
      motion: "입자 애니메이션",
      pause: "입자 움직임 일시 정지",
      play: "입자 움직임 재생",
    },
    en: {
      affiliation: "Hanyang University · Civil & Environmental Engineering",
      name: "Air Quality & Materials Application Lab",
      intro: "We measure airborne pollutants and study how porous materials and catalysts capture and transform them.",
      explore: "Explore the materials atlas",
      motion: "Particle animation",
      pause: "Pause particle motion",
      play: "Play particle motion",
    },
  };

  function markup(language) {
    const lang = language === "en" ? "en" : "ko";
    const words = copy[lang];
    return `<section class="aqma-hero" lang="${lang}" aria-labelledby="aqma-home-heading">
      <div class="aqma-hero__field" aria-hidden="true"><canvas></canvas></div>
      <div class="wrap aqma-hero__inner"><div class="aqma-hero__copy">
        <p class="aqma-hero__affiliation">${words.affiliation}</p>
        <h1 class="aqma-hero__title" id="aqma-home-heading"><span class="aqma-hero__wordmark" lang="en">AQMA <span class="aqma-hero__accent">Lab</span></span> <span class="aqma-hero__name">${words.name}</span></h1>
        <p class="aqma-hero__intro">${words.intro}</p>
        <button type="button" class="aqma-hero__explore" data-hero-explore>${words.explore}</button>
      </div></div>
      <button type="button" class="aqma-hero__motion" data-hero-motion aria-label="${words.motion}" hidden></button>
    </section>`;
  }

  function particles(count) {
    // A fixed seed gives the resting illustration the same composition on first paint.
    let seed = 276043507;
    function random() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    return Array.from({ length: count }, () => {
      const loose = random() < .13;
      let cross = random() * 2 - 1;
      if (!loose && random() < .74) {
        const ridge = Math.round(cross * 3) / 3;
        cross = ridge + (random() + random() - 1) * .095;
      }
      const depth = random();
      const shadow = random();
      return {
        position: random(),
        speed: .007 + random() * .004,
        cross,
        branch: random() < .25 ? 1 : 0,
        spread: .95 + (random() - .5) * (loose ? 1.02 : .14),
        side: (random() + random() - 1) * (loose ? .09 : .015),
        drift: (random() + random() - 1) * (loose ? .13 : .016),
        size: .84 + depth * depth * 1.75 + (loose && depth > .94 ? 1.1 : 0),
        opacity: (.62 + shadow * .37) * (loose ? .57 : 1),
        tint: random(),
      };
    });
  }

  const inks = {
    dark: ["#c4bdca", "#e7e5dc", "#d9f76c", "#b1bd86", "#a99dc8"],
    light: ["#68676e", "#53574e", "#718519", "#9ea95c", "#887d99"],
  };
  const pauseIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 3.8h3.1v12.4H5.5zm5.9 0h3.1v12.4h-3.1z"/></svg>';
  const playIcon = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5.6 3.3 10.4 6.7-10.4 6.7z"/></svg>';

  function mount(section) {
    if (!section) return () => {};
    const field = section.querySelector(".aqma-hero__field");
    const canvas = field.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const words = copy[section.lang] || copy.ko;
    const motionButton = section.querySelector("[data-hero-motion]");
    const explore = section.querySelector("[data-hero-explore]");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = matchMedia("(hover: hover) and (pointer: fine)");

    function exploreMaterials() {
      const atlas = section.parentElement.querySelector(".material-atlas");
      if (!atlas) return;
      const heading = atlas.querySelector("h2, h1");
      if (heading) {
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
      }
      const headerHeight = document.querySelector(".site-head")?.getBoundingClientRect().height || 0;
      window.scrollBy({ top: atlas.getBoundingClientRect().top - headerHeight, behavior: reduced.matches ? "instant" : "smooth" });
    }
    explore.addEventListener("click", exploreMaterials);
    if (!ctx) return () => explore.removeEventListener("click", exploreMaterials);

    // Adjacent sections of the current share a centre, width and roll. Sampling this
    // backbone once per frame leaves only the local fold to evaluate for each grain.
    const divisions = 160;
    const centres = new Float32Array(divisions + 1);
    const widths = new Float32Array(divisions + 1);
    const rolls = new Float32Array(divisions + 1);
    const branches = new Float32Array(divisions + 1);
    const sections = 40, bands = 12, stride = (sections + 1) * 2;
    const sheet = new Float32Array((bands + 1) * stride);
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, weight: 0, inside: false };
    let grains = [], width = 0, height = 0, pixels = 1, compact = false;
    let visible = false, paused = false, inPage = true, disposed = false;
    let frame = 0, lastFrame = 0, elapsed = 0;
    let colors = inks[document.documentElement.dataset.theme] || inks.light;
    const haze = document.createElement("canvas");
    const hazeCtx = haze.getContext("2d");
    let mist, refreshMist = -1;

    function mistPalette() {
      if (!width || !height) return;
      haze.width = Math.ceil(width / 8);
      haze.height = Math.ceil(height / 8);
      hazeCtx.setTransform(haze.width / width, 0, 0, haze.height / height, 0, 0);
      const dark = colors === inks.dark;
      const warm = dark ? "216,236,154" : "101,118,57";
      const silver = dark ? "212,206,224" : "119,111,134";
      mist = hazeCtx.createLinearGradient(0, 0, width, 0);
      mist.addColorStop(0, "rgba(" + silver + ",0)");
      mist.addColorStop(.20, "rgba(" + silver + ",.62)");
      mist.addColorStop(.52, "rgba(" + warm + ",1)");
      mist.addColorStop(.79, "rgba(" + silver + ",.85)");
      mist.addColorStop(1, "rgba(" + silver + ",.18)");
      refreshMist = -1;
    }

    // A low-opacity sheet conveys the density of the smallest unresolved grains.
    // Its folds follow the same stream surfaces as the individually drawn motes.
    function drawMist() {
      hazeCtx.clearRect(0, 0, width, height);
      hazeCtx.fillStyle = mist;
      for (let family = 0; family < 2; family++) {
        for (let band = 0; band <= bands; band++) {
          const cross = band * 2 / bands - 1;
          for (let j = 0; j <= sections; j++) {
            const u = j / sections, i = j * (divisions / sections), k = band * stride + j * 2;
            const roll = rolls[i], angle = roll + cross * 1.87 + family * 1.23;
            const edge = Math.sin(angle), depth = Math.cos(angle), radius = widths[i] * (.81 + cross * .15);
            sheet[k] = width * (-.075 + 1.15 * u) + radius * (.44 * depth + .09 * edge);
            sheet[k+1] = centres[i] + radius * (edge + .16 * Math.sin(2 * angle - roll * .5)) + family * branches[i];
          }
        }
        for (let band = 0; band < bands; band++) {
          const start = band * stride, end = start + stride;
          hazeCtx.beginPath();
          hazeCtx.moveTo(sheet[start], sheet[start+1]);
          for (let k = start + 2; k < end; k+=2) hazeCtx.lineTo(sheet[k], sheet[k+1]);
          for (let k = end + stride - 2; k >= end; k-=2) hazeCtx.lineTo(sheet[k], sheet[k+1]);
          hazeCtx.closePath();
          hazeCtx.globalAlpha = family ? .028 : .044 + .02 * Math.cos(band * .51);
          hazeCtx.fill();
        }
      }
    }

    function draw(dt) {
      if (!width || !height) return;
      elapsed += dt;
      const blend = 1 - Math.exp(-dt * 7);
      pointer.x += (pointer.targetX - pointer.x) * blend;
      pointer.y += (pointer.targetY - pointer.y) * blend;
      pointer.weight += ((pointer.inside ? 1 : 0) - pointer.weight) * blend;
      ctx.setTransform(pixels, 0, 0, pixels, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const breath = elapsed * .115;
      const scale = Math.min(height, width * .88);
      for (let i = 0; i <= divisions; i++) {
        const u = i / divisions;
        const wave = u * TAU;
        const envelope = Math.sin(Math.PI * u);
        centres[i] = height * (.55 - .12 * u + .15 * Math.cos(wave * .91 - .22)
          + .065 * Math.sin(wave * 1.48 + .57 + .16 * Math.sin(breath)));
        widths[i] = scale * (.065 + .245 * envelope + .035 * Math.sin(wave * 1.4 + .3));
        rolls[i] = -1.18 + 5.65 * u + .89 * Math.sin(wave * 1.15 - .68 + .13 * Math.sin(breath))
          + .10 * Math.sin(breath + wave * 1.25);
        branches[i] = scale * .11 * envelope * Math.sin(wave * 1.19 - .72);
      }
      if (elapsed >= refreshMist) {
        drawMist();
        refreshMist = elapsed + .15;
      }
      ctx.drawImage(haze, 0, 0, width, height);
      const reach = Math.min(165, Math.max(86, width * .19));
      const reachSquared = reach * reach;
      const respond = pointer.weight > .006;
      for (const grain of grains) {
        const u = (grain.position + elapsed * grain.speed) % 1;
        const idx = u * divisions, k = Math.floor(idx), f = idx - k;
        const centre = centres[k] + (centres[k+1] - centres[k]) * f;
        const breadth = widths[k] + (widths[k+1] - widths[k]) * f;
        const roll = rolls[k] + (rolls[k+1] - rolls[k]) * f;
        const branch = branches[k] + (branches[k+1] - branches[k]) * f;
        const angle = roll + grain.cross * 1.87 + grain.branch * 1.23;
        const depth = Math.cos(angle);
        const edge = Math.sin(angle);
        const radius = breadth * grain.spread * (.81 + grain.cross * .15);
        let x = width * (-.075 + 1.15 * u) + radius * (.44 * depth + .09 * edge) + width * grain.side;
        let y = centre + radius * (edge + .16 * Math.sin(2 * angle - roll*.5))
          + grain.branch * branch + height * grain.drift;
        if (respond) {
          const dx = x - pointer.x, dy = y - pointer.y, d2 = dx*dx + dy*dy;
          if (d2 < reachSquared) {
            const falloff = 1 - d2 / reachSquared;
            const pull = pointer.weight * falloff * falloff;
            x += (dx * .28 - dy * .24) * pull;
            y += (dy * .28 + dx * .24) * pull;
          }
        }
        const light = .5 + .5 * depth;
        let color = grain.tint < .32 ? 4 : 0;
        if (edge < .38 && grain.branch === 0 && grain.tint > .30) color = light > .42 ? 2 : 3;
        else if (grain.tint > .67) color = 1;
        const size = grain.size * (.68 + .55 * light) * (compact ? .89 : 1);
        ctx.globalAlpha = grain.opacity * (.49 + .50 * light);
        ctx.fillStyle = colors[color];
        if (size < 1.85) ctx.fillRect(x, y, size, size);
        else {
          ctx.beginPath();
          ctx.arc(x, y, size * .52, 0, TAU);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    function onScreen() {
      return !disposed && visible && inPage && !document.hidden && width > 0 && height > 0;
    }
    function tick(stamp) {
      frame = 0;
      if (!onScreen() || paused || reduced.matches) return;
      const interval = compact ? 1000 / 22 : 1000 / 30;
      if (!lastFrame || stamp - lastFrame >= interval - 1) {
        draw(lastFrame ? Math.min((stamp - lastFrame) / 1000, .1) : 0);
        lastFrame = stamp;
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
      motionButton.hidden = reduced.matches;
      motionButton.title = paused ? words.play : words.pause;
      motionButton.setAttribute("aria-pressed", String(!paused));
      motionButton.innerHTML = paused ? playIcon : pauseIcon;
      if (!onScreen()) return;
      draw(0);
      if (!paused && !reduced.matches) frame = requestAnimationFrame(tick);
    }
    function resize() {
      const box = field.getBoundingClientRect();
      const w = Math.round(box.width), h = Math.round(box.height);
      const small = section.clientWidth <= 700;
      const dpr = Math.min(devicePixelRatio || 1, small ? 1.25 : 1.6);
      if (w === width && h === height && dpr === pixels) return;
      width = w; height = h; pixels = dpr; compact = small;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(pixels, 0, 0, pixels, 0, 0);
      mistPalette();
      const count = compact
        ? Math.max(950, Math.min(1900, Math.round(w * h / 85)))
        : Math.max(2400, Math.min(6200, Math.round(w * h / 112)));
      grains = particles(count);
      sync();
    }
    function move(event) {
      if (!finePointer.matches || event.pointerType === "touch" || paused || reduced.matches || !onScreen()) return;
      const box = field.getBoundingClientRect();
      pointer.targetX = event.clientX - box.left;
      pointer.targetY = event.clientY - box.top;
      if (!pointer.inside) {
        pointer.x = pointer.targetX;
        pointer.y = pointer.targetY;
      }
      pointer.inside = true;
    }
    function leave() { pointer.inside = false; }
    function toggle() { paused = !paused; sync(); }
    function theme() { colors = inks[document.documentElement.dataset.theme] || inks.light; mistPalette(); sync(); }
    function hidePage() { inPage = false; sync(); }
    function showPage() { inPage = true; sync(); }

    const stickyHeight = Math.round(document.querySelector(".site-head")?.getBoundingClientRect().height || 0);
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio > 0;
      if (!visible) leave();
      sync();
    }, {rootMargin: "-" + stickyHeight + "px 0px 0px"});
    const size = new ResizeObserver(resize);
    size.observe(field);
    view.observe(field);
    resize();
    section.addEventListener("pointermove", move, { passive: true });
    section.addEventListener("pointerleave", leave);
    motionButton.addEventListener("click", toggle);
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("aqma-themechange", theme);
    window.addEventListener("pagehide", hidePage);
    window.addEventListener("pageshow", showPage);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      view.disconnect();
      size.disconnect();
      section.removeEventListener("pointermove", move);
      section.removeEventListener("pointerleave", leave);
      motionButton.removeEventListener("click", toggle);
      explore.removeEventListener("click", exploreMaterials);
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("aqma-themechange", theme);
      window.removeEventListener("pagehide", hidePage);
      window.removeEventListener("pageshow", showPage);
    };
  }

  window.AQMA_HERO = { markup, mount };
})();
