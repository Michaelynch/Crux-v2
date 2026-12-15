const $ = (id) => document.getElementById(id),
  v = (id) => +$(id).value,
  pi = Math.PI;
let yaw = 0.57,
  pitch = 0.52,
  active = false,
  last = 0,
  tick = v("time"),
  vertices = [],
  faces = [],
  L,
  D,
  c,
  T;
function pulse(x) {
  let s = (tick / 1000 - x / L) / 0.44;
  return s >= 0 && s <= 1 ? Math.sin(pi * s) ** 2 : 0;
}
function build() {
  L = v("len");
  D = v("widthBar");
  c = Math.sqrt((v("mod") * 1e9) / v("rho"));
  T = (L * 1000) / c;
  let square = $("shape").selectedIndex === 1,
    N = square ? 4 : 32,
    r = (D / 2) * (square ? Math.SQRT2 : 1);
  $("dim").textContent = square ? "Side" : "Diameter";
  for (let [id, t] of Object.entries({
    lo: L + " mm",
    wo: D + " mm",
    eo: v("mod") + " GPa",
    ro: v("rho") + " kg/m³",
    zo: v("zoom") + "%",
    speed: c.toFixed(1) + " m/s",
    transit: T.toFixed(2) + " µs",
    mass:
      ((L * D * D * (square ? 1 : pi / 4) * v("rho")) / 1e6).toFixed(1) + " g",
  }))
    $(id).textContent = t;
  vertices = [];
  faces = [];
  for (let i = 0; i <= 80; i++)
    for (let j = 0; j < N; j++) {
      let a = (j * 2 * pi) / N + (square ? pi / 4 : 0),
        p = i * N + j,
        q = i * N + ((j + 1) % N);
      vertices.push([(L * i) / 80, r * Math.cos(a), r * Math.sin(a)]);
      if (i < 80) faces.push([p, q, q + N, p + N]);
    }
  faces.push(
    Array.from({ length: N }, (_, i) => N - 1 - i),
    Array.from({ length: N }, (_, i) => 80 * N + i),
  );
  draw();
}
function surface(id) {
  let el = $(id),
    w = el.clientWidth,
    h = el.clientHeight,
    k = Math.min(2, devicePixelRatio);
  if (el.width !== Math.round(w * k) || el.height !== Math.round(h * k)) {
    el.width = Math.round(w * k);
    el.height = Math.round(h * k);
  }
  let g = el.getContext("2d");
  g.setTransform(k, 0, 0, k, 0, 0);
  g.clearRect(0, 0, w, h);
  return [g, w, h];
}
function draw() {
  let [g, w, h] = surface("scene"),
    a = Math.cos(yaw),
    b = Math.sin(yaw),
    d = Math.cos(pitch),
    e = Math.sin(pitch);
  let scale =
    (Math.min(
      (w * 0.86) / (L * Math.abs(a) + D * 1.5),
      (h * 0.7) / (L * Math.abs(b * e) + D * 1.5),
    ) *
      v("zoom")) /
    100;
  function project([x, y, z]) {
    x -= L / 2;
    let t = x * b + z * a;
    return [
      w / 2 + (x * a - z * b) * scale,
      h / 2 + (t * e - y * d) * scale,
      t * d + y * e,
    ];
  }
  g.fillStyle = "#deddd3";
  for (let i = 12; i < w; i += 19)
    for (let j = 38; j < h; j += 19) g.fillRect(i, j, 1.4, 1.4);
  let pts = vertices.map(project);
  let visible = [];
  for (let f of faces) {
    let [p, q, r] = f.map((i) => pts[i]);
    if ((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]) >= 0)
      continue;
    let z = 0,
      x = 0,
      y = 0;
    for (let i of f) {
      z += pts[i][2];
      x += vertices[i][0];
      y += vertices[i][1];
    }
    visible.push([z / f.length, f, x / f.length, y / f.length]);
  }
  visible.sort((p, q) => p[0] - q[0]);
  for (let [z, f, x, y] of visible) {
    let t = pulse(x),
      light = 0.81 + (0.32 * y) / D;
    let color =
      "rgb(" +
      [201, 214, 195]
        .map((j, i) => Math.round(light * ((1 - t) * j + t * [22, 73, 246][i])))
        .join(",") +
      ")";
    g.beginPath();
    for (let i of f) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
    g.fillStyle = g.strokeStyle = color;
    g.lineWidth = 1;
    g.fill();
    g.stroke();
    if ($("mesh").checked) {
      g.strokeStyle = "#152e3944";
      g.lineWidth = 0.65;
      g.stroke();
    }
  }
  g.font = "12px monospace";
  g.fillStyle = "#202620";
  g.textAlign = "center";
  for (let x of [0, L]) {
    let [u, j] = project([x, 0, 0]);
    g.fillText(x + " mm", u, Math.min(h - 6, j + D * scale * 0.72 + 18));
  }
  let [p, W, H] = surface("chart"),
    X = (x) => 38 + ((W - 64) * x) / L,
    Y = (y) => H - 28 - (H - 46) * y;
  p.font = "12px monospace";
  p.fillStyle = "#333";
  p.strokeStyle = "#d2d3cd";
  for (let i = 0; i <= 4; i++) {
    let y = Y(i / 4);
    p.beginPath();
    p.moveTo(38, y);
    p.lineTo(W - 26, y);
    p.stroke();
    p.fillText(i / 4, 3, y + 4);
    p.textAlign = "center";
    p.fillText(((i * L) / 4).toFixed(1), X((i * L) / 4), H - 6);
    p.textAlign = "left";
  }
  p.beginPath();
  for (let i = 0; i <= 200; i++)
    p.lineTo(X((i * L) / 200), Y(pulse((i * L) / 200)));
  p.strokeStyle = "#164bc5";
  p.lineWidth = 2.5;
  p.stroke();
  p.lineTo(X(L), Y(0));
  p.lineTo(X(0), Y(0));
  p.fillStyle = "#164bc51c";
  p.fill();
  $("clock").textContent = ((tick * T) / 1000).toFixed(2) + " µs";
  $("peak").textContent =
    "Leading edge · " + ((tick * L) / 1000).toFixed(1) + " mm";
  $("time").value = tick;
}
function play(run) {
  active = run;
  $("play").textContent = run ? "Pause" : "Play";
  last = performance.now();
}
function step(t) {
  if (active) {
    tick = Math.min(1000, tick + Math.max(0, Math.min(75, t - last)) / 7);
    last = t;
    draw();
    if (tick >= 1000) play(false);
  }
  requestAnimationFrame(step);
}
$("play").onclick = () => {
  if (tick >= 1000) tick = 0;
  play(!active);
};
$("rewind").onclick = () => {
  tick = 0;
  play(true);
  draw();
};
$("time").oninput = () => {
  play(false);
  tick = v("time");
  draw();
};
for (let el of document.querySelectorAll("aside input,select"))
  el.oninput = build;
