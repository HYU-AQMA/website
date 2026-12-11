(function graphics() {
  "use strict";
  const TAU = Math.PI * 2;
  const node = (x, y, z, r = 0.13, color = "green") => ({ x, y, z, r, color });
  const palettes = {
    dark: {
      green: ["#f1f7b7", "#adcc6c", "#43684a", "#19372f"],
      metal: ["#f4f6ec", "#becbc0", "#657a72", "#2b453e"],
      copper: ["#ffdfb7", "#daa06c", "#996742", "#4c392c"],
      black: ["#e8e4d5", "#87968c", "#3e4f4c", "#1c302c"],
      white: ["#fffef1", "#edf0d5", "#a2b2a3", "#61796c"],
    },
    light: {
      green: ["#f1f9d9", "#a6c39a", "#568568", "#365a48"],
      metal: ["#eef4ef", "#a1b5a9", "#657c70", "#4b6659"],
      copper: ["#ffe1b6", "#d39a72", "#9b684a", "#714d3e"],
      black: ["#dae0d8", "#889992", "#526660", "#334c44"],
      white: ["#fffff7", "#e5ead7", "#bbc6b4", "#8c9c8e"],
    },
  };
  function framework() {
    const nodes = [],
      edges = [],
      seen = new Map(),
      links = new Set();
    function index(x, y, z, c) {
      const key = [x, y, z].map((n) => n.toFixed(3)).join(":");
      if (seen.has(key)) return seen.get(key);
      const i = nodes.length;
      nodes.push(node(x, y, z, 0.112, c));
      seen.set(key, i);
      return i;
    }
    function bond(a, b) {
      const k = a < b ? `${a}:${b}` : `${b}:${a}`;
      if (!links.has(k)) {
        links.add(k);
        edges.push([a, b]);
      }
    }
    const offsets = [
      [0, 0, 0],
      [2, 0, 0],
      [-2, 0, 0],
      [0, 2, 0],
      [0, -2, 0],
      [0, 0, 2],
      [0, 0, -2],
    ];
    for (const [clusterIndex, [ox, oy, oz]] of offsets.entries()) {
      const ring = [];
      for (let axis = 0; axis < 3; axis++)
        for (const s of [-1, 1])
          for (const t of [-1, 1]) {
            const a =
              axis === 0 ? [0, s, t] : axis === 1 ? [s, 0, t] : [s, t, 0];
            const id = index(
              ox + a[0],
              oy + a[1],
              oz + a[2],
              (ring.length + clusterIndex) % 6 === 0 ? "copper" : "green",
            );
            ring.push(id);
          }
      for (let a = 0; a < ring.length; a++)
        for (let b = 0; b < a; b++) {
          const p = nodes[ring[a]],
            q = nodes[ring[b]];
          if (
            Math.abs(
              (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2 - 2,
            ) < 0.01
          )
            bond(ring[a], ring[b]);
        }
    }
    return { nodes, edges, size: 3.55 };
  }
  function carbonDioxide() {
    const nodes = [
      node(0, 0, 0, 0.53, "black"),
      node(-1.6, 0, 0, 0.58, "copper"),
      node(1.6, 0, 0, 0.58, "copper"),
    ];
    return {
      nodes,
      edges: [
        [0, 1, 2],
        [0, 2, 2],
      ],
      size: 2.75,
    };
  }
  function benzene() {
    const nodes = [],
      edges = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      nodes.push(node(Math.cos(a) * 1.4, Math.sin(a) * 1.4, 0, 0.36, "black"));
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      nodes.push(
        node(Math.cos(a) * 2.36, Math.sin(a) * 2.36, 0, 0.23, "white"),
      );
      edges.push([i, (i + 1) % 6, i % 2 === 0 ? 2 : 1], [i, i + 6]);
    }
    return { nodes, edges, size: 3 };
  }
  function surface() {
    const nodes = [],
      edges = [];
    for (let a = 0; a < 7; a++)
      for (let b = 0; b < 5; b++) {
        const i = nodes.length;
        nodes.push(
          node(
            (a - 3) * 0.66,
            -0.5,
            (b - 2) * 0.67,
            0.33,
            (a + 2 * b) % 6 === 0 ? "copper" : "green",
          ),
        );
        if (a) edges.push([i, i - 5]);
        if (b) edges.push([i, i - 1]);
      }
    for (const [x, y, z] of [
      [-0.92, 0.65, 0.2],
      [0.35, 1.22, -0.25],
      [1.7, 0.65, 1],
    ]) {
      let i = nodes.length;
      nodes.push(
        node(x, y, z, 0.24, "black"),
        node(x + 0.37, y + 0.19, z, 0.19, "copper"),
        node(x - 0.35, y - 0.18, z, 0.19, "copper"),
      );
      edges.push([i, i + 1], [i, i + 2]);
    }
    return { nodes, edges, size: 2.9 };
  }
  const models = {
    framework: framework(),
    co2: carbonDioxide(),
    benzene: benzene(),
    surface: surface(),
  };
  function resize(canvas) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return null;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * ratio),
      h = Math.round(rect.height * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { ctx, w: rect.width, h: rect.height };
  }
  function scene(canvas, model, yaw, pitch, zoom, dark = true) {
    const dim = resize(canvas);
    if (!dim) return;
    const { ctx, w, h } = dim,
      cx = w * 0.5,
      cy = h * 0.5;
    ctx.clearRect(0, 0, w, h);
    const fit = (Math.min(w * 0.45, h * 0.44) * zoom) / model.size,
      camera = model.size * 4.9;
    const cs = Math.cos(yaw),
      sn = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    const colors = dark ? palettes.dark : palettes.light;
    const p = model.nodes.map((n) => {
      const x = n.x * cs + n.z * sn,
        z = -n.x * sn + n.z * cs;
      const y = n.y * cp - z * sp,
        depth = n.y * sp + z * cp,
        k = camera / (camera - depth);
      return {
        x: cx + x * fit * k,
        y: cy - y * fit * k,
        z: depth,
        r: Math.max(0.9, n.r * fit * k),
        color: n.color,
      };
    });
    const items = model.edges
      .map(([a, b, order]) => ({
        a,
        b,
        order: order || 1,
        z: (p[a].z + p[b].z) * 0.5,
        isBond: true,
      }))
      .concat(p.map((point) => ({ point, z: point.z, isBond: false })))
      .sort((a, b) => a.z - b.z);
    for (const item of items) {
      if (item.isBond) {
        const a = p[item.a],
          b = p[item.b],
          dx = b.x - a.x,
          dy = b.y - a.y,
          len = Math.hypot(dx, dy) || 1;
        const depth = (item.z / model.size + 1) * 0.5,
          alpha = 0.5 + depth * 0.4,
          radius = Math.max(
            1.1,
            fit * (model === models.framework ? 0.075 : 0.095),
          );
        const grad = ctx.createLinearGradient(
          a.x,
          a.y,
          b.x + (len < 1 ? 0.1 : 0),
          b.y,
        );
        grad.addColorStop(
          0,
          dark ? `rgba(112,137,125,${alpha})` : `rgba(76,103,87,${alpha})`,
        );
        grad.addColorStop(
          0.46,
          dark ? `rgba(224,235,204,${alpha})` : `rgba(211,223,202,${alpha})`,
        );
        grad.addColorStop(
          1,
          dark ? `rgba(129,150,125,${alpha})` : `rgba(88,115,98,${alpha})`,
        );
        ctx.lineCap = "round";
        ctx.strokeStyle = grad;
        ctx.lineWidth = radius;
        for (const offset of item.order === 2
          ? [-radius * 1.05, radius * 1.05]
          : [0]) {
          const ox = (-dy / len) * offset,
            oy = (dx / len) * offset;
          ctx.beginPath();
          ctx.moveTo(a.x + ox, a.y + oy);
          ctx.lineTo(b.x + ox, b.y + oy);
          ctx.stroke();
        }
      } else {
        const a = item.point,
          c = colors[a.color] || colors.green,
          rad = a.r;
        const grad = ctx.createRadialGradient(
          a.x - rad * 0.34,
          a.y - rad * 0.46,
          0,
          a.x,
          a.y,
          rad,
        );
        [0, 0.3, 0.81, 1].forEach((v, i) => grad.addColorStop(v, c[i]));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(a.x, a.y, rad, 0, TAU);
        ctx.fill();
      }
    }
  }
  function diagram(canvas) {
    const type = canvas.dataset.art;
    if (type === "sensing") {
      const d = resize(canvas);
      if (!d) return;
      const { ctx, w, h } = d;
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(53,89,91,.14)";
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        let x = w * 0.09 + (w * 0.82 * i) / 8;
        ctx.moveTo(x, h * 0.17);
        ctx.lineTo(x, h * 0.84);
      }
      for (let i = 0; i < 5; i++) {
        let y = h * 0.17 + (h * 0.67 * i) / 4;
        ctx.moveTo(w * 0.09, y);
        ctx.lineTo(w * 0.91, y);
      }
      ctx.stroke();
      for (let j = 0; j < 4; j++) {
        ctx.beginPath();
        for (let i = 0; i <= 260; i++) {
          const t = i / 260,
            x = w * (0.09 + t * 0.82);
          let y = 0.76 - j * 0.06;
          for (const [peak, height, width] of [
            [0.23, 0.13, 0.024],
            [0.4, 0.34, 0.037],
            [0.49, 0.095, 0.023],
            [0.64, 0.48, 0.029],
            [0.79, 0.19, 0.04],
          ])
            y -=
              height *
              Math.exp(-((t - peak - j * 0.013) ** 2) / (2 * width ** 2)) *
              (0.85 + 0.12 * Math.cos(j));
          y += 0.008 * Math.sin(t * 37 + j);
          if (i) ctx.lineTo(x, h * y);
          else ctx.moveTo(x, h * y);
        }
        ctx.strokeStyle = ["#2a5f60", "#49776d", "#7c9d89", "#afa678"][j];
        ctx.lineWidth = j === 0 ? 2.5 : 1.8;
        ctx.stroke();
      }
    } else if (type === "adsorption")
      scene(canvas, models.surface, -0.6, 0.43, 1.28, false);
    else if (type === "carbon")
      scene(canvas, models.co2, -0.46, -0.28, 1.04, false);
    else if (type === "hero")
      scene(canvas, models.framework, 0.61, -0.37, 1.18, true);
    else scene(canvas, models.framework, 0.58, -0.4, 1.03, false);
  }
  let artWatcher;
  function drawArts() {
    if (artWatcher) artWatcher.disconnect();
    const targets = document.querySelectorAll("canvas[data-art]");
    if ("ResizeObserver" in window) {
      artWatcher = new ResizeObserver((entries) =>
        entries.forEach((entry) => diagram(entry.target)),
      );
      targets.forEach((c) => artWatcher.observe(c));
    }
    targets.forEach(diagram);
  }
  function viewer(canvas, opts = {}) {
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let modelKey = opts.model || "framework",
      yaw = 0.55,
      pitch = -0.32,
      zoom = 1,
      spin = !reduce,
      raf = 0,
      last = 0,
      dead = false,
      pinchDistance = 0;
    const pointers = new Map();
    function draw() {
      scene(canvas, models[modelKey], yaw, pitch, zoom, true);
    }
    function frame(time) {
      raf = 0;
      if (dead) return;
      if (last && spin && !pointers.size && !document.hidden)
        yaw += Math.min(time - last, 40) * 0.00016;
      last = time;
      draw();
      if (spin && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function refresh() {
      draw();
      if (spin && !raf && !dead && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    }
    function zoomBy(m) {
      zoom = Math.max(0.55, Math.min(2.15, zoom * m));
      refresh();
    }
    function reset() {
      yaw = modelKey === "co2" ? 0.35 : 0.55;
      pitch = modelKey === "benzene" ? -0.53 : -0.32;
      zoom = 1;
      refresh();
    }
    function setSpin(s) {
      spin = s;
      if (!spin && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      opts.onSpin?.(spin);
      refresh();
    }
    function down(e) {
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pointers.size === 2) {
        const [a, b] = pointers.values();
        pinchDistance = Math.hypot(a[0] - b[0], a[1] - b[1]);
      }
      canvas.classList.add("dragging");
    }
    function move(e) {
      const old = pointers.get(e.pointerId);
      if (!old) return;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pointers.size === 2) {
        const [a, b] = pointers.values();
        const next = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinchDistance > 1) zoomBy(next / pinchDistance);
        pinchDistance = next;
      } else {
        yaw += (e.clientX - old[0]) * 0.009;
        pitch = Math.max(
          -1.5,
          Math.min(1.5, pitch + (e.clientY - old[1]) * 0.009),
        );
        draw();
      }
    }
    function up(e) {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchDistance = 0;
      if (!pointers.size) canvas.classList.remove("dragging");
    }
    function wheel(e) {
      e.preventDefault();
      zoomBy(Math.exp(-e.deltaY * 0.0012));
    }
    function key(e) {
      switch (e.key) {
        case "ArrowLeft":
          yaw -= 0.1;
          break;
        case "ArrowRight":
          yaw += 0.1;
          break;
        case "ArrowUp":
          pitch = Math.max(-1.5, pitch - 0.1);
          break;
        case "ArrowDown":
          pitch = Math.min(1.5, pitch + 0.1);
          break;
        case "+":
        case "=":
          zoomBy(1.12);
          break;
        case "-":
          zoomBy(1 / 1.12);
          break;
        case "Home":
          reset();
          break;
        case " ":
          setSpin(!spin);
          break;
        default:
          return;
      }
      e.preventDefault();
      draw();
    }
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("lostpointercapture", up);
    canvas.addEventListener("wheel", wheel, { passive: false });
    canvas.addEventListener("keydown", key);
    const obs = "ResizeObserver" in window ? new ResizeObserver(refresh) : null;
    obs?.observe(canvas);
    document.addEventListener("visibilitychange", refresh);
    opts.onSpin?.(spin);
    refresh();
    return {
      model(k) {
        if (models[k]) {
          modelKey = k;
          reset();
        }
      },
      zoom: zoomBy,
      reset,
      spin() {
        setSpin(!spin);
      },
      destroy() {
        dead = true;
        cancelAnimationFrame(raf);
        obs?.disconnect();
        document.removeEventListener("visibilitychange", refresh);
        canvas.removeEventListener("pointerdown", down);
        canvas.removeEventListener("pointermove", move);
        canvas.removeEventListener("pointerup", up);
        canvas.removeEventListener("pointercancel", up);
        canvas.removeEventListener("lostpointercapture", up);
        canvas.removeEventListener("wheel", wheel);
        canvas.removeEventListener("keydown", key);
      },
    };
  }
  window.AQMAGraphics = { drawArts, viewer };
})();
