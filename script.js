"use strict";
const $ = i => document.getElementById(i);
const fm = x => isFinite(x) ? x.toLocaleString("vi-VN", { maximumFractionDigits: 2 }) : "–";
const bed = (n, d, a) => n * d * (1 + d / a);
const eqd2 = (b, a) => b / (1 + 2 / a);
const solveD = (b, m, a) => (-a + Math.sqrt(a * a + 4 * (b / m) * a)) / 2; // m·d·(1+d/a)=b
const val = i => parseFloat($(i).value);
const C = { t: "#527FA3", o: "#2F7D62", navy: "#17324D" };

const MODS = {
  1: ["Module 1: BED cơ bản (không tái sinh)", "BED = n·d·(1 + d/(α/β)). Có thể so sánh phác đồ A với phác đồ B."],
  2: ["Module 2: BED có tính tái sinh", "BED = n·d·(1 + d/(α/β)) − K·(T − Tk), chỉ trừ khi T > Tk. Hiệu chỉnh áp dụng cho mô bướu; mô lành muộn không hiệu chỉnh."],
  3: ["Module 3: Chuyển đổi phác đồ", "Tìm phác đồ mới có BED của mô bướu tương đương phác đồ gốc, rồi kiểm tra BED mô lành."],
  4: ["Module 4: Sửa sai phân liều", "Bù phần BED bướu còn thiếu bằng cách chỉnh các phân liều còn lại, rồi kiểm tra BED mô lành."]
};
const PRESETS = [
  ["Mô lành đáp ứng muộn (OAR chung): 3 Gy", 3, "o", "Khoảng 2–3 Gy; rất nhạy với tăng liều mỗi phân liều."],
  ["Tủy sống: 2 Gy", 2, "o", "Cấu trúc liên tục; giới hạn liều tối đa nghiêm ngặt."],
  ["Thần kinh thị: 1,6 Gy", 1.6, "o", "Giới hạn liều tối đa nghiêm ngặt."],
  ["Tuyến tiền liệt (bướu): 1,5 Gy", 1.5, "t", "Khoảng 1,1–1,5 Gy; thấp hơn mô lành lân cận nên hưởng lợi khi hạ phân liều."],
  ["Ung thư vú (bướu): 4 Gy", 4, "t", "Khoảng 3–5 Gy (START); gần với mô vú lành và thành ngực (3–3,5 Gy)."],
  ["Đầu cổ / mô đáp ứng sớm (bướu): 10 Gy", 10, "t", "Khoảng 8–12 Gy; tăng sinh nhanh, chịu ảnh hưởng mạnh của tổng thời gian T."]
];
const SAMPLES = {
  1: { n: 25, d: 2, abT: 10, abO: 3, cmp: true, nb: 15, db: 2.6667 },
  2: { n: 30, d: 2, abT: 10, abO: 3, T: 42, Tk: 21, kmode: "kd", K: 0.9 },
  3: { n: 25, d: 2, abT: 4, abO: 3, m3: "m3d", n2: 15 },
  4: { n: 30, d: 1.8, abT: 10, abO: 3, ne: 5, de: 2, m4: "fix" }
};
let mod = 1;