let prev = null,
  S = $("scene");
S.onpointerdown = (e) => {
  prev = [e.clientX, e.clientY];
  S.setPointerCapture(e.pointerId);
};
S.onlostpointercapture = () => (prev = null);
S.onpointermove = (e) => {
  if (prev) {
    yaw += (e.clientX - prev[0]) * 0.009;
    pitch += (e.clientY - prev[1]) * 0.009;
    prev = [e.clientX, e.clientY];
    draw();
  }
};
S.onkeydown = (e) => {
  if (e.key.startsWith("Arrow")) {
    e.preventDefault();
    yaw += 0.1 * ((e.key === "ArrowRight") - (e.key === "ArrowLeft"));
    pitch += 0.1 * ((e.key === "ArrowDown") - (e.key === "ArrowUp"));
    draw();
  }
};
$("reset").onclick = () => {
  yaw = 0.57;
  pitch = 0.52;
  $("zoom").value = 100;
  build();
};
$("side").onclick = () => {
  yaw = pitch = 0;
  draw();
};
function file(ext, lines) {
  let link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([lines.join("\n") + "\n"], { type: "text/plain" }),
  );
  link.download = "CRUX-bar." + ext;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}
$("obj").onclick = () =>
  file("obj", [
    "# CRUX bar in mm",
    ...vertices.map((p) => "v " + p.join(" ")),
    ...faces.map((f) => "f " + f.map((i) => i + 1).join(" ")),
  ]);
$("csv").onclick = () =>
  file("csv", [
    "position_mm,relative_compression,time_us,E_GPa,density_kg_m3,length_mm,section,width_mm",
    ...Array.from({ length: 201 }, (_, i) =>
      [
        (i * L) / 200,
        pulse((i * L) / 200),
        (tick * T) / 1000,
        v("mod"),
        v("rho"),
        L,
        $("shape").value,
        D,
      ].join(","),
    ),
  ]);
window.onresize = draw;
build();
requestAnimationFrame(step);
