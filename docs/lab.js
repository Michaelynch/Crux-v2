const $ = (id) => document.getElementById(id),
  ctx = (id) => $(id).getContext("2d"),
  source = new Image();
let w,
  h,
  n,
  gray,
  edge,
  order,
  dist,
  maxD,
  spots = [],
  frame = 0,
  playing = false,
  last = 0,
  stage = 0,
  reviewing = false,
  selected = -1,
  request = 0;
const thumbs = ["Original", "Contrast", "Edges", "Regions"];
thumbs.forEach((name, i) => {
  let b = document.createElement("button");
  b.innerHTML = '<canvas id="c' + i + '"></canvas>0' + (i + 1) + " / " + name;
  b.onclick = () => {
    stage = i;
    display();
  };
  $("strip").append(b);
});
function pixels(id, arr) {
  let c = ctx(id),
    d = c.createImageData(w, h);
  for (let i = 0; i < n; i++) {
    let j = i * 4;
    d.data[j] = d.data[j + 1] = d.data[j + 2] = arr[i];
    d.data[j + 3] = 255;
  }
  c.putImageData(d, 0, 0);
}
function demo() {
  request++;
  load(source, 222, 278, 644, 479, "Demo · ferrite illustration", true);
}
source.onload = () => {
  ctx("flower").drawImage(source, 6, 350, 184, 626, 0, 0, 184, 626);
  document
    .querySelectorAll(".etch")
    .forEach((c) =>
      c.getContext("2d").drawImage($("flower"), 7, 54, 164, 78, 0, 0, 164, 78),
    );
  demo();
};
source.src = "reference.webp";
$("pick").onchange = async (e) => {
  let file = e.target.files[0];
  if (!file) return;
  let ticket = ++request;
  e.target.value = "";
  try {
    if (
      file.size > 24000000 ||
      !["image/png", "image/jpeg", "image/webp"].includes(file.type)
    )
      throw Error();
    let img = await createImageBitmap(file);
    if (ticket !== request) {
      img.close();
      return;
    }
    if (
      Math.min(img.width, img.height) < 64 ||
      img.width * img.height > 40000000 ||
      Math.max(img.width, img.height) > 40 * Math.min(img.width, img.height)
    )
      throw Error();
    load(img, 0, 0, img.width, img.height, file.name, false);
    img.close();
  } catch {
    $("warn").textContent =
      "Image unavailable. Try a 64 px or larger PNG, JPEG or WebP under 24 MB and 40 MP. Previous image retained.";
  }
};
function load(img, x, y, W, H, name, isDemo) {
  sw = W;
  sh = H;
  illustration = isDemo;
  for (let id of ["sample", "material", "notes", "known"]) $(id).value = "";
  $("threshold").value = 23;
  $("cal").value = "";
  let scale = Math.min(1, 1200 / Math.max(W, H));
  w = Math.round(W * scale);
  h = Math.round(H * scale);
  n = w * h;
  for (let id of ["raw", "base", "overlay", "c0", "c1", "c2", "c3"]) {
    $(id).width = w;
    $(id).height = h;
  }
  ctx("raw").fillStyle = "white";
  ctx("raw").fillRect(0, 0, w, h);
  ctx("raw").drawImage(img, x, y, W, H, 0, 0, w, h);
  let d = ctx("raw").getImageData(0, 0, w, h).data;
  gray = new Uint8Array(n);
  for (let i = 0; i < n; i++)
    gray[i] = Math.round(
      d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114,
    );
  $("size").textContent = w + " × " + h + " px";
  $("filename").textContent = name;
  $("note").textContent =
    (isDemo ? "Illustrative mockup crop" : "Local image · preview resolution") +
    "  /  Computer vision overlay · playback, not AI attention or a diagnosis.";
  $("warn").textContent = "";
  $("marks").checked = false;
  $("invert").checked = false;
  stage = 0;
  analyze();
  mode(0);
}
function components(mask, diagonal, fn) {
  let visited = new Uint8Array(n),
    q = new Int32Array(n),
    delta = diagonal
      ? [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]
      : [-w, -1, 1, w];
  for (let i = 0; i < n; i++)
    if (mask[i] && !visited[i]) {
      let tail = 1;
      q[0] = i;
      visited[i] = 1;
      for (let j = 0; j < tail; j++) {
        let p = q[j];
        for (let d of delta) {
          let k = p + d;
          if (mask[k] && !visited[k] && Math.abs((k % w) - (p % w)) <= 1) {
            visited[k] = 1;
            q[tail++] = k;
          }
        }
      }
      fn(q.subarray(0, tail));
    }
}
function thin(a) {
  let remove = new Int32Array(n);
  for (let it = 0; it < 32; it++) {
    let changes = 0;
    for (let step = 0; step < 2; step++) {
      let len = 0;
      for (let i = w + 1; i < n - w - 1; i++) {
        if (!a[i]) continue;
        let b = a[i - w],
          c = a[i - w + 1],
          d = a[i + 1],
          e = a[i + w + 1],
          f = a[i + w],
          g = a[i + w - 1],
          j = a[i - 1],
          k = a[i - w - 1],
          sum = b + c + d + e + f + g + j + k;
        if (sum < 2 || sum > 6) continue;
        if (
          (!b && c) +
            (!c && d) +
            (!d && e) +
            (!e && f) +
            (!f && g) +
            (!g && j) +
            (!j && k) +
            (!k && b) !==
          1
        )
          continue;
        if (step ? b * d * j || b * f * j : b * d * f || d * f * j) continue;
        remove[len++] = i;
      }
      for (let t = 0; t < len; t++) a[remove[t]] = 0;
      changes += len;
    }
    if (!changes) break;
  }
}
function analyze() {
  reviews = {};
  arm(false);
  let threshold = +$("threshold").value;
  $("level").value = threshold;
  let sat = new Float64Array((w + 1) * (h + 1)),
    s = w + 1;
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += gray[y * w + x];
      sat[(y + 1) * s + x + 1] = sat[y * s + x + 1] + row;
    }
  }
  edge = new Uint8Array(n);
  let dark = new Uint8Array(n),
    contrast = new Uint8ClampedArray(n),
    sign = $("invert").checked ? -1 : 1;
  for (let i = 0; i < n; i++) {
    let x = i % w,
      y = (i / w) | 0,
      L = Math.max(x - 10, 0),
      R = Math.min(x + 11, w),
      T = Math.max(y - 10, 0),
      B = Math.min(y + 11, h),
      mean =
        (sat[B * s + R] - sat[B * s + L] - sat[T * s + R] + sat[T * s + L]) /
        ((B - T) * (R - L)),
      diff = mean - gray[i];
    contrast[i] = gray[i] - diff * 0.95;
    if (!x || !y || x === w - 1 || y === h - 1) continue;
    edge[i] = sign * diff >= threshold;
    dark[i] = diff > 58 && gray[i] < 108;
  }
  spots = [];
  selected = -1;
  components(dark, true, (q) => {
    if (q.length < 6 || q.length > n * 0.006) return;
    let l = w,
      r = 0,
      t = h,
      b = 0;
    for (let p of q) {
      l = Math.min(l, p % w);
      r = Math.max(r, p % w);
      t = Math.min(t, (p / w) | 0);
      b = Math.max(b, (p / w) | 0);
    }
    let X = r - l + 1,
      Y = b - t + 1,
      ratio = Math.max(X / Y, Y / X),
      fill = q.length / (X * Y);
    if (l < 3 || t < 3 || r >= w - 3 || b >= h - 3 || fill < 0.43) return;
    let type =
      ratio < 1.8
        ? "Pore-like spot"
        : ratio >= 3 && q.length >= 12
          ? "Linear mark"
          : null;
    if (type)
      spots.push({
        x: (r + l) / 2,
        y: (t + b) / 2,
        r: Math.max(X, Y) / 2 + 5,
        type,
        area: q.length,
      });
  });
  spots.sort((a, b) => b.area - a.area);
  components(edge, true, (q) => {
    if (q.length < Math.max(26, w * 0.06)) for (let p of q) edge[p] = 0;
  });
  omit.clear();
  focusID = 0;
  data = [];
  labels = new Int32Array(n);
  let regions = new Uint8Array(n),
    count = 0;
  components(
    edge.map((v) => 1 - v),
    false,
    (q) => {
      if (q.length < 20) return;
      measure(q);
      let tone = 55 + ((++count * 89) % 185);
      for (let p of q) regions[p] = tone;
    },
  );
  thin(edge);
  pixels("c0", gray);
  pixels("c1", contrast);
  pixels(
    "c2",
    edge.map((v) => v * 255),
  );
  pixels("c3", regions);
  $("info").textContent =
    spots.length + " candidates · dislocations unresolved";
  start(w / 2, h / 2);
  mode(reviewing);
  report();
}
function start(x, y) {
  let best = Infinity,
    root = -1;
  for (let p = 0; p < n; p++)
    if (edge[p]) {
      let d = ((p % w) - x) ** 2 + (((p / w) | 0) - y) ** 2;
      if (d < best) {
        best = d;
        root = p;
      }
    }
  order = [];
  maxD = 0;
  dist = new Int32Array(n);
  dist.fill(-1);
  if (root >= 0) {
    let q = new Int32Array(n),
      dir = [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1];
    function grow(seed, delay) {
      let tail = 1;
      q[0] = seed;
      dist[seed] = delay;
      for (let a = 0; a < tail; a++) {
        let p = q[a];
        order.push(p);
        maxD = Math.max(maxD, dist[p]);
        for (let d of dir) {
          let k = p + d;
          if (edge[k] && dist[k] < 0) {
            dist[k] = dist[p] + 1;
            q[tail++] = k;
          }
        }
      }
    }
    grow(root, 0);
    let radius = maxD;
    components(edge, true, (part) => {
      if (dist[part[0]] >= 0) return;
      let near = part[0],
        min = Infinity;
      for (let v of part) {
        let d = Math.hypot((v % w) - x, ((v / w) | 0) - y);
        if (d < min) {
          min = d;
          near = v;
        }
      }
      grow(near, Math.floor((radius * 0.78 * min) / Math.hypot(w / 2, h / 2)));
    });
  }
  frame = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0;
  playing = !!order.length && frame === 0;
  display();
}
function display() {
  let c = ctx("base");
  c.drawImage($("c" + stage), 0, 0);
  if (focusID) {
    c.fillStyle = "#71996ade";
    for (let i = 0; i < n; i++)
      if (labels[i] === focusID) c.fillRect(i % w, (i / w) | 0, 1, 1);
  }
  [...$("strip").children].forEach((b, i) =>
    b.classList.toggle("on", i === stage),
  );
  paint();
}
function paint() {
  let c = ctx("overlay");
  c.clearRect(0, 0, w, h);
  let lim = frame * maxD;
  c.fillStyle = "#164ddd";
  let tips = [];
  for (let p of order) {
    let age = lim - dist[p];
    if (age < 0) continue;
    let x = p % w,
      y = (p / w) | 0;
    c.fillRect(x - 0.5, y - 0.5, 2, 2);
    if (age < 3 && frame < 1) tips.push(p);
  }
  c.fillStyle = "#9fcaff";
  c.shadowBlur = 6;
  c.shadowColor = "#1439ff";
  for (let p of tips) c.fillRect((p % w) - 2, ((p / w) | 0) - 2, 5, 5);
  c.shadowBlur = 0;
  if ($("marks").checked || reviewing)
    spots.forEach((v, i) => {
      c.beginPath();
      c.arc(v.x, v.y, v.r, 0, Math.PI * 2);
      c.lineWidth = i === selected ? 4 : 1.6;
      c.strokeStyle = i === selected ? "#940909" : "#df281c";
      c.stroke();
    });
  $("progress").value = frame * 1000;
  $("percent").textContent = order.length ? Math.floor(frame * 100) + "%" : "—";
  $("state").textContent = !order.length
    ? "NO PATH"
    : frame >= 1
      ? "COMPLETE"
      : playing
        ? "● TRACING"
        : "PAUSED";
  $("play").textContent = frame >= 1 ? "Replay" : playing ? "Pause" : "Play";
  $("play").disabled = !order.length;
}
function mode(r) {
  reviewing = !!r;
  $("review").hidden = !r;
  for (let id of ["def", "de", "grain", "an"])
    $(id).classList.toggle("on", !!r === id.startsWith("d"));
  $("review").innerHTML =
    "<b>" +
    spots.length +
    " dark-feature candidates</b> · Unverified. Red outlines mark isolated dark objects. Dislocations cannot be resolved here. Click a candidate to inspect.<br>";
  spots.slice(0, 100).forEach((v, i) => {
    let b = document.createElement("button");
    b.textContent = i + 1 + " " + v.type;
    b.onclick = () => {
      selected = i;
      paint();
      $("detail").textContent =
        "Center (" +
        Math.round(v.x) +
        ", " +
        Math.round(v.y) +
        ") · " +
        v.area +
        " preview pixels · check original for etch pits or debris.";
    };
    $("review").append(b);
  });
  $("review").insertAdjacentHTML("beforeend", '<div id="detail"></div>');
  paint();
}
function tick(t) {
  if (playing) {
    frame = Math.min(
      1,
      frame + (Math.min(t - last, 80) * $("speed").value) / 8000,
    );
    if (frame >= 1) playing = false;
    paint();
  }
  last = t;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
$("overlay").onclick = (e) => {
  let b = e.target.getBoundingClientRect(),
    s = Math.min(b.width / w, b.height / h),
    x = (e.clientX - b.left - b.width / 2) / s + w / 2,
    y = (e.clientY - b.top - b.height / 2) / s + h / 2;
  if (x >= 0 && x < w && y >= 0 && y < h) start(x, y);
};
$("play").onclick = () => {
  if (frame >= 1) frame = 0;
  playing = !playing;
  paint();
};
$("again").onclick = () => {
  frame = 0;
  playing = !!order.length;
  paint();
};
$("progress").oninput = (e) => {
  playing = false;
  frame = e.target.value / 1000;
  paint();
};
$("marks").onchange = paint;
$("threshold").onchange = analyze;
$("invert").onchange = analyze;
function save() {
  let a = document.createElement("a");
  a.href = $("c2").toDataURL();
  a.download = "CRUX-edges.png";
  a.click();
}
let sw,
  sh,
  labels,
  data = [],
  omit = new Set(),
  focusID = 0,
  exportsData = [];
function measure(q) {
  let x = 0,
    y = 0,
    xx = 0,
    yy = 0,
    xy = 0,
    id = data.length + 1;
  for (let p of q) {
    let a = p % w,
      b = (p / w) | 0;
    if (!a || !b || a === w - 1 || b === h - 1) return;
    x += a;
    y += b;
    xx += a * a;
    yy += b * b;
    xy += a * b;
  }
  for (let p of q) labels[p] = id;
  let m = q.length;
  x /= m;
  y /= m;
  let X = sw / w,
    Y = sh / h,
    A = (xx / m - x * x + 1 / 12) * X * X,
    B = (yy / m - y * y + 1 / 12) * Y * Y,
    C = (xy / m - x * y) * X * Y,
    D = Math.hypot(A - B, 2 * C);
  data.push({
    id,
    x: (x + 0.5) * X,
    y: (y + 0.5) * Y,
    m,
    ratio: Math.sqrt((A + B + D) / (A + B - D)),
  });
}
function fmt(x) {
  return !Number.isFinite(x)
    ? "—"
    : x !== 0 && (Math.abs(x) < 0.01 || Math.abs(x) > 99999)
      ? x.toExponential(2)
      : +x.toFixed(2);
}
function sum(a) {
  return a.reduce((x, y) => x + y, 0);
}
function graph(id, X, Y, draw) {
  let g = "";
  for (let i = 0; i <= 4; i++) {
    let y = 176 - 38 * i,
      x = 63 + i * 95;
    g +=
      '<path stroke="#e6e4dc" d="M63 ' +
      y +
      'h380"/><text text-anchor="end" x="57" y="' +
      (y + 4) +
      '">' +
      fmt((Y * i) / 4) +
      '</text><text text-anchor="middle" x="' +
      x +
      '" y="197">' +
      fmt((X * i) / 4) +
      "</text>";
  }
  $(id).innerHTML = '<svg viewBox="0 0 492 210">' + g + draw + "</svg>";
}
function locate(id, feat = false) {
  mode(feat);
  focusID = feat ? 0 : id;
  selected = feat ? id - 1 : -1;
  display();
  $("overlay").scrollIntoView({ block: "center" });
}
function table(id, head, rows, feat) {
  if (feat) {
    head.push("Review");
    rows.forEach((r) => r.push(reviews[r[0]] || statuses[0]));
  }
  let col = +$("sort").value;
  if (!feat && col) rows.sort((a, b) => b[col] - a[col]);

  $(id).innerHTML =
    "<table><thead><tr>" +
    head.map((h) => "<th>" + h + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (r) =>
          '<tr class="' +
          (!feat && r[0] === focusID ? "hit" : "") +
          '" onclick="locate(' +
          r[0] +
          "," +
          feat +
          ')">' +
          r
            .map(
              (v, i) =>
                "<td>" +
                (feat && i === 5
                  ? statusBox(r[0], v)
                  : !feat && i === 1
                    ? '<input aria-label="Include region ' +
                      r[0] +
                      '" type=checkbox ' +
                      (v ? "checked" : "") +
                      ' onclick="event.stopPropagation()" onchange="toggleRow(' +
                      r[0] +
                      ')">'
                    : i === 0
                      ? "<button>" + v + "</button>"
                      : typeof v === "number"
                        ? fmt(v)
                        : v) +
                "</td>",
            )
            .join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table>";
  exportsData[+feat] = [head, ...rows];
}
function toggleRow(id) {
  let scroll = $("table").scrollTop;
  omit.has(id) ? omit.delete(id) : omit.add(id);
  report();
  $("table").scrollTop = scroll;
}
function report() {
  let val = +$("cal").value,
    k = val >= 1e-9 && val <= 1e9 ? val : 1,
    u = k === val ? "µm" : "px",
    factor = (sw * sh * k * k) / n;
  $("unit").textContent =
    u === "px"
      ? $("cal").value
        ? "Invalid scale · using pixels"
        : "Uncalibrated · source pixels"
      : "Calibrated · " + k + " µm/px";
  let rows = data.map((r) => [
      r.id,
      !omit.has(r.id),
      r.m * factor,
      2 * Math.sqrt((r.m * factor) / Math.PI),
      r.ratio,
      r.x * k,
      r.y * k,
    ]),
    a = rows.filter((r) => r[1]),
    N = a.length,
    d = a.map((r) => r[3]).sort((x, y) => x - y),
    mean = sum(d) / N,
    sd = N > 1 ? Math.sqrt(sum(d.map((x) => (x - mean) ** 2)) / (N - 1)) : NaN,
    area = sum(a.map((r) => r[2])),
    med = N ? (d[N >> 1] + d[(N - 1) >> 1]) / 2 : NaN;
  $("quality").textContent = N
    ? (N < 30 ? "Few regions · " : "") + "Check segmentation"
    : "No included regions";
  $("stats").innerHTML = [
    ["Included regions", N, data.length + " detected"],
    ["Mean diameter", fmt(mean), u + " · equivalent circle"],
    ["Median diameter", fmt(med), u + " · 50th percentile"],
    ["Mean area", fmt(area / N), u + "² per region"],
    ["Dark features", spots.length, "Unverified candidates"],
  ]
    .map(
      ([t, v, l]) =>
        "<div><small>" +
        t +
        "</small><b>" +
        v +
        "</b><small>" +
        l +
        "</small></div>",
    )
    .join("");
  function percentile(p) {
    let j = p * (N - 1),
      i = Math.floor(j);
    return d[i] + (j - i) * (d[Math.ceil(j)] - d[i]);
  }
  $("quant").textContent = N
    ? "P10 / P50 / P90　" +
      [0.1, 0.5, 0.9].map((p) => fmt(percentile(p))).join(" / ") +
      " " +
      u
    : "No included regions";
  summaryData = [N, fmt(mean), fmt(med), u, spots.length];
  compare();
  $("histnote").textContent = "Count by diameter (" + u + ")";
  $("scnote").textContent =
    "Axis ratio by area (" + u + "²) · select a point to inspect";
  if (N) {
    let X = d[N - 1] * 1.05,
      bins = Array(Math.min(24, Math.max(5, Math.ceil(Math.sqrt(N))))).fill(0);
    d.forEach((v) => bins[Math.floor((v / X) * bins.length)]++);
    let Y = Math.ceil(Math.max(...bins) / 4) * 4,
      W = 380 / bins.length;
    graph(
      "hist",
      X,
      Y,
      bins
        .map(
          (v, i) =>
            '<rect fill="#204fb1" x="' +
            (63 + W * i) +
            '" y="' +
            (176 - (152 * v) / Y) +
            '" width="' +
            (W - 2) +
            '" height="' +
            (152 * v) / Y +
            '"><title>' +
            fmt((i * X) / bins.length) +
            " – " +
            fmt(((i + 1) * X) / bins.length) +
            " " +
            u +
            " · " +
            v +
            " regions</title></rect>",
        )
        .join(""),
    );
    X = Math.max(...a.map((r) => r[2])) * 1.05;
    Y = Math.ceil(Math.max(...a.map((r) => r[4])) * 1.05);
    graph(
      "scatter",
      X,
      Y,
      a
        .map(
          (r) =>
            '<circle style="cursor:pointer" onclick="locate(' +
            r[0] +
            ')" cx="' +
            (63 + (380 * r[2]) / X) +
            '" cy="' +
            (176 - (152 * r[4]) / Y) +
            '" r="4" fill="#426948" opacity=".83"><title>Region ' +
            r[0] +
            " · " +
            fmt(r[2]) +
            " " +
            u +
            "² · " +
            fmt(r[4]) +
            "×</title></circle>",
        )
        .join(""),
    );
  } else
    $("hist").textContent = $("scatter").textContent = "No included regions";
  $("summary").innerHTML = [
    "Sample SD　" + fmt(sd) + " " + u,
    "CV　" + fmt((100 * sd) / mean) + "%",
    "Min / max　" + fmt(d[0]) + " / " + fmt(d[N - 1]) + " " + u,
    "Included area　" + fmt(area) + " " + u + "²",
  ]
    .map((x) => "<span>" + x + "</span>")
    .join("");
  table(
    "table",
    [
      "ID",
      "Include",
      "Area (" + u + "²)",
      "Diameter (" + u + ")",
      "Axis ratio",
      "X (" + u + ")",
      "Y (" + u + ")",
    ],
    rows,
    false,
  );
  table(
    "ft",
    [
      "ID",
      "Appearance",
      "Area (" + u + "²)",
      "Box center X (" + u + ")",
      "Box center Y (" + u + ")",
    ],
    spots.map((v, i) => [
      i + 1,
      v.type,
      v.area * factor,
      (((v.x + 0.5) * sw) / w) * k,
      (((v.y + 0.5) * sh) / h) * k,
    ]),
    true,
  );
  $("feature").textContent =
    spots.filter((v) => v.type.startsWith("Pore")).length +
    " pore-like spots · " +
    spots.filter((v) => v.type.startsWith("Linear")).length +
    " linear marks · " +
    fmt((100 * sum(spots.map((v) => v.area))) / n) +
    "% of field flagged. Confirm against the original. Dislocations unresolved.";
  $("math").textContent =
    sw +
    " × " +
    sh +
    " source → " +
    w +
    " × " +
    h +
    " analysis pixels. Contrast threshold " +
    $("threshold").value +
    " · " +
    ($("invert").checked ? "bright" : "dark") +
    " boundaries. Coordinates from upper left. Area = pixel count × " +
    factor.toPrecision(6) +
    " " +
    u +
    "². Equivalent diameter = 2√(area / π). CV = 100 × sample SD / mean diameter. " +
    (N
      ? "Region " +
        a[0][0] +
        " example: " +
        data[a[0][0] - 1].m +
        " pixels → " +
        fmt(a[0][2]) +
        " " +
        u +
        "² → " +
        fmt(a[0][3]) +
        " " +
        u +
        "."
      : "");
}
function csv(feat = false) {
  let link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(
      ["\uFEFF" + exportsData[+feat].map((r) => r.join(",")).join("\r\n")],
      { type: "text/csv;charset=utf-8" },
    ),
  );
  link.download = feat ? "CRUX-candidates.csv" : "CRUX-regions.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}
$("cal").oninput = report;
function openKey() {
  $("query").value = "";
  $("query").oninput();
  $("keybox").showModal();
  $("keybox").scrollTop = 0;
}
$("query").oninput = () => {
  let matches = 0;
  for (let el of document.querySelectorAll("dl div")) {
    el.hidden = !el.textContent
      .toLowerCase()
      .includes($("query").value.trim().toLowerCase());
    if (!el.hidden) matches++;
  }
  $("empty").hidden = matches > 0;
};
let reviews = {},
  pins = [],
  summaryData = [],
  illustration = false,
  measuring = false,
  point = null;
const statuses = ["Unreviewed", "Flagged", "Dismissed"];
function statusBox(id, v) {
  return (
    '<select aria-label="Review candidate ' +
    id +
    '" onclick="event.stopPropagation()" onchange="reviews[' +
    id +
    "]=this.value;exportsData[1][" +
    id +
    '][5]=this.value">' +
    statuses
      .map(
        (t) => "<option " + (v === t ? "selected" : "") + ">" + t + "</option>",
      )
      .join("") +
    "</select>"
  );
}
function openPanel(id) {
  $("msg").textContent = "";
  $(id).showModal();
}
function pin() {
  pins.push([$("sample").value || $("filename").textContent, ...summaryData]);
  compare();
}
function compare() {
  let t = document.createElement("table");
  for (let row of [
    ["Field", "Count", "Mean Ø", "Median Ø", "Unit", "Flags*"],
    ...pins,
    ["Current", ...summaryData],
  ]) {
    let tr = t.insertRow();
    for (let value of row) tr.insertCell().textContent = value;
  }
  $("compare").replaceChildren(
    t,
    "* All detected candidates, including dismissed ones.",
  );
}
function arm(enable = true) {
  measuring = enable;
  point = null;
  $("guide").hidden = !enable;
  $("raw").style.cursor = enable ? "crosshair" : "default";
  $("hint").textContent =
    "Enter the length and click the first endpoint on the source image.";
}
function coord(e) {
  let b = e.target.getBoundingClientRect(),
    s = Math.min(b.width / w, b.height / h);
  return [
    (e.clientX - b.left - b.width / 2) / s + w / 2,
    (e.clientY - b.top - b.height / 2) / s + h / 2,
  ];
}
$("raw").onclick = (e) => {
  if (!measuring) return;
  let [x, y] = coord(e),
    length = +$("known").value;
  if (x < 0 || x >= w || y < 0 || y >= h) return;
  if (!(length > 0)) {
    $("hint").textContent = "Enter a positive length first.";
    return;
  }
  if (!point) {
    point = [x, y];
    $("hint").textContent = "Click the opposite endpoint.";
    return;
  }
  let dist = Math.hypot(((x - point[0]) * sw) / w, ((y - point[1]) * sh) / h);
  if (dist < 3) {
    $("hint").textContent = "Use a longer span.";
    return;
  }
  $("cal").value = length / dist;
  arm(false);
  report();
};
for (let id of ["raw", "overlay"]) {
  $(id).onpointerleave = () => ($("zoom").hidden = true);
  $(id).onpointermove = (e) => {
    if (!$("lens").checked || innerWidth < 641) return;
    let [x, y] = coord(e),
      z = $("zoom"),
      c = ctx("zoom");
    z.hidden = false;
    z.style.left =
      (e.clientX > innerWidth - 250 ? e.clientX - 230 : e.clientX + 18) + "px";
    z.style.top =
      Math.max(0, Math.min(innerHeight - 215, e.clientY - 105)) + "px";
    c.fillStyle = "black";
    c.fillRect(0, 0, 210, 210);
    c.imageSmoothingEnabled = false;
    for (let layer of id === "raw" ? ["raw"] : ["base", "overlay"])
      c.drawImage($(layer), x - 35, y - 35, 70, 70, 0, 0, 210, 210);
  };
}
function download(link, name) {
  let a = document.createElement("a");
  a.href = link;
  a.download = "CRUX-" + name;
  a.click();
}
function snapshot() {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  for (let id of ["base", "overlay"]) c.getContext("2d").drawImage($(id), 0, 0);
  download(c.toDataURL(), "view.png");
}
function printRun() {
  $("exporter").close();
  $("paper").textContent = [
    "CRUX 1.0 · Exploratory analysis · " + new Date().toISOString(),
    $("sample").value,
    $("material").value,
    $("notes").value,
    "View · " +
      thumbs[stage] +
      " · " +
      $("state").textContent +
      " · " +
      $("percent").textContent,
  ]
    .filter(Boolean)
    .join("\n");
  window.print();
}
function saveRun() {
  let o = {
    version: 1,
    created: new Date().toISOString(),
    name: $("filename").textContent,
    illustration,
    sw,
    sh,
    w,
    h,
    preview: $("raw").toDataURL(),
    threshold: +$("threshold").value,
    invert: $("invert").checked,
    scale: $("cal").value,
    excluded: [...omit],
    reviews,
    record: ["sample", "material", "notes"].map((id) => $(id).value),
    results: exportsData,
  };
  let url = URL.createObjectURL(
    new Blob([JSON.stringify(o)], { type: "application/json" }),
  );
  download(url, "project.json");
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
$("restore").onchange = async (e) => {
  let f = e.target.files[0];
  if (!f) return;
  e.target.value = "";
  let ticket = ++request;
  try {
    if (f.size > 24000000) throw Error();
    let o = JSON.parse(await f.text()),
      scale = Math.min(1, 1200 / Math.max(o.sw, o.sh));
    if (
      o.version !== 1 ||
      ![o.sw, o.sh, o.w, o.h, o.threshold].every(Number.isInteger) ||
      Math.min(o.sw, o.sh) < 64 ||
      o.sw * o.sh > 4e7 ||
      Math.min(o.w, o.h) < 30 ||
      Math.round(o.sw * scale) !== o.w ||
      Math.round(o.sh * scale) !== o.h ||
      o.threshold < 4 ||
      o.threshold > 70 ||
      typeof o.name !== "string" ||
      o.name.length > 512 ||
      typeof o.illustration !== "boolean" ||
      typeof o.invert !== "boolean" ||
      typeof o.scale !== "string" ||
      o.scale.length > 80 ||
      !Array.isArray(o.record) ||
      o.record.length !== 3 ||
      !o.record.every((x) => typeof x === "string" && x.length <= 1500) ||
      !Array.isArray(o.excluded) ||
      !o.excluded.every(Number.isInteger) ||
      !o.reviews ||
      !Object.entries(o.reviews).every(
        ([k, v]) => /^\d+$/.test(k) && statuses.includes(v),
      ) ||
      typeof o.preview !== "string" ||
      !o.preview.startsWith("data:image/png;base64,iVBORw0KGgo")
    )
      throw Error();
    let img = new Image();
    img.src = o.preview;
    await img.decode();
    if (ticket !== request) return;
    if (img.width !== o.w || img.height !== o.h) throw Error();
    load(img, 0, 0, o.w, o.h, o.name, o.illustration);
    sw = o.sw;
    sh = o.sh;
    $("threshold").value = o.threshold;
    $("invert").checked = o.invert;
    $("cal").value = o.scale;
    analyze();
    reviews = o.reviews;
    omit = new Set(o.excluded.filter((id) => id > 0 && id <= data.length));
    ["sample", "material", "notes"].forEach(
      (id, i) => ($(id).value = o.record[i]),
    );
    report();
    $("project").close();
  } catch {
    $("msg").textContent =
      "Cannot read this project. Choose a CRUX 1.0 project JSON.";
  }
};

// Include the calculation record on paper and restore the reader's choice.
let printRecord;
window.addEventListener("beforeprint", () => {
  const record = document.querySelector("#math").closest("details");
  printRecord ??= record.open;
  record.open = true;
});
window.addEventListener("afterprint", () => {
  if (printRecord !== undefined)
    document.querySelector("#math").closest("details").open = printRecord;
  printRecord = undefined;
});