/* ---------- Tính toán từng module ---------- */
function need(ids) {
  for (const i of ids) if (!(val(i) > 0)) throw new Error("Hãy nhập số dương cho tất cả các trường bắt buộc (đang thiếu hoặc sai: " + i + ").");
}
function c1() {
  need(["n", "d", "abT", "abO"]);
  const n = val("n"), d = val("d"), at = val("abT"), ao = val("abO");
  const A = { bt: bed(n, d, at), bo: bed(n, d, ao) };
  const R = { k: [["BED bướu (A)", A.bt, "t"], ["BED mô lành (A)", A.bo, "o"], ["EQD2 bướu (A)", eqd2(A.bt, at), "t"], ["EQD2 mô lành (A)", eqd2(A.bo, ao), "o"], ["Tổng liều vật lý D (A)", n * d, "t"]],
    f: [`BED_A = n·d·(1 + d/(α/β))`, `Bướu: ${fm(n)}·${fm(d)}·(1 + ${fm(d)}/${fm(at)}) = ${fm(A.bt)} Gy`, `Mô lành: ${fm(n)}·${fm(d)}·(1 + ${fm(d)}/${fm(ao)}) = ${fm(A.bo)} Gy`, `EQD2 = BED/(1 + 2/(α/β))`],
    ds: [d], sch: [{ n, d }], bars: [["BED (Gy)", [["Bướu A", A.bt, "t"], ["Mô lành A", A.bo, "o"]]]], safe: null, dd: [d] };
  if ($("cmp").checked) {
    need(["nb", "db"]);
    const nb = val("nb"), db = val("db"), B = { bt: bed(nb, db, at), bo: bed(nb, db, ao) };
    R.k.push(["BED bướu (B)", B.bt, "t"], ["BED mô lành (B)", B.bo, "o"], ["EQD2 bướu (B)", eqd2(B.bt, at), "t"], ["EQD2 mô lành (B)", eqd2(B.bo, ao), "o"], ["Tổng liều vật lý D (B)", nb * db, "t"]);
    R.f.push(`Bướu B: ${fm(nb)}·${fm(db)}·(1 + ${fm(db)}/${fm(at)}) = ${fm(B.bt)} Gy`, `Mô lành B: ${fm(nb)}·${fm(db)}·(1 + ${fm(db)}/${fm(ao)}) = ${fm(B.bo)} Gy`);
    R.bars[0][1].push(["Bướu B", B.bt, "t"], ["Mô lành B", B.bo, "o"]);
    R.bars.push(["EQD2 (Gy)", [["Bướu A", eqd2(A.bt, at), "t"], ["Bướu B", eqd2(B.bt, at), "t"], ["Mô lành A", eqd2(A.bo, ao), "o"], ["Mô lành B", eqd2(B.bo, ao), "o"]]]);
    R.safe = [A.bo, B.bo, "BED mô lành phác đồ A", "BED mô lành phác đồ B"]; R.sch.push({ n: nb, d: db, dash: 1 }); R.dd.push(db);
  }
  return R;
}
function c2() {
  need(["n", "d", "abT", "abO", "T", "Tk"]);
  const n = val("n"), d = val("d"), at = val("abT"), ao = val("abO"), T = val("T"), Tk = val("Tk");
  let K;
  if ($("kmode").value === "kd") { need(["K"]); K = val("K"); } else { need(["al", "Tp"]); K = Math.LN2 / (val("al") * val("Tp")); }
  const b0 = bed(n, d, at), ded = T > Tk ? K * (T - Tk) : 0, b1 = b0 - ded, bo = bed(n, d, ao);
  return { k: [["BED bướu (không tái sinh)", b0, "t"], ["Khấu trừ K·(T − Tk)", ded, "t"], ["BED bướu (có tái sinh)", b1, "t"], ["EQD2 bướu (có tái sinh)", eqd2(b1, at), "t"], ["BED mô lành", bo, "o"]],
    f: [`BED_0 = ${fm(n)}·${fm(d)}·(1 + ${fm(d)}/${fm(at)}) = ${fm(b0)} Gy`, `K = ${fm(K)} Gy/ngày` + ($("kmode").value === "ka" ? ` (= ln2/(α·Tpot))` : ""),
      T > Tk ? `T = ${fm(T)} > Tk = ${fm(Tk)}: khấu trừ = ${fm(K)}·(${fm(T)} − ${fm(Tk)}) = ${fm(ded)} Gy` : `T = ${fm(T)} ≤ Tk = ${fm(Tk)}: chưa vượt ngưỡng trì hoãn, không có số hạng khấu trừ.`,
      `BED hiệu chỉnh = ${fm(b0)} − ${fm(ded)} = ${fm(b1)} Gy`],
    ds: [d], sch: [{ n, d }], dd: [d], safe: null, bars: [["BED bướu (Gy)", [["Không tái sinh", b0, "t"], ["Bị khấu trừ", ded, "w"], ["Có tái sinh", b1, "t"]]]],
    info: T <= Tk ? ["Chưa vượt ngưỡng trì hoãn Tk nên BED không đổi."] : [] };
}
function c3() {
  need(["n", "d", "abT", "abO"]);
  const n1 = val("n"), d1 = val("d"), at = val("abT"), ao = val("abO"), B1 = bed(n1, d1, at), Bo1 = bed(n1, d1, ao);
  let n2, d2, ex = [];
  if ($("m3").value === "m3d") { need(["n2"]); n2 = val("n2"); d2 = solveD(B1, n2, at); ex.push(`d₂ = [−(α/β) + √((α/β)² + 4·(BED₁/n₂)·(α/β))]/2 = ${fm(d2)} Gy`); }
  else {
    need(["d2"]); d2 = val("d2"); const nx = B1 / (d2 * (1 + d2 / at)); n2 = Math.max(1, Math.round(nx));
    ex.push(`n₂ lý thuyết = BED₁/[d₂·(1 + d₂/(α/β))] = ${fm(nx)} buổi → làm tròn ${n2} buổi`);
    d2 = solveD(B1, n2, at); ex.push(`Tính lại d₂ cho ${n2} buổi nguyên = ${fm(d2)} Gy`);
  }
  const B2 = bed(n2, d2, at), Bo2 = bed(n2, d2, ao);
  return { k: [["Liều mới d₂ (Gy)", d2, "t"], ["Số buổi n₂", n2, "t"], ["Tổng liều mới (Gy)", n2 * d2, "t"], ["BED bướu mới", B2, "t"], ["EQD2 bướu mới", eqd2(B2, at), "t"], ["BED mô lành mới", Bo2, "o"]],
    f: [`BED₁ (bướu) = ${fm(n1)}·${fm(d1)}·(1 + ${fm(d1)}/${fm(at)}) = ${fm(B1)} Gy`, ...ex, `Kiểm chứng: BED₂ = ${fm(n2)}·${fm(d2)}·(1 + ${fm(d2)}/${fm(at)}) = ${fm(B2)} Gy`],
    ds: [d1, d2], sch: [{ n: n1, d: d1 }, { n: n2, d: d2, dash: 1 }], dd: [d1, d2], safe: [Bo1, Bo2, "BED mô lành phác đồ gốc", "BED mô lành phác đồ mới"],
    bars: [["BED (Gy)", [["Bướu gốc", B1, "t"], ["Bướu mới", B2, "t"], ["Mô lành gốc", Bo1, "o"], ["Mô lành mới", Bo2, "o"]]]] };
}
function c4() {
  need(["n", "d", "abT", "abO", "de"]);
  const np = val("n"), dp = val("d"), at = val("abT"), ao = val("abO"), ne = val("ne"), de = val("de");
  if (isNaN(ne) || ne < 0) throw new Error("Số phân liều đã chiếu nₑ phải ≥ 0.");
  if (ne >= np || ne * de >= np * dp) throw new Error("Không thể bù: nₑ ≥ nₚ hoặc tổng liều đã chiếu ≥ tổng liều kế hoạch. Hãy kiểm tra lại số liệu.");
  const Bp = bed(np, dp, at), Be = bed(ne, de, at), miss = Bp - Be, Bpo = bed(np, dp, ao);
  if (miss <= 0) throw new Error("BED bướu đã nhận ≥ BED kế hoạch: không cần bù thêm theo bướu.");
  let m = np - ne, dc, ex = [];
  if ($("m4").value === "fix") { dc = solveD(miss, m, at); ex.push(`Giữ m = ${m} buổi: m·d'·(1 + d'/(α/β)) = BED_thiếu → d' = ${fm(dc)} Gy`); }
  else {
    const Dc = np * dp - ne * de, dx = at * (miss / Dc - 1);
    if (dx <= 0) throw new Error("Giữ tổng liều không thể bù đủ BED (cần liều mỗi buổi lớn hơn mức hiện tại). Hãy chọn phương pháp giữ số buổi.");
    m = Math.max(1, Math.round(Dc / dx)); dc = Dc / m;
    ex.push(`Giữ D_còn = ${fm(Dc)} Gy: d' = (α/β)·(BED_thiếu/D_còn − 1) = ${fm(dx)} Gy → ${fm(Dc / dx)} buổi, làm tròn ${m} buổi, d' = ${fm(dc)} Gy`);
  }
  const Bt = Be + bed(m, dc, at), Bo = bed(ne, de, ao) + bed(m, dc, ao);
  return { k: [["BED bướu kế hoạch", Bp, "t"], ["BED bướu đã nhận", Be, "t"], ["BED bướu còn thiếu", miss, "t"], ["Liều mỗi buổi đề xuất d' (Gy)", dc, "t"], ["Số buổi còn lại", m, "t"], ["BED mô lành sau bù", Bo, "o"]],
    f: [`BED_kế hoạch = ${fm(np)}·${fm(dp)}·(1 + ${fm(dp)}/${fm(at)}) = ${fm(Bp)} Gy`, `BED_đã nhận = ${fm(ne)}·${fm(de)}·(1 + ${fm(de)}/${fm(at)}) = ${fm(Be)} Gy`, `BED_thiếu = ${fm(Bp)} − ${fm(Be)} = ${fm(miss)} Gy`, ...ex, `Kiểm tra: BED bướu tổng = ${fm(Bt)} Gy (kế hoạch ${fm(Bp)} Gy)`],
    ds: [dp, de, dc], sch: [{ n: np, d: dp }, { n: ne + m, d: dc, dash: 1 }], dd: [dp, de, dc], safe: [Bpo, Bo, "BED mô lành kế hoạch", "BED mô lành sau bù"],
    bars: [["Tiến độ BED bướu (Gy)", [["Kế hoạch", Bp, "t"], ["Đã nhận", Be, "t"], ["Bù thêm", bed(m, dc, at), "w"]]]] };
}

