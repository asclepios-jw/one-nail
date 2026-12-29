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
  function row(F, wall, gap, mid) { const L = [...F].sort((a, b) => a.x + a.w / 2 - b.x - b.w / 2), W = L.reduce((s, f) => s + f.w, 0) + gap * (L.length - 1); let x = (wall.w - W) / 2; return L.map(f => { const o = { ...f, x, y: mid - f.h / 2 }; x += f.w + gap; return o; }); }
  function trouble(F, wall) { const o = []; F.forEach((f, i) => { if (f.x < -.05 || f.y < -.05 || f.x + f.w > wall.w + .05 || f.y + f.h > wall.h + .05) o.push([i]); F.slice(i + 1).forEach((q, k) => { if (f.x < q.x + q.w - .05 && q.x < f.x + f.w - .05 && f.y < q.y + q.h - .05 && q.y < f.y + f.h - .05) o.push([i, i + 1 + k]); }); }); return o; }

  // 종이 본: 액자 윗부분(위 끝에서 못 아래 3cm까지)을 A4 가로로 나눈다. 이웃한 종이는 1cm 겹친다
  const PW = 29.7, PH = 21, M = 1, UW = PW - 2 * M, UH = PH - 2 * M - 1, LAP = 1;
  function sheets(f) { const top = 1, H = f.drop + 3 + top, W = f.w + 2, cols = Math.max(1, Math.ceil((W - LAP) / (UW - LAP))), rows = Math.max(1, Math.ceil((H - LAP) / (UH - LAP))), out = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ c, r, cols, rows, x: -1 + c * (UW - LAP), y: top - r * (UH - LAP) }); return out; } // x, y: 종이 왼쪽 위의 액자 좌표(왼쪽 위 모서리가 0,0, 위가 +)
  function pdf(F) {
    const k = 72 / 2.54, n = v => (v * k).toFixed(2), pages = [];
    F.forEach((f, i) => { const S = sheets(f), hs = f.hooks === 2 ? [f.w / 2 - f.span / 2, f.w / 2 + f.span / 2] : [f.w / 2]; S.forEach((s, j) => {
      const X = v => n(M + v - s.x), Y = v => n(PH - M - (s.y - v)), L = (a, b, c, d) => `${X(a)} ${Y(b)} m ${X(c)} ${Y(d)} l S\n`, T = (x, y, z, t) => `BT /F1 ${z} Tf ${n(x)} ${n(y)} Td (${t}) Tj ET\n`; let o = '';
      o += `0.6 G 0.5 w [4 3] 0 d ${n(M)} ${n(PH - M - UH)} ${n(UW)} ${n(UH)} re S [] 0 d\nq ${n(M)} ${n(PH - M - UH)} ${n(UW)} ${n(UH)} re W n\n`;
      o += `0 G 1.5 w ${X(0)} ${Y(-f.h)} ${n(f.w)} ${n(f.h)} re S\n0.6 G 0.5 w [6 3 1 3] 0 d ${L(f.w / 2, 5, f.w / 2, -f.h)}[] 0 d\n`;
      for (const h of hs) { o += `0.8 0.1 0.1 RG 1 w ${L(h - 1.5, -f.drop, h + 1.5, -f.drop)}${L(h, -f.drop - 1.5, h, -f.drop + 1.5)}`; const q = .4, z = q * .5523, c = [h, -f.drop], P = (a, b) => `${X(c[0] + a)} ${Y(c[1] + b)}`; o += `${P(q, 0)} m ${P(q, z)} ${P(z, q)} ${P(0, q)} c ${P(-z, q)} ${P(-q, z)} ${P(-q, 0)} c ${P(-q, -z)} ${P(-z, -q)} ${P(0, -q)} c ${P(z, -q)} ${P(q, -z)} ${P(q, 0)} c S\n`; }
      o += 'Q\n0 g ' + T(M, .75, 12, `No.${i + 1}   ${j + 1}/${S.length}   ${f.w} x ${f.h} cm`) + `0 G 1 w ${n(17.7)} ${n(.75)} m ${n(27.7)} ${n(.75)} l S\n` + Array.from({ length: 11 }, (_, q) => `${n(17.7 + q)} ${n(.75)} m ${n(17.7 + q)} ${n(q % 5 ? .95 : 1.1)} l S\n`).join('') + T(27.9, .65, 10, '10 cm'); pages.push(o); }); });
    const obj = ['<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>', `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] >>`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']; pages.forEach((p, i) => obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(PW)} ${n(PH)}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`, `<< /Length ${p.length} >>\nstream\n${p}endstream`));
    let s = '%PDF-1.4\n'; const at = obj.map((o, i) => { const q = s.length; s += `${i + 1} 0 obj\n${o}\nendobj\n`; return q; }), x = s.length; return s + `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${at.map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  }
  const api = { nails, snap, row, trouble, sheets, pdf, r1 }; if (typeof module !== 'undefined') module.exports = api; else g.HANG = api;
})(this);
