// Project a Gaussian-smoothed 2D histogram into an orthographic camera.
function surface(canvas, points, xName, yName, flat) {
  const ctx = canvas.getContext("2d"),
    n = 48;
  let yaw = 0.61,
    tilt = 0.46,
    drag;
  function scale(k) {
    const a = points.map((p) => p[k]),
      lo = Math.min(...a),
      hi = Math.max(...a);
    return { lo, hi, norm: (v) => (hi === lo ? 0.5 : (v - lo) / (hi - lo)) };
  }
  const x = scale(0),
    y = scale(1),
    pairs = points.map(([a, b]) => [x.norm(a), y.norm(b)]);
  const grid = new Float64Array((n + 1) ** 2);
  for (const [u, v] of pairs) {
    const a = u * n,
      b = v * n;
    for (let i = Math.max(0, Math.floor(a) - 11); i <= Math.min(n, a + 11); i++)
      for (
        let j = Math.max(0, Math.floor(b) - 11);
        j <= Math.min(n, b + 11);
        j++
      )
        grid[i * (n + 1) + j] += Math.exp(-((a - i) ** 2 + (b - j) ** 2) / 24);
  }
  const peak = Math.max(1e-8, ...grid);
  function draw() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      d = Math.min(2, devicePixelRatio || 1);
    if (!w) return;
    canvas.width = w * d;
    canvas.height = h * d;
    ctx.scale(d, d);
    ctx.font = "11px Inter, sans-serif";
    ctx.fillStyle = "#abb6d3";
    if (!pairs.length) {
      ctx.fillText("No complete numeric pairs in this view.", 15, h / 2);
      return;
    }
    const fmt = (v) =>
      v.toLocaleString("en", { notation: "compact", maximumFractionDigits: 2 });
    if (flat) {
      ctx.strokeStyle = "#343850";
      for (let i = 0; i <= 4; i++) {
        let t = i / 4;
        ctx.beginPath();
        ctx.moveTo(62, 20 + t * (h - 56));
        ctx.lineTo(w - 25, 20 + t * (h - 56));
        ctx.stroke();
        ctx.fillText(fmt(y.hi - (y.hi - y.lo) * t), 2, 23 + t * (h - 56));
        ctx.fillText(fmt(x.lo + (x.hi - x.lo) * t), 50 + t * (w - 87), h - 12);
      }
      ctx.fillStyle = "#8e8bffbb";
      for (const [a, b] of pairs) {
        ctx.beginPath();
        ctx.arc(62 + a * (w - 87), 20 + (1 - b) * (h - 56), 3, 0, 7);
        ctx.fill();
      }
      return;
    }
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      r = Math.min(w * 0.33, h * 0.69);
    function project(i, j) {
      const a = i / n - 0.5,
        b = j / n - 0.5,
        z = Math.sqrt(grid[i * (n + 1) + j] / peak),
        depth = a * s + b * c;
      return [
        w / 2 + Math.min(w * 0.6, h * 1.3) * (a * c - b * s),
        h * 0.61 + r * depth * tilt - z * h * 0.34,
        depth,
        z,
      ];
    }
    const faces = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        faces.push([
          project(i, j),
          project(i + 1, j),
          project(i + 1, j + 1),
          project(i, j + 1),
        ]);
    faces.sort((a, b) => a[0][2] - b[0][2]);
    ctx.lineWidth = 0.7;
    for (const face of faces) {
      const [px, py, depth, z] = face[0],
        hue = 262 - 83 * z + depth * 38;
      ctx.beginPath();
      for (const p of face) ctx.lineTo(p[0], p[1]);
      ctx.closePath();
      ctx.fillStyle = "hsl(" + hue + " 85% " + (23 + z * 37) + "%)";
      ctx.fill();
      ctx.strokeStyle = "hsla(" + hue + ",100%," + (68 + z * 25) + "%,.8)";
      ctx.stroke();
    }
    ctx.fillStyle = "#b7c0dc";
    ctx.fillText("X   " + fmt(x.lo) + " – " + fmt(x.hi), 6, h - 9);
    ctx.textAlign = "right";
    ctx.fillText("Y   " + fmt(y.lo) + " – " + fmt(y.hi), w - 6, h - 9);
  }
  canvas.setAttribute(
    "aria-label",
    xName +
      " versus " +
      yName +
      (flat ? " scatter plot" : " density surface. Use arrow keys to rotate."),
  );
  canvas.onpointerdown = (e) => {
    if (!flat) {
      drag = [e.clientX, e.clientY, yaw, tilt];
      canvas.setPointerCapture(e.pointerId);
    }
  };
  canvas.onpointermove = (e) => {
    if (drag) {
      yaw = drag[2] + (e.clientX - drag[0]) * 0.01;
      tilt = Math.min(
        0.5,
        Math.max(0.12, drag[3] + (e.clientY - drag[1]) * 0.004),
      );
      draw();
    }
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onkeydown = (e) => {
    if (!flat && ["ArrowRight", "ArrowLeft"].includes(e.key)) {
      e.preventDefault();
      yaw += e.key === "ArrowRight" ? 0.1 : -0.1;
      draw();
    }
  };
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  draw();
  return () => observer.disconnect();
}