/* ---------- Hiển thị kết quả ---------- */
function render() {
  const out = $("out"), ch = $("charts");
  try {
    const R = { 1: c1, 2: c2, 3: c3, 4: c4 }[mod](); lastR = R;
    let h = "";
    if (R.dd.some(x => x > 8)) h += `<div class="msg warn"><b>Cần chú ý:</b> liều mỗi phân liều d &gt; 8 Gy. Mô hình LQ kém tin cậy ở dải liều rất cao (ví dụ SBRT); hãy đối chiếu với tài liệu lâm sàng.</div>`;
    (R.info || []).forEach(t => h += `<div class="msg ok">${t}</div>`);
    h += `<div class="kpis">` + R.k.map(([l, v, c]) => `<div class="kpi ${c === "o" ? "o" : ""}"><small>${l}</small><b>${fm(v)}</b> <small>${/Số buổi/.test(l) ? "buổi" : "Gy"}</small></div>`).join("") + `</div>`;
    h += `<button class="sec" id="addref" type="button">Thêm vào bảng đối chiếu</button><h3>Công thức và các bước thay số</h3><pre>${R.f.join("\n")}</pre>`;
    if (R.safe) {
      const [ref, nw, lr, ln] = R.safe, bad = nw > ref * 1.0001;
      h += `<h3>Kiểm tra an toàn mô lành (OAR)</h3><table><tr><th>Chỉ số</th><th>BED (Gy)</th></tr><tr><td>${lr}</td><td>${fm(ref)}</td></tr><tr><td>${ln}</td><td>${fm(nw)}</td></tr></table>`;
      h += bad ? `<div class="msg err"><b>Lỗi/Cảnh báo:</b> BED mô lành vượt mức ban đầu ${fm(nw - ref)} Gy. Nên tăng số phân liều (giảm liều mỗi buổi) hoặc xem lại giới hạn dung nạp với vật lý y khoa.</div>` : `<div class="msg ok"><b>Hoàn tất:</b> BED mô lành không vượt mức ban đầu.</div>`;
    }
    out.innerHTML = h; ch.innerHTML = survChart(R.sch) + R.bars.map(b => barChart(b[0], b[1])).join("");
  } catch (e) {
    out.innerHTML = `<div class="msg err"><b>Lỗi:</b> ${e.message}</div>`; ch.innerHTML = "";
  }
}

