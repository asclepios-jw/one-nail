// 액자와 못 자리 계산, 실물 크기 PDF. 길이는 cm. x는 벽 왼쪽에서, y는 바닥에서 위로. 액자의 x, y는 왼쪽 아래 모서리
(function (g) {
  const r1 = v => Math.round(v * 10) / 10;
  // f: {x, y, w, h, hooks: 1|2, drop: 액자 위 끝에서 고리(끈은 당긴 꼭대기)까지, span: 고리 두 개의 간격}
  const nails = f => { const y = f.y + f.h - f.drop, c = f.x + f.w / 2; return f.hooks === 2 ? [[c - f.span / 2, y], [c + f.span / 2, y]] : [[c, y]]; };
  // 끌어다 놓을 때 맞출 자리: 벽 가운데, 다른 액자의 끝과 가운데, 정한 간격만큼 띈 자리
  function snap(f, others, wall, gap, mid, near) {
    const X = [[wall.w / 2 - f.w / 2, wall.w / 2]], Y = [[mid - f.h / 2, mid]];
    for (const o of others) { X.push([o.x, o.x], [o.x + o.w - f.w, o.x + o.w], [o.x + o.w / 2 - f.w / 2, o.x + o.w / 2], [o.x + o.w + gap, o.x + o.w + gap], [o.x - gap - f.w, o.x - gap]); Y.push([o.y, o.y], [o.y + o.h - f.h, o.y + o.h], [o.y + o.h / 2 - f.h / 2, o.y + o.h / 2], [o.y + o.h + gap, o.y + o.h + gap], [o.y - gap - f.h, o.y - gap]); }
    const pick = (L, v) => L.reduce((b, c) => Math.abs(c[0] - v) < Math.abs(b[0] - v) - 1e-9 ? c : b), a = pick(X, f.x), b = pick(Y, f.y), sx = Math.abs(a[0] - f.x) <= near, sy = Math.abs(b[0] - f.y) <= near; return { x: sx ? a[0] : f.x, y: sy ? b[0] : f.y, gx: sx ? a[1] : null, gy: sy ? b[1] : null };
  }
  // 왼쪽부터 한 줄로: 간격 gap, 전체를 벽 가운데에, 액자 가운데를 높이 mid에
  function row(F, wall, gap, mid, cx = wall.w / 2) { const L = [...F].sort((a, b) => a.x + a.w / 2 - b.x - b.w / 2), W = L.reduce((s, f) => s + f.w, 0) + gap * (L.length - 1); let x = cx - W / 2; return L.map(f => { const o = { ...f, x, y: mid - f.h / 2 }; x += f.w + gap; return o; }); }
  // 두 줄: 너비의 합이 비슷하게 둘로 나누고, 윗줄은 아래 끝을, 아랫줄은 위 끝을 가운데 높이에 맞춘다
  function two(F, cx, gap, mid) { const L = [...F].sort((a, b) => b.w - a.w), R = [[], []], sum = r => r.reduce((s, f) => s + f.w + gap, 0); for (const f of L) R[sum(R[0]) <= sum(R[1]) ? 0 : 1].push(f); return R.flatMap((r, k) => { r.sort((a, b) => a.x - b.x); let x = cx - (sum(r) - gap) / 2; return r.map(f => { const o = { ...f, x, y: k ? mid - gap / 2 - f.h : mid + gap / 2 }; x += f.w + gap; return o; }); }); }
  // 격자: 칸마다 가운데에. 칸의 크기는 그 줄과 그 칸에서 가장 큰 액자
  function grid(F, cx, gap, mid) { const n = F.length, c = Math.ceil(Math.sqrt(n * 1.4)), L = [...F].sort((a, b) => b.h - a.h || b.w - a.w), rows = []; for (let i = 0; i < n; i += c) rows.push(L.slice(i, i + c).sort((a, b) => a.x - b.x)); const cw = Array.from({ length: c }, (_, j) => Math.max(0, ...rows.map(r => r[j]?.w ?? 0))).filter(Boolean), rh = rows.map(r => Math.max(...r.map(f => f.h))), W = cw.reduce((a, b) => a + b, 0) + gap * (cw.length - 1), T = rh.reduce((a, b) => a + b, 0) + gap * (rh.length - 1); let y = mid + T / 2; return rows.flatMap((r, i) => { let x = cx - (r.length < cw.length ? cw.slice(0, r.length).reduce((a, b) => a + b, 0) + gap * (r.length - 1) : W) / 2; const o = r.map((f, j) => { const q = { ...f, x: x + (cw[j] - f.w) / 2, y: y - rh[i] / 2 - f.h / 2 }; x += cw[j] + gap; return q; }); y -= rh[i] + gap; return o; }); }
  // 모아 걸기: 큰 것부터, 이미 놓은 액자와 간격 gap으로 맞닿으면서 끝이나 가운데가 맞는 자리 가운데 전체가 가장 단정해지는 곳에 놓는다. 순서를 바꿔 가며 여러 번 해 본다
  function cluster(F, cx, gap, mid, tries = 160) {
    let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, clash = (a, b) => a.x < b.x + b.w + gap - 1e-6 && b.x < a.x + a.w + gap - 1e-6 && a.y < b.y + b.h + gap - 1e-6 && b.y < a.y + a.h + gap - 1e-6, box = P => { const x0 = Math.min(...P.map(f => f.x)), x1 = Math.max(...P.map(f => f.x + f.w)), y0 = Math.min(...P.map(f => f.y)), y1 = Math.max(...P.map(f => f.y + f.h)); return [x0, x1, y0, y1]; }, score = P => { const [a, b, c, d] = box(P), w = b - a, h = d - c; return w * h * (1 + .5 * Math.max(0, h / w - .75) + .25 * Math.max(0, w / h - 2.2)); };
    let best = null; for (let t = 0; t < tries; t++) { const L = F.map((f, i) => [f, f.w * f.h * (t ? .55 + rnd() * .9 : 1), i]).sort((a, b) => b[1] - a[1]).map(q => ({ ...q[0], i: q[2] })), P = [{ ...L[0], x: 0, y: 0 }]; for (const f of L.slice(1)) { let pick = null; for (const o of P) for (const [x, y] of [...[o.y, o.y + o.h - f.h, o.y + (o.h - f.h) / 2].flatMap(y => [[o.x + o.w + gap, y], [o.x - gap - f.w, y]]), ...[o.x, o.x + o.w - f.w, o.x + (o.w - f.w) / 2].flatMap(x => [[x, o.y + o.h + gap], [x, o.y - gap - f.h]])]) { const q = { ...f, x, y }; if (P.some(z => clash(q, z))) continue; const s = score([...P, q]) * (1 + rnd() * .02); if (!pick || s < pick[0]) pick = [s, q]; } P.push(pick[1]); } const s = score(P); if (!best || s < best[0]) best = [s, P]; }
    const P = best[1], [a, b, c, d] = box(P); return P.sort((p, q) => p.i - q.i).map(({ i, ...f }) => ({ ...f, x: f.x - (a + b) / 2 + cx, y: f.y - (c + d) / 2 + mid }));
  }
  function trouble(F, wall) { const o = []; F.forEach((f, i) => { if (f.x < -.05 || f.y < -.05 || f.x + f.w > wall.w + .05 || f.y + f.h > wall.h + .05) o.push([i]); F.slice(i + 1).forEach((q, k) => { if (f.x < q.x + q.w - .05 && q.x < f.x + f.w - .05 && f.y < q.y + q.h - .05 && q.y < f.y + f.h - .05) o.push([i, i + 1 + k]); }); }); return o; }

  // 종이 본: 액자 윗부분(위 끝에서 못 아래 3cm까지)을 A4 가로로 나눈다. 이웃한 종이는 1cm 겹친다
  const PW = 29.7, PH = 21, M = 1, UW = PW - 2 * M, UH = PH - 2 * M - 1, LAP = 1;
  function sheets(f) { const top = 1, H = f.drop + 3 + top, W = f.w + 2, cols = Math.max(1, Math.ceil((W - LAP) / (UW - LAP))), rows = Math.max(1, Math.ceil((H - LAP) / (UH - LAP))), out = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ c, r, cols, rows, x: -1 + c * (UW - LAP), y: top - r * (UH - LAP) }); return out; } // x, y: 종이 왼쪽 위의 액자 좌표(왼쪽 위 모서리가 0,0, 위가 +)
  const nailsIn = f => (f.hooks === 2 ? [f.w / 2 - f.span / 2, f.w / 2 + f.span / 2] : [f.w / 2]).map(x => [x, -f.drop]);
  // 못이 하나라도 안쪽 1cm 넘게 들어 있는 종이. 못이 겹친 자리에 있으면 앞 종이 하나만
  function needed(f) { const S = sheets(f), keep = new Set(); for (const [x, y] of nailsIn(f)) { const at = s => Math.min(x - s.x, s.x + UW - x, s.y - y, y - s.y + UH); keep.add(S.reduce((b, s) => at(s) > at(b) + 1e-9 ? s : b)); } return S.filter(s => keep.has(s)); }
  // 액자마다 찍을 종이: all이면 전부, 아니면 못이 있는 것만
  const pagesOf = (f, all) => all ? sheets(f) : needed(f);
  function pdf(F, { all = false, wall = null } = {}) {
    const k = 72 / 2.54, n = v => (v * k).toFixed(2), pages = [];
        if (wall) { // 첫 장: 벽 전체의 못 자리 지도
      const q = Math.min(26.5 / wall.w, 15.6 / wall.h), ox = (PW - wall.w * q) / 2, oy = 1.4, X = v => n(ox + v * q), Y = v => n(oy + v * q); let o = `0 G 1 w ${X(0)} ${Y(0)} ${n(wall.w * q)} ${n(wall.h * q)} re S\nBT /F1 13 Tf ${n(ox)} ${n(PH - 1.8)} Td (Nail map   wall ${wall.w} x ${wall.h} cm   x: from left wall, y: from floor) Tj ET\n`;
      F.forEach((f, i) => { o += `0.55 G 0.8 w ${X(f.x)} ${Y(f.y)} ${n(f.w * q)} ${n(f.h * q)} re S\n0 g BT /F1 11 Tf ${n(ox + f.x * q + .12)} ${n(oy + f.y * q + .15)} Td (${i + 1}) Tj ET\n`; nails(f).forEach(([x, y], k) => { o += `0.8 0.1 0.1 RG 1 w ${n(ox + x * q - .15)} ${Y(y)} m ${n(ox + x * q + .15)} ${Y(y)} l S ${X(x)} ${n(oy + y * q - .15)} m ${X(x)} ${n(oy + y * q + .15)} l S\n0 g BT /F1 9 Tf ${n(ox + x * q + .2)} ${n(oy + y * q + (k ? -.42 : .1))} Td (${r1(x)}, ${r1(y)}) Tj ET\n`; }); }); pages.push(o); }
    F.forEach((f, i) => { const S = pagesOf(f, all), hs = f.hooks === 2 ? [f.w / 2 - f.span / 2, f.w / 2 + f.span / 2] : [f.w / 2]; S.forEach((s, j) => {
      const X = v => n(M + v - s.x), Y = v => n(PH - M - (s.y - v)), L = (a, b, c, d) => `${X(a)} ${Y(b)} m ${X(c)} ${Y(d)} l S\n`, T = (x, y, z, t) => `BT /F1 ${z} Tf ${n(x)} ${n(y)} Td (${t}) Tj ET\n`; let o = '';
      o += `0.6 G 0.5 w [4 3] 0 d ${n(M)} ${n(PH - M - UH)} ${n(UW)} ${n(UH)} re S [] 0 d\nq ${n(M)} ${n(PH - M - UH)} ${n(UW)} ${n(UH)} re W n\n`;
      o += `0 G 1.5 w ${X(0)} ${Y(-f.h)} ${n(f.w)} ${n(f.h)} re S\n0.6 G 0.5 w [6 3 1 3] 0 d ${L(f.w / 2, 5, f.w / 2, -f.h)}[] 0 d\n`;
      for (const h of hs) { o += `0.8 0.1 0.1 RG 1 w ${L(h - 1.5, -f.drop, h + 1.5, -f.drop)}${L(h, -f.drop - 1.5, h, -f.drop + 1.5)}`; const q = .4, z = q * .5523, c = [h, -f.drop], P = (a, b) => `${X(c[0] + a)} ${Y(c[1] + b)}`; o += `${P(q, 0)} m ${P(q, z)} ${P(z, q)} ${P(0, q)} c ${P(-z, q)} ${P(-q, z)} ${P(-q, 0)} c ${P(-q, -z)} ${P(-z, -q)} ${P(0, -q)} c ${P(z, -q)} ${P(q, -z)} ${P(q, 0)} c S\n`; }
      o += 'Q\n0 g ' + T(M, .75, 12, `No.${i + 1}   ${j + 1}/${S.length}   ${f.w} x ${f.h} cm`) + `0 G 1 w ${n(17.7)} ${n(.75)} m ${n(27.7)} ${n(.75)} l S\n` + Array.from({ length: 11 }, (_, q) => `${n(17.7 + q)} ${n(.75)} m ${n(17.7 + q)} ${n(q % 5 ? .95 : 1.1)} l S\n`).join('') + T(27.9, .65, 10, '10 cm'); pages.push(o); }); });
    const obj = ['<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>', `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] >>`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']; pages.forEach((p, i) => obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(PW)} ${n(PH)}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`, `<< /Length ${p.length} >>\nstream\n${p}endstream`));
    let s = '%PDF-1.4\n'; const at = obj.map((o, i) => { const q = s.length; s += `${i + 1} 0 obj\n${o}\nendobj\n`; return q; }), x = s.length; return s + `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${at.map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  }
  // 벽에 있는 것(창문, 문, 스위치, 소파)과 겹치는 액자: [액자 번호, 물건 번호]
  const over = (F, T) => F.flatMap((f, i) => T.flatMap((t, k) => f.x < t.x + t.w - .05 && t.x < f.x + f.w - .05 && f.y < t.y + t.h - .05 && t.y < f.y + f.h - .05 ? [[i, k]] : []));
  // 끈: 두 고리 사이 s, 고리에서 고리까지 끈의 길이 L, 액자 위 끝에서 고리까지 t. 가운데를 못에 걸면 끈은 이등변삼각형이 되고 꼭대기는 고리보다 sqrt(L²-s²)/2 위에 온다
  const rope = (s, L, t) => L < s ? null : t - Math.sqrt(L * L - s * s) / 2;
  const api = { needed, pagesOf, over, rope, nails, snap, row, two, grid, cluster, trouble, sheets, pdf, r1 }; if (typeof module !== 'undefined') module.exports = api; else g.HANG = api;
})(this);
