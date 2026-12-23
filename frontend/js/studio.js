const Studio = (() => {
  const $ = (id) => document.getElementById(id),
    esc = (v) =>
      String(v ?? "—")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
  const colors = [
    "#9375ff",
    "#45d7ed",
    "#fca96b",
    "#50dfae",
    "#ee83b8",
    "#8996ac",
  ];
  const num = (v) => v.toLocaleString("en-US", { maximumFractionDigits: 2 }),
    sum = (a) => a.reduce((t, v) => t + v, 0),
    icon = (i) => '<i data-lucide="' + i + '"></i>';
  let dispose,
    request = 0;
  async function load(tab, name) {
    const root = $("pane-" + tab),
      token = ++request;
    dispose?.();
    root.classList.add("studio");
    root.textContent = "Reading data…";
    try {
      const res = await fetch("/api/explore/" + encodeURIComponent(name));
      if (!res.ok) throw Error("Dataset unavailable");
      const { rows, columns: C, numeric, total, width } = await res.json();
      if (token !== request) return;
      const N = numeric.map((k) => C.indexOf(k)),
        nums = (i) => rows.map((r) => r[i]).filter(Number.isFinite),
        empty = (v) => v == null || v === "";
      const title = {
        overview: "Data overview",
        quality: "Data quality",
        scenario: "What-if lab",
      }[tab];
      const options = (ids, sel) =>
        ids
          .map(
            (i) =>
              `<option value="${i}" ${i === sel ? "selected" : ""}>${esc(C[i])}</option>`,
          )
          .join("");
      const fields = C.map((_, i) => i),
        cats = fields.filter((i) => !N.includes(i)),
        counts = fields.map(
          (i) => new Set(rows.map((r) => JSON.stringify(r[i]))).size,
        );
      const partial = total > rows.length || width > C.length;
      root.innerHTML = `<div class="line"><div><h1>${title}</h1><p>${esc(name)}　·　${partial ? "Preview only · first " : ""}${num(rows.length)} rows　·　${C.length} columns${partial ? " of " + num(total) + " × " + width : ""}</p></div><div class="studio-tools actions"></div></div><div class="studio-work"></div>`;
      const work = root.querySelector(".studio-work");
      if (!rows.length || !C.length) {
        work.textContent = "No records to explore.";
        return;
      }
      const missing = fields.map((i) => rows.filter((r) => empty(r[i])).length),
        duplicates =
          rows.length - new Set(rows.map((r) => JSON.stringify(r))).size;
      const cards = (items) =>
        '<div class="metrics">' +
        items
          .map(([label, value, symbol, a], i) => {
            let spark = "";
            if (a?.length > 1) {
              const chunks = Math.min(18, a.length),
                v = Array.from({ length: chunks }, (_, j) =>
                  sum(
                    a.slice(
                      Math.floor((j * a.length) / chunks),
                      Math.floor(((j + 1) * a.length) / chunks),
                    ),
                  ),
                );
              const low = Math.min(...v),
                range = Math.max(...v) - low || 1;
              const path = v
                .map(
                  (u, k) =>
                    (k ? "L" : "M") +
                    (k * 90) / (chunks - 1) +
                    " " +
                    (30 - (26 * (u - low)) / range),
                )
                .join(" ");
              spark = `<svg viewBox="0 0 90 36" aria-label="Totals by consecutive row groups"><defs><linearGradient id="g${i}" x2="0" y2="1"><stop stop-color="${colors[i]}" stop-opacity=".4"/><stop offset="100%" stop-color="${colors[i]}" stop-opacity="0"/></linearGradient></defs><path d="${path} L90 36 H0Z" fill="url(#g${i})"/><path d="${path}" stroke="${colors[i]}" fill="none" stroke-width="2"/></svg>`;
            }
            return `<div class="tile metric" style="--ink:${colors[i]}"><label><span>${icon(symbol)}</span>${esc(label)}</label><strong>${esc(value)}</strong>${String(value).length < 10 ? spark : ""}</div>`;
          })
          .join("") +
        "</div>";
      const profile = [
        ["Records", num(rows.length), "database"],
        ["Numeric fields", N.length, "hash"],
        ["Missing cells", num(sum(missing)), "circle-alert"],
        ["Duplicate rows", num(duplicates), "copy"],
      ];
      if (tab === "quality") {
        work.innerHTML =
          cards(profile) +
          `<div class="tile" style="margin-top:18px"><h2>Column profile</h2><p>Blank and null cells count as missing. Duplicates exclude the first copy.</p><div class="scroll"><table><thead><tr>${["Field", "Type", "Missing", "Distinct incl. blanks", "Min", "Median", "Max"].map((k) => "<th>" + k + "</th>").join("")}</tr></thead><tbody>${fields
            .map((i) => {
              const a = nums(i).sort((a, b) => a - b),
                m = a.length >> 1;
              return (
                "<tr>" +
                [
                  C[i],
                  N.includes(i) ? "Numeric" : "Other",
                  missing[i],
                  counts[i],
                  ...(a.length
                    ? [
                        num(a[0]),
                        num(a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2),
                        num(a.at(-1)),
                      ]
                    : ["—", "—", "—"]),
                ]
                  .map((v) => "<td>" + esc(v) + "</td>")
                  .join("") +
                "</tr>"
              );
            })
            .join("")}</tbody></table></div></div>`;
      } else if (tab === "scenario") {
        if (!N.length) {
          work.textContent = "Select a dataset with numeric columns.";
          return;
        }
        work.innerHTML = `<div class="split"><div class="tile"><div class="line"><h2>Adjust a total</h2><select aria-label="Measure" id="measure">${options(N, N[0])}</select></div><p>Choose an additive measure such as sales or units sold.</p><br><label>Change per unit <b id="rate"></b><input type="range" min="-50" max="100" value="10" id="change"></label><label>Change in volume <b id="vol"></b><input type="range" min="-50" max="100" value="0" id="volume"></label><button class="tool" id="reset">Reset assumptions</button></div><div class="tile"><p>Current total</p><output id="base"></output><p>Scenario total</p><output id="future" style="color:#56dfcb"></output><p id="difference"></p></div></div><p>This calculation multiplies the current total by both change factors. It assumes independent changes and does not predict demand.</p>`;
        function simulate() {
          const a = +$("change").value,
            b = +$("volume").value,
            base = sum(nums(+$("measure").value)),
            future = base * (1 + a / 100) * (1 + b / 100);
          $("rate").textContent = a + "%";
          $("vol").textContent = b + "%";
          $("base").textContent = num(base);
          $("future").textContent = num(future);
          $("difference").textContent = "Difference  " + num(future - base);
        }
        work.oninput = simulate;
        $("reset").onclick = () => {
          $("change").value = $("volume").value = 0;
          simulate();
        };
        simulate();
      } else {
        root.querySelector(".studio-tools").innerHTML =
          '<button class="tool" id="export">' +
          icon("download") +
          "Export CSV</button>";
        const sales = ["Sales", "Profit", "Quantity", "Shipping_Cost"].every(
          (k) => C.includes(k) && numeric.includes(k),
        );
        const metrics = sales
          ? ["Sales", "Profit", "Quantity", "Shipping_Cost"].map((k, i) => {
              const a = nums(C.indexOf(k));
              return [
                ["Total sales", "Total profit", "Units sold", "Shipping cost"][
                  i
                ],
                num(sum(a)),
                ["wallet", "trending-up", "package", "truck"][i],
                a,
              ];
            })
          : profile;
        const group = cats.includes(C.indexOf("Category"))
          ? C.indexOf("Category")
          : (cats.find((i) => counts[i] > 1 && counts[i] < 15) ?? cats[0] ?? 0);
        const axes = N.length >= 2 ? N : [...N, C.length];
        if (axes.length === 1) axes.unshift(-1);
        const opts = (i) =>
          options(
            axes.filter((k) => k >= 0 && k < C.length),
            i,
          ) +
          (axes.includes(C.length)
            ? '<option value="' +
              C.length +
              '" ' +
              (i === C.length ? "selected" : "") +
              ">Row number</option>"
            : "");
        work.innerHTML =
          cards(metrics) +
          `<div class="split"><div class="tile graph"><div class="line"><h2>Data landscape</h2><div class="modes"><button id="three" class="on">3D</button><button id="two">2D</button></div></div><p id="caption"></p><canvas id="scene" tabindex="0"></canvas><div class="line"><div class="actions"><label>X　<select id="axisX">${opts(sales ? C.indexOf("Sales") : axes[0])}</select></label><label>Y　<select id="axisY">${opts(sales ? C.indexOf("Profit") : axes[1])}</select></label></div><button class="tool" title="Reset camera" id="camera" aria-label="Reset camera">${icon("rotate-ccw")}</button></div></div><div class="tile"><div class="line"><h2>Breakdown</h2><select aria-label="Group by" id="group">${options(fields, group)}</select></div><div id="donut"></div></div></div>
 <div class="tile"><div class="line"><h2>Data explorer</h2><input type="search" id="search" placeholder="Search rows…" aria-label="Search rows"></div><div class="scroll"><table><thead><tr>${C.map((c, i) => '<th><button data-sort="' + i + '">' + esc(c) + " ↕</button></th>").join("")}</tr></thead><tbody id="records"></tbody></table></div><div class="line"><p id="amount"></p><div class="actions"><button class="tool" id="prev">Previous</button><button class="tool" id="next">Next</button></div></div></div>`;
        let flat = false;
        function paint() {
          dispose?.();
          const a = +$("axisX").value,
            b = +$("axisY").value;
          const pairs = rows
            .map((r, i) => [
              a === C.length ? i + 1 : r[a],
              b === C.length ? i + 1 : r[b],
            ])
            .filter((p) => p.every(Number.isFinite));
          $("caption").textContent = flat
            ? "Each point represents one complete pair."
            : "Drag to rotate · Peaks show higher concentrations of rows.";
          $("two").classList.toggle("on", flat);
          $("three").classList.toggle("on", !flat);
          dispose = surface(
            $("scene"),
            pairs,
            C[a] || "Row",
            C[b] || "Row",
            flat,
          );
        }
        if (N.length) {
          $("two").onclick = () => {
            flat = true;
            paint();
          };
          $("three").onclick = () => {
            flat = false;
            paint();
          };
          $("axisX").onchange =
            $("axisY").onchange =
            $("camera").onclick =
              paint;
          paint();
        } else
          root.querySelector(".graph").innerHTML =
            "<h2>Data landscape</h2><p>Select a dataset with a numeric column to plot it.</p>";
        function donut() {
          const groups = new Map();
          for (const r of rows) {
            const key = String(r[+$("group").value] ?? "(missing)");
            groups.set(key, (groups.get(key) || 0) + 1);
          }
          let parts = [...groups].sort((a, b) => b[1] - a[1]);
          if (parts.length > 6)
            parts = [
              ...parts.slice(0, 5),
              ["All remaining", sum(parts.slice(5).map((p) => p[1]))],
            ];
          let end = 0;
          const stops = parts
            .map(([, v], i) => {
              const start = end;
              end += (100 * v) / rows.length;
              return (
                colors[i] +
                " " +
                start +
                "% " +
                Math.max(start, end - 0.45) +
                "%, #111521 " +
                Math.max(start, end - 0.45) +
                "% " +
                end +
                "%"
              );
            })
            .join(",");
          $("donut").innerHTML =
            `<div class="ring" style="background:conic-gradient(${stops})"><div>${num(rows.length)}<span>Records</span></div></div>` +
            parts
              .map(
                ([key, v], i) =>
                  `<div class="legend"><i style="background:${colors[i]}"></i><span class="truncate" title="${esc(key)}">${esc(key)}</span><strong>${v}</strong>${((100 * v) / rows.length).toFixed(1)}%</div>`,
              )
              .join("");
        }
        $("group").onchange = donut;
        donut();
        let page = 0,
          filtered = rows.slice(),
          sort = -1,
          dir = 1;
        function table() {
          const start = page * 10;
          $("records").innerHTML = filtered
            .slice(start, start + 10)
            .map(
              (r) =>
                "<tr>" +
                r.map((v) => "<td>" + esc(v) + "</td>").join("") +
                "</tr>",
            )
            .join("");
          $("amount").textContent = filtered.length
            ? start +
              1 +
              "–" +
              Math.min(start + 10, filtered.length) +
              " of " +
              filtered.length +
              " matching rows"
            : "No matches";
          $("prev").disabled = !page;
          $("next").disabled = start + 10 >= filtered.length;
          $("export").disabled = !filtered.length;
        }
        function filter() {
          page = 0;
          const q = $("search").value.trim().toLowerCase();
          filtered = rows.filter(
            (r) =>
              !q ||
              r.some((v) =>
                String(v ?? "")
                  .toLowerCase()
                  .includes(q),
              ),
          );
          if (sort >= 0)
            filtered.sort(
              (a, b) =>
                dir *
                (Number.isFinite(a[sort]) && Number.isFinite(b[sort])
                  ? a[sort] - b[sort]
                  : String(a[sort] ?? "").localeCompare(
                      String(b[sort] ?? ""),
                      undefined,
                      { numeric: true },
                    )),
            );
          table();
        }
        root.querySelectorAll("[data-sort]").forEach(
          (btn) =>
            (btn.onclick = () => {
              const k = +btn.dataset.sort;
              dir = sort === k ? -dir : 1;
              sort = k;
              filter();
            }),
        );
        $("prev").onclick = () => {
          page--;
          table();
        };
        $("next").onclick = () => {
          page++;
          table();
        };
        $("search").oninput = filter;
        table();
        $("export").onclick = () => {
          const quote = (v) =>
            '"' +
            (typeof v === "string" && /^\s*[=+@-]/.test(v) ? "'" : "") +
            String(v ?? "").replaceAll('"', '""') +
            '"';
          const csv = [C, ...filtered]
            .map((r) => r.map(quote).join(","))
            .join("\r\n");
          const a = document.createElement("a");
          a.download = name + "-view.csv";
          a.href = URL.createObjectURL(
            new Blob(["\ufeff", csv], { type: "text/csv" }),
          );
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        };
      }
      lucide.createIcons();
    } catch (e) {
      root.textContent = "Could not open this view. " + e.message;
      console.error(e);
    }
  }
  return { load };
})();