/* ---------- Biểu đồ SVG ---------- */
function survChart(sch) {
  const W = 520, H = 270, L = 52, B = 42, Tp = 10, Rr = 12, aT = 0.3, aO = 0.15, ab = [val("abT"), val("abO")];
  const xm = Math.max(...sch.map(s => s.n * s.d)) * 1.15, ymin = -10;
  const X = x => L + x / xm * (W - L - Rr), Y = y => Tp + (-y / -ymin) * (H - Tp - B);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Đường cong sống sót LQ"><rect width="${W}" height="${H}" fill="#fff"/>`;
  for (let y = 0; y >= ymin; y -= 2) s += `<line x1="${L}" x2="${W - Rr}" y1="${Y(y)}" y2="${Y(y)}" stroke="#DCE5ED"/><text x="${L - 6}" y="${Y(y) + 4}" font-size="11" text-anchor="end" fill="#263746">${y}</text>`;
  for (let i = 0; i <= 5; i++) { const x = xm * i / 5; s += `<text x="${X(x)}" y="${H - B + 16}" font-size="11" text-anchor="middle" fill="#263746">${fm(x)}</text>`; }
  s += `<text x="${(L + W) / 2}" y="${H - 6}" font-size="12" text-anchor="middle" fill="#263746">Tổng liều vật lý D (Gy)</text><text transform="translate(13 ${H / 2}) rotate(-90)" font-size="12" text-anchor="middle" fill="#263746">log10 (SF)</text>`;
  sch.forEach(sc => [[aT, ab[0], C.t], [aO, ab[1], C.o]].forEach(([a, r, col]) => {
    const be = a / r, D = sc.n * sc.d, f = x => Math.max(ymin, -x * (a + be * sc.d) / Math.LN10);
    let p = ""; for (let i = 0; i <= 80; i++) { const x = xm * i / 80; p += (i ? "L" : "M") + X(x).toFixed(1) + " " + Y(f(x)).toFixed(1); }
    s += `<path d="${p}" fill="none" stroke="${col}" stroke-width="2.5" ${sc.dash ? 'stroke-dasharray="6 4"' : ""}/><circle cx="${X(D)}" cy="${Y(f(D))}" r="4.5" fill="${col}"/>`;
  }));
  return `<div class="leg"><span><i style="border-color:${C.t}"></i>Mô bướu (α/β cao, ít cong)</span><span><i style="border-color:${C.o}"></i>Mô lành muộn (α/β thấp, cong mạnh)</span>${sch.length > 1 ? "<span>Nét liền: phác đồ gốc/A; nét đứt: phác đồ mới/B</span>" : ""}</div>` + s + `</svg><p class="muted">Minh họa với α bướu = 0,3 và α mô lành = 0,15 Gy⁻¹ (giả định); chấm tròn là liều của phác đồ.</p>`;
}
function barChart(title, items) {
  const W = 520, LW = 112, T = 26, RH = 32, H = T + items.length * RH + 6, mx = Math.max(...items.map(i => i[1]), 1), bw = W - LW - 56;
  const col = { t: C.t, o: C.o, w: "#E58B3A" };
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}"><text x="4" y="14" font-size="12" font-weight="600" class="ttl">${title}</text><line x1="${LW}" x2="${LW}" y1="${T - 4}" y2="${H - 4}" class="gl"/>`;
  items.forEach(([l, v, c], i) => {
    const y = T + i * RH, w = Math.max(0, v / mx * bw);
    s += `<text x="${LW - 8}" y="${y + 17}" font-size="11" text-anchor="end" class="tx">${l}</text><rect x="${LW}" y="${y + 4}" width="${w}" height="22" fill="${col[c]}" rx="3"/><text x="${LW + w + 6}" y="${y + 19}" font-size="12" class="tx">${fm(v)}</text>`;
  });
  return s + `</svg>`;
}

/* ---------- Giao diện ---------- */
function vis() {
  const keys = [$("kmode").value, $("m3").value, $("cmp").checked ? "cmp" : ""];
  document.querySelectorAll("[data-m]:not(button)").forEach(e => {
    const okM = e.dataset.m.split(" ").includes(String(mod)), x = e.dataset.x;
    e.hidden = !(okM && (!x || keys.includes(x)));
  });
  if (MODS[mod]) { $("mtitle").textContent = MODS[mod][0]; $("mdesc").textContent = MODS[mod][1]; }
  document.querySelector("main").hidden = mod === 5; $("refview").hidden = mod !== 5;
  ["preset", "sample", "copy"].forEach(i => $(i).hidden = mod === 5);
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", +b.dataset.m === mod));
}
function setMod(m) { mod = m; vis(); if (m === 5) renderRef(); else render(); }
function sample() {
  Object.entries(SAMPLES[mod]).forEach(([k, v]) => { const e = $(k); if (e.type === "checkbox") e.checked = v; else e.value = v; });
  vis(); render();
}
PRESETS.forEach((p, i) => { const o = document.createElement("option"); o.value = i; o.textContent = p[0]; $("preset").appendChild(o); });
$("preset").onchange = e => {
  if (e.target.value === "") return;
  const [name, v, role, note] = PRESETS[e.target.value];
  $(role === "t" ? "abT" : "abO").value = v;
  $("presetnote").hidden = false; $("presetnote").textContent = `Đã điền α/β ${role === "t" ? "mô bướu" : "mô lành"} = ${v} Gy. ${note} Đây là ước tính, có khoảng tin cậy rộng.`;
  render();
};
document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => setMod(+b.dataset.m));
$("calc").onclick = render; $("sample").onclick = sample;
document.querySelector("form").addEventListener("input", () => { vis(); render(); });
$("copy").onclick = () => { navigator.clipboard.writeText(MODS[mod][0] + "\n\n" + $("out").innerText).then(() => { $("copy").textContent = "Đã sao chép"; setTimeout(() => $("copy").textContent = "Sao chép tóm tắt", 1500); }); };
$("print").onclick = () => window.print();

/* ---------- Bảng đối chiếu ---------- */
let lastR, REF;
const REF0 = [
  ["Tuyến tiền liệt, chuẩn", 39, 2, 1.5, 3, "Báo cáo, Bảng 3.1"],
  ["Tuyến tiền liệt, CHHiP", 20, 3, 1.5, 3, "Báo cáo, 26 ngày"],
  ["Tuyến tiền liệt, PACE-B", 5, 7.25, 1.5, 3, "Báo cáo, 5 ngày"],
  ["Ung thư vú, chuẩn", 25, 2, 3.5, 3, "Báo cáo, Bảng 3.1"],
  ["Ung thư vú, START-B", 15, 2.67, 3.5, 3, "Báo cáo, 21 ngày"],
  ["Ung thư vú, FAST-Forward", 5, 5.2, 3.5, 3, "Báo cáo, 5 ngày"],
  ["Phổi NSCLC, RTOG 0236", 3, 18, 10, 3, "SBRT, cần IGRT"]
].map(([name, n, d, abT, abO, note]) => ({ name, n, d, abT, abO, note }));
REF = REF0.map(r => ({ ...r }));
const nf = k => x => x.toLocaleString("vi-VN", { minimumFractionDigits: k, maximumFractionDigits: k }), f1 = nf(1), f2 = nf(2);
const ADD = {
  1: R => R.sch.map((s, i) => ({ name: `Module 1, phác đồ ${i ? "B" : "A"}: ${s.n} × ${f2(s.d)} Gy`, n: s.n, d: s.d, note: "Module 1" })),
  2: R => [{ name: `Có tái sinh, ${val("n")} × ${f2(val("d"))} Gy`, n: val("n"), d: val("d"), note: `Module 2, T = ${val("T")} ngày, BED net ${f1(R.k[2][1])} Gy` }],
  3: R => [{ name: `Phác đồ mới, ${R.sch[1].n} × ${f2(R.sch[1].d)} Gy`, n: R.sch[1].n, d: R.sch[1].d, note: `Module 3, tương đương ${R.sch[0].n} × ${f2(R.sch[0].d)} Gy` }],
  4: R => [{ name: `Phần còn lại sau bù, ${R.k[4][1]} × ${f2(R.k[3][1])} Gy`, n: R.k[4][1], d: R.k[3][1], note: `Module 4, đã nhận ${val("ne")} × ${f2(val("de"))} Gy` }]
};
function refCalc(r) { const b1 = bed(r.n, r.d, r.abT), b2 = bed(r.n, r.d, r.abO); return { D: r.n * r.d, b1, e1: eqd2(b1, r.abT), b2, e2: eqd2(b2, r.abO) }; }
function renderRef() {
  $("reft").innerHTML = "<tr><th>Phác đồ</th><th>n × d</th><th>Tổng liều</th><th>BED bướu (EQD2)</th><th>BED mô lành (EQD2)</th><th>Ghi chú</th><th></th></tr>" +
    REF.map((r, i) => { const c = refCalc(r); return `<tr><td>${r.name}${r.added ? ' <span class="badge">Đã thêm</span>' : ""}</td><td>${r.n} × ${f2(r.d)} Gy</td><td>${f2(c.D)} Gy</td><td>${f1(c.b1)} Gy (${f1(c.e1)})</td><td>${f1(c.b2)} Gy (${f1(c.e2)})</td><td>${r.note}</td><td><button class="x" type="button" data-i="${i}" aria-label="Xóa dòng">×</button></td></tr>`; }).join("");
}
async function saveCSV() {
  const q = s => '"' + String(s).replace(/"/g, '""') + '"';
  const rows = [["Phác đồ", "n", "d (Gy)", "Tổng liều (Gy)", "α/β bướu (Gy)", "α/β mô lành (Gy)", "BED bướu (Gy)", "EQD2 bướu (Gy)", "BED mô lành (Gy)", "EQD2 mô lành (Gy)", "Ghi chú"]];
  REF.forEach(r => { const c = refCalc(r); rows.push([r.name, r.n, r.d, c.D, r.abT, r.abO, c.b1, c.e1, c.b2, c.e2, r.note].map(x => typeof x === "number" ? +x.toFixed(2) : x)); });
  const csv = "\ufeff" + rows.map(r => r.map(q).join(",")).join("\r\n");
  try {
    if (window.claude && window.claude.use) { const dl = await window.claude.use("downloads"); if (dl) { await dl.save({ filename: "bang-phac-do.csv", data: csv }); return; } }
  } catch (e) { return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = "bang-phac-do.csv"; a.click();
}
$("out").addEventListener("click", e => {
  if (e.target.id !== "addref" || !lastR || !ADD[mod]) return;
  const aT = val("abT"), aO = val("abO");
  ADD[mod](lastR).forEach(r => REF.push({ ...r, abT: aT, abO: aO, added: true }));
  e.target.textContent = "Đã thêm vào bảng đối chiếu"; e.target.disabled = true;
});
$("reft").addEventListener("click", e => { const b = e.target.closest("button.x"); if (b) { REF.splice(+b.dataset.i, 1); renderRef(); } });
$("csv").onclick = saveCSV; $("print2").onclick = () => window.print();
$("resetref").onclick = () => { REF = REF0.map(r => ({ ...r })); renderRef(); };

// Điền sẵn giá trị mặc định của tất cả module (tham số chung giữ nguyên khi chuyển tab)
Object.values(SAMPLES).reverse().forEach(S => Object.entries(S).forEach(([k, v]) => { const e = $(k); if (e.type === "checkbox") e.checked = v; else e.value = v; }));
Object.entries(SAMPLES[1]).forEach(([k, v]) => { const e = $(k); if (e.type === "checkbox") e.checked = v; else e.value = v; });
setMod(1);
