/* YRS Top Topics – renders one issue from data/issue-NN.json */
(function () {
  'use strict';
  const ROOT = document.documentElement.dataset.root || '';   // no.N/ 폴더 페이지는 '../'

  const CONTACT = { team: '학술정보서비스팀', tel: '02-2123-6350', email: 'research1@yonsei.ac.kr' };
  const COUNTRY_KO = {
    'China': '중국', 'India': '인도', 'United States': '미국', 'United Kingdom': '영국', 'Germany': '독일',
    'Australia': '오스트레일리아', 'Italy': '이탈리아', 'Saudi Arabia': '사우디아라비아', 'Canada': '캐나다',
    'Indonesia': '인도네시아', 'Malaysia': '말레이시아', 'South Korea': '한국', 'France': '프랑스', 'Spain': '스페인',
    'Pakistan': '파키스탄', 'Turkey': '튀르키예', 'United Arab Emirates': '아랍에미리트', 'Japan': '일본',
    'Hong Kong': '홍콩', 'Portugal': '포르투갈', 'Iran': '이란', 'Taiwan': '대만', 'Singapore': '싱가포르',
    'Russian Federation': '러시아', 'Switzerland': '스위스', 'Netherlands': '네덜란드', 'Brazil': '브라질',
    'Greece': '그리스', 'Egypt': '이집트', 'Poland': '폴란드', 'Sweden': '스웨덴', 'Viet Nam': '베트남',
    'Vietnam': '베트남', 'Bangladesh': '방글라데시', 'Nigeria': '나이지리아', 'South Africa': '남아프리카공화국',
    'Thailand': '태국', 'Austria': '오스트리아', 'Belgium': '벨기에', 'Norway': '노르웨이', 'Denmark': '덴마크',
    'Finland': '핀란드', 'Ireland': '아일랜드', 'Israel': '이스라엘', 'Mexico': '멕시코', 'Qatar': '카타르',
    'Jordan': '요르단', 'Morocco': '모로코', 'Tunisia': '튀니지', 'Algeria': '알제리', 'Iraq': '이라크',
    'Philippines': '필리핀', 'New Zealand': '뉴질랜드', 'Czech Republic': '체코', 'Romania': '루마니아',
    'Ukraine': '우크라이나', 'Chile': '칠레', 'Colombia': '콜롬비아', 'Oman': '오만', 'Kazakhstan': '카자흐스탄',
    'Lebanon': '레바논', 'Kuwait': '쿠웨이트', 'Hungary': '헝가리', 'Cyprus': '키프로스', 'Luxembourg': '룩셈부르크',
    'Argentina': '아르헨티나', 'Peru': '페루', 'Sri Lanka': '스리랑카', 'Nepal': '네팔', 'Ethiopia': '에티오피아',
    'Kenya': '케냐', 'Ghana': '가나', 'Slovenia': '슬로베니아', 'Slovakia': '슬로바키아', 'Croatia': '크로아티아',
    'Serbia': '세르비아', 'Bulgaria': '불가리아', 'Lithuania': '리투아니아', 'Estonia': '에스토니아', 'Latvia': '라트비아'
  };
  const SOURCE_TYPE_KO = { 'Journal': '저널', 'Book Series': '총서', 'Conference Proceedings': '학술대회 자료집', 'Trade Journal': '전문지', 'Book': '도서' };

  /* ---------- helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n0 = v => v == null ? '–' : Number(v).toLocaleString('ko-KR');
  const n2 = v => v == null ? '–' : Number(v).toFixed(2);
  const n1 = v => v == null ? '–' : Number(v).toFixed(1);
  const ko = c => COUNTRY_KO[c] || c;
  const dot = s => (s || '').replace(/-/g, '.');
  // 받침 여부로 조사 선택 (TC.431 → "일" 받침 있음)
  function josa(word, a, b) {
    const ch = String(word).trim().slice(-1);
    const digits = { '0': 1, '1': 1, '2': 0, '3': 1, '4': 0, '5': 0, '6': 1, '7': 1, '8': 1, '9': 0 };
    let has;
    if (/[0-9]/.test(ch)) has = !!digits[ch];
    else if (/[가-힣]/.test(ch)) has = (ch.charCodeAt(0) - 0xAC00) % 28 > 0;
    else has = /[lmnr]$/i.test(ch);
    return word + (has ? a : b);
  }
  function trendText(vals) {
    const up = vals.every((v, i) => i === 0 || v >= vals[i - 1]);
    if (up) return '꾸준히 증가하고 있으며';
    const down = vals.every((v, i) => i === 0 || v <= vals[i - 1]);
    if (down) return '점차 감소하는 추세를 보이고 있으며';
    return '해마다 다소 차이를 보이며 변동하는 양상을 나타내고 있으며';
  }
  function pp(word, a, b) {   // particle only
    const ch = String(word).trim().slice(-1);
    if (a === '으로') {   // ㄹ 받침은 '로' (1·7·8, 또는 종성 ㄹ)
      if (/[178]/.test(ch) || (/[가-힣]/.test(ch) && (ch.charCodeAt(0) - 0xAC00) % 28 === 8)) return b;
    }
    return josa(word, a, b).slice(String(word).trim().length);
  }
  const vsWorld = f => f > 1 ? '전세계 평균인용도(1)보다 높게' : f < 1 ? '전세계 평균인용도(1)보다 낮게' : '전세계 평균인용도(1)와 같은 수준으로';
  const listKo = arr => arr.length <= 1 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + ' 및 ' + arr[arr.length - 1];

  /* ---------- tooltip ---------- */
  const tip = document.createElement('div');
  tip.className = 'tip'; tip.setAttribute('role', 'status');
  document.body.appendChild(tip);
  function showTip(e, html) {
    tip.innerHTML = html; tip.classList.add('show');
    const pad = 14, w = tip.offsetWidth, h = tip.offsetHeight;
    let x = e.clientX + pad, y = e.clientY + pad;
    if (x + w > innerWidth - 8) x = e.clientX - w - pad;
    if (y + h > innerHeight - 8) y = e.clientY - h - pad;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  const hideTip = () => tip.classList.remove('show');

  /* ---------- charts (inline SVG) ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs, parent) {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  }
  function niceMax(v) {
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
    return 10 * p;
  }
  function tableHtml(head, rows) {
    return `<details class="data"><summary>표로 보기</summary><div class="tablewrap"><table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${i ? 'r' : ''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  }

  // single-series columns (yearly output)
  function columnChart(host, { labels, values, fmt = n0, name, W = 400, H = 240 }) {
    const m = { t: 26, r: 8, b: 28, l: 52 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const max = niceMax(Math.max(...values) * 1.05);
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': name });
    for (let i = 0; i <= 4; i++) {
      const y = m.t + ih - ih * i / 4;
      svgEl('line', { x1: m.l, x2: W - m.r, y1: y, y2: y, class: i ? 'grid' : 'base' }, svg);
      const t = svgEl('text', { x: m.l - 8, y: y + 4, 'text-anchor': 'end' }, svg); t.textContent = fmt(max * i / 4);
    }
    const bw = iw / values.length, w = Math.min(44, bw * 0.5);
    values.forEach((v, i) => {
      const cx = m.l + bw * i + bw / 2, h = ih * v / max, y = m.t + ih - h;
      const r = Math.min(4, w / 2, h);
      svgEl('path', { class: 'mark', fill: 'var(--series-1)', d: `M${cx - w / 2},${m.t + ih} V${y + r} q0,-${r} ${r},-${r} H${cx + w / 2 - r} q${r},0 ${r},${r} V${m.t + ih} Z` }, svg);
      const lab = svgEl('text', { x: cx, y: y - 7, 'text-anchor': 'middle', class: 'val' }, svg); lab.textContent = fmt(v);
      const xl = svgEl('text', { x: cx, y: H - 8, 'text-anchor': 'middle' }, svg); xl.textContent = labels[i];
      const hit = svgEl('rect', { class: 'hit', x: m.l + bw * i, y: m.t, width: bw, height: ih }, svg);
      hit.addEventListener('mousemove', e => showTip(e, `<b>${labels[i]}</b><div class="row"><span>${esc(name)}</span><span>${fmt(v)}</span></div>`));
      hit.addEventListener('mouseleave', hideTip);
    });
    host.appendChild(svg);
    host.insertAdjacentHTML('beforeend', tableHtml(['연도', name], labels.map((l, i) => [l, fmt(values[i])])));
  }

  // multi-series lines with crosshair (FWCI, journal quartiles)
  function lineChart(host, { labels, series, fmt = n2, ref = null, refLabel = '', yMin = 0, name, W = 400, H = 240, labelSeries = null }) {
    const m = { t: 20, r: 54, b: 28, l: 52 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const all = series.flatMap(s => s.values).concat(ref != null ? [ref] : []);
    const max = niceMax(Math.max(...all) * 1.08);
    const X = i => m.l + iw * (i + 0.5) / labels.length;   // 연도마다 같은 폭의 칸 가운데 → 양 끝 값이 축 끝에 붙지 않음(막대 차트와 같은 위치)
    const Y = v => m.t + ih - ih * (v - yMin) / (max - yMin);
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': name });
    for (let i = 0; i <= 4; i++) {
      const v = yMin + (max - yMin) * i / 4, y = Y(v);
      svgEl('line', { x1: m.l, x2: W - m.r, y1: y, y2: y, class: i ? 'grid' : 'base' }, svg);
      const t = svgEl('text', { x: m.l - 8, y: y + 4, 'text-anchor': 'end' }, svg); t.textContent = fmt(v);
    }
    if (ref != null) {
      svgEl('line', { x1: m.l, x2: W - m.r, y1: Y(ref), y2: Y(ref), stroke: 'var(--text-2)', 'stroke-width': 1, 'stroke-dasharray': '4 4' }, svg);
      const t = svgEl('text', { x: W - m.r + 6, y: Y(ref) + 4 }, svg); t.textContent = refLabel;
    }
    labels.forEach((l, i) => { const t = svgEl('text', { x: X(i), y: H - 8, 'text-anchor': 'middle' }, svg); t.textContent = l; });
    series.forEach(s => {
      svgEl('polyline', { fill: 'none', stroke: s.color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', points: s.values.map((v, i) => `${X(i)},${Y(v)}`).join(' ') }, svg);
      s.values.forEach((v, i) => svgEl('circle', { cx: X(i), cy: Y(v), r: 4, fill: s.color, stroke: 'var(--surface)', 'stroke-width': 2 }, svg));
    });
    if (series.length > 1) {   // end labels, pushed apart so they never overlap
      const last = labels.length - 1, gap = 15;
      const ends = series.map(s => ({ name: s.name, y: Y(s.values[last]) })).sort((a, b) => a.y - b.y);
      for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < gap) ends[i].y = ends[i - 1].y + gap;
      const over = ends[ends.length - 1].y - (m.t + ih);
      if (over > 0) ends.forEach(e => e.y -= over);
      ends.forEach(e => { const t = svgEl('text', { x: X(last) + 10, y: e.y + 4, class: 'val' }, svg); t.textContent = e.name; });
    }
    // labels on the single-series line: every year
    if (labelSeries) {   // value labels above one named series (e.g. Q1)
      const s = series.find(x => x.name === labelSeries);
      if (s) s.values.forEach((v, i) => { const t = svgEl('text', { x: X(i), y: Y(v) - 10, 'text-anchor': 'middle', class: 'val' }, svg); t.textContent = fmt(v); });
    }
    if (series.length === 1) {
      series[0].values.forEach((v, i) => { const t = svgEl('text', { x: X(i), y: Y(v) - 10, 'text-anchor': 'middle', class: 'val' }, svg); t.textContent = fmt(v); });
    }
    const cross = svgEl('line', { y1: m.t, y2: m.t + ih, stroke: 'var(--axis)', 'stroke-width': 1, visibility: 'hidden' }, svg);
    const hit = svgEl('rect', { class: 'hit', x: m.l, y: m.t, width: iw, height: ih }, svg);
    hit.addEventListener('mousemove', e => {
      const box = svg.getBoundingClientRect();
      const px = (e.clientX - box.left) * W / box.width;
      const i = Math.max(0, Math.min(labels.length - 1, Math.floor((px - m.l) / iw * labels.length)));
      cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.setAttribute('visibility', 'visible');
      showTip(e, `<b>${labels[i]}</b>` + series.map(s => `<div class="row"><span><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${s.color};margin-right:6px"></i>${esc(s.name)}</span><span>${fmt(s.values[i])}</span></div>`).join(''));
    });
    hit.addEventListener('mouseleave', () => { cross.setAttribute('visibility', 'hidden'); hideTip(); });
    if (series.length > 1) host.insertAdjacentHTML('beforeend', `<div class="legend">${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>`);
    host.appendChild(svg);
    host.insertAdjacentHTML('beforeend', tableHtml(['연도', ...series.map(s => s.name)], labels.map((l, i) => [l, ...series.map(s => fmt(s.values[i]))])));
  }

  // horizontal bars (subject area share)
  function hbarChart(host, { items, name }) {
    const rowH = 26, W = 560, lw = 230, rw = 70, H = items.length * rowH + 8;
    const max = Math.max(...items.map(d => d.value));
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': name });
    const iw = W - lw - rw;
    items.forEach((d, i) => {
      const y = 4 + i * rowH, w = Math.max(2, iw * d.value / max);
      const t = svgEl('text', { x: lw - 10, y: y + rowH / 2 + 4, 'text-anchor': 'end' }, svg); t.textContent = d.label;
      svgEl('path', { class: 'mark', fill: d.color || 'var(--series-1)', d: `M${lw},${y + 6} H${lw + w - 4} q4,0 4,4 V${y + rowH - 10} q0,4 -4,4 H${lw} Z` }, svg);
      const v = svgEl('text', { x: lw + w + 8, y: y + rowH / 2 + 4, class: 'val' }, svg); v.textContent = d.text;
      const hit = svgEl('rect', { class: 'hit', x: 0, y, width: W, height: rowH }, svg);
      hit.addEventListener('mousemove', e => showTip(e, d.tip));
      hit.addEventListener('mouseleave', hideTip);
    });
    host.appendChild(svg);
  }

  // donut with outside labels + leader lines (same look as the LibGuide / poster subject chart)
  function donutChart(host, { subjects, total, name, N = 12 }) {
    const XL = ['#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47', '#264478', '#9e480e', '#636363', '#997300', '#255e91', '#43682b'];
    const top = subjects.slice(0, N), rest = subjects.slice(N);
    const sl = top.map((s, i) => ({ s, text: `${s.name} (${n1(s.share)}%)`, v: s.output, c: XL[i] }));
    const other = rest.reduce((a, s) => a + s.output, 0);
    if (other > 0) sl.push({ text: 'Other', v: other, c: '#698ed0', other: true, n: rest.length });
    const tot = sl.reduce((a, s) => a + s.v, 0);
    const W = 760, H = 420, cx = 404, cy = 204, R = 122, r = 89, FS = 17.5, LH = 21, TOP = 8, BOTTOM = H - 6;
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': name, class: 'donut' });
    const mctx = document.createElement('canvas').getContext('2d');
    mctx.font = `${FS}px ${getComputedStyle(document.body).fontFamily}`;
    // 실제 글자 폭으로 판단해 칸을 넘을 때만 두 줄로 (퍼센트만 따로 떨어지지 않게 앞 단어와 붙임)
    const wrap = (t, right) => {
      const AV = right ? W - cx - R - 38 : cx - R - 38;
      if (mctx.measureText(t).width <= AV) return [t];
      const words = t.split(' ');
      for (let k = words.length - 2; k > 0; k--) { const a = words.slice(0, k).join(' '), b = words.slice(k).join(' '); if (mctx.measureText(a).width <= AV && mctx.measureText(b).width <= AV) return [a, b]; }
      const i = t.lastIndexOf(' ', 25); return [t.slice(0, i), t.slice(i + 1)];
    };
    const RL = R + 30;
    // 시작 각도를 주면 라벨 위치를 계산하고, 라벨이 제 조각에서 밀려난 최대 거리를 돌려준다
    const layout = start => {
      let a = start;
      sl.forEach(s => { s.a0 = a; a += 2 * Math.PI * s.v / tot; s.a1 = a; s.mid = (s.a0 + s.a1) / 2; });
      sl.forEach(s => { s.right = Math.cos(s.mid) >= 0; s.y0 = s.y = cy + RL * Math.sin(s.mid); s.lines = wrap(s.text, s.right); });
      // 라벨끼리 겹치면 묶어서, 묶음 전체를 각 라벨의 원래 자리(조각 옆) 평균에 맞춰 위아래로 고르게 벌림 → 조각에서 멀어지지 않음
      for (const side of [true, false]) {
        const L = sl.filter(s => s.right === side).sort((p, q) => p.y0 - q.y0);
        const hh = s => LH * s.lines.length + 2;
        const place = b => {
          let off = 0, sum = 0; b.items.forEach(s => { sum += s.y0 - off - hh(s) / 2; off += hh(s); });
          b.h = off; b.top = Math.min(Math.max(sum / b.items.length, TOP), BOTTOM - b.h);
        };
        const B = L.map(s => ({ items: [s] })); B.forEach(place);
        for (let i = 1; i < B.length; i++) {
          if (B[i].top < B[i - 1].top + B[i - 1].h) { B[i - 1].items.push(...B[i].items); B.splice(i, 1); place(B[i - 1]); i = 0; }
        }
        B.forEach(b => { let off = b.top; b.items.forEach(s => { s.y = off + hh(s) / 2; off += hh(s); }); });
      }
      return Math.max(...sl.map(s => Math.abs(s.y - s.y0)));
    };
    // #4처럼 12시 방향에서 시작해 값이 큰 분야부터 시계 방향(오른쪽 → 아래)으로
    layout(-Math.PI / 2);
    const pt = (rad, ang) => [cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)];
    sl.forEach(s => {
      const big = s.a1 - s.a0 > Math.PI ? 1 : 0, [x0, y0] = pt(R, s.a0), [x1, y1] = pt(R, s.a1), [x2, y2] = pt(r, s.a1), [x3, y3] = pt(r, s.a0);
      const path = svgEl('path', { class: 'mark', d: `M${x0},${y0}A${R},${R} 0 ${big} 1 ${x1},${y1}L${x2},${y2}A${r},${r} 0 ${big} 0 ${x3},${y3}Z`, fill: s.c, stroke: 'var(--surface)', 'stroke-width': 2 }, svg);
      const tipHtml = s.other
        ? `<b>Other</b><div class="row"><span>그 외 ${s.n}개 분야 논문 수 합계</span><span>${n0(s.v)}</span></div>`
        : `<b>${esc(s.s.name)}</b><div class="row"><span>논문 수</span><span>${n0(s.s.output)}</span></div><div class="row"><span>비율</span><span>${n1(s.s.share)}%</span></div><div class="row"><span>FWCI</span><span>${n2(s.s.fwci)}</span></div>`;
      path.addEventListener('mousemove', e => showTip(e, tipHtml));
      path.addEventListener('mouseleave', hideTip);
    });
    // #4처럼: 라벨은 원을 따라 조각 가까이 두고, 모든 라벨을 조각과 선으로 잇는다
    sl.forEach(s => {
      const [ex, ey] = pt(R, s.mid), [kx, ky] = pt(R + 12, s.mid);
      const dy = s.y - cy, dx = Math.max(60, Math.sqrt(Math.max(0, RL * RL - dy * dy)));
      const lx = s.right ? cx + dx : cx - dx, tx = s.right ? lx + 4 : lx - 4;
      svgEl('polyline', { points: `${ex},${ey} ${kx},${ky} ${lx},${s.y}`, fill: 'none', stroke: 'var(--text-2)', 'stroke-opacity': .55, 'stroke-width': 1 }, svg);
      const t = svgEl('text', { x: tx, y: s.y - LH * (s.lines.length - 1) / 2 + 4, 'text-anchor': s.right ? 'start' : 'end', 'font-size': FS }, svg);
      s.lines.forEach((ln, i) => { const sp = svgEl('tspan', { x: tx, dy: i ? LH : 0 }, t); sp.textContent = ln; });
    });
    host.appendChild(svg);
  }

  /* ---------- table builder ---------- */
  function table(cols, rows, opts = {}) {
    const th = cols.map(c => `<th class="${c.cls || ''}">${esc(c.h)}</th>`).join('');
    const tr = rows.map(r => `<tr class="${opts.rowClass ? opts.rowClass(r) : ''}">${cols.map(c => `<td class="${c.cls || ''}">${c.html ? c.html(r) : esc(c.v(r))}</td>`).join('')}</tr>`).join('');
    return `<div class="tablewrap"><table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;
  }
  const topicCols = [
    { h: '순위', cls: 'c', v: r => r._i },
    { h: '토픽명', html: r => `${esc(r.name)} <span class="muted">(${esc(r.id)})</span>` },
    { h: '논문 수', cls: 'c num', v: r => n0(r.output) },
    { h: 'FWCI', cls: 'c num', v: r => n2(r.fwci) },
    { h: 'PP', cls: 'c num', v: r => r.pp == null ? '–' : Number(r.pp).toFixed(3) }
  ];
  const idx = arr => (arr || []).map((r, i) => Object.assign({ _i: i + 1 }, r));

  /* ---------- sections ---------- */
  function box(id, title, html) { return `<section class="box" id="${id}"><h2>${esc(title)}</h2>${html}</section>`; }
  function tiles(list) { return `<div class="tiles">${list.map(t => `<div class="tile"><div class="k">${esc(t.k)}</div><div class="v num">${t.v}</div>${t.s ? `<div class="s">${esc(t.s)}</div>` : ''}</div>`).join('')}</div>`; }

  function pageIntro(d) {
    const name = `TC.${d.tc.replace('TC.', '')} ${d.title}`;
    return [
      ['intro', '최신 연구토픽서비스 소개', `
        <p class="lead"><b>최신 연구토픽서비스란?</b></p>
        <p>본 서비스는 Scopus 데이터를 기반으로 구축된 SciVal의 Topic 및 Topic Cluster 분석 결과를 활용하여, 최근 5년간 전 세계에서 활발하게 연구가 이루어진 유망 연구토픽을 체계적으로 분석하고 이를 교내 구성원에게 공유하는 연구전략 지원 서비스입니다.</p>
        <p>단순한 연구 키워드 나열이 아닌, 토픽 클러스터 단위의 분석을 통해 학문 분야별 논문 발행 현황, 주요 출판 저널, 연관 토픽 등 세부 정보를 종합적으로 파악할 수 있도록 지원합니다.</p>
        <p>이에 따라 <strong class="hl">Top 1% of World Wide Topic Clusters by Prominence</strong>에 포함된 최상위 Topic Cluster를 선정·소개하며, 이를 통해 잠재력 있는 연구 영역을 발굴하고 연구주제 선정, 공동연구 파트너 탐색, 연구지원 정책 수립 등에 활용 가능한 실질적인 인사이트를 제공하고자 합니다.</p>`],
      ['method', '분석 대상과 방법', `
        <p class="lead"><b>[Yonsei Research Snapshot #${d.issue}]</b></p>
        <ol>
          <li><b>분석대상:</b> ${esc(name)} 토픽 클러스터 분석${d.description ? `<br><span class="muted">${esc(d.description)}</span>` : ''}</li>
          <li><b>분석방법</b>
            <ul class="plain">
              <li>최근 5년간(${d.period.from}-${d.period.to}) Scopus에 등재된 논문을 대상으로 SciVal DB를 활용하여 분석 진행 (SciVal 자료 추출일: ${d.extracted ? dot(d.extracted) + '.' : '추후 게시'})</li>
              <li>'Top 1% of world wide Topic Clusters by Prominence'에 해당하는 최상위 유망 토픽클러스터를 선정하여 심층분석 수행</li>
            </ul></li>
        </ol>
        <figure class="poster">
          <a href="${ROOT}posters/YRS_TopTopics_${String(d.issue).padStart(2, '0')}.png?v=20261204q" target="_blank" rel="noopener"><img src="${ROOT}posters/YRS_TopTopics_${String(d.issue).padStart(2, '0')}.png?v=20261204q" width="800" height="1455" loading="lazy" alt="최신 연구토픽서비스(${d.issue}) ${esc(name)} 요약 포스터" onerror="this.closest('figure').remove()"></a>
        </figure>`],
      ['cluster', 'SciVal Topic Cluster', `
        <p class="lead"><b>토픽 및 토픽 클러스터는 어떻게 생성되나요?</b></p>
        <p>전체 인용 네트워크(1996년 이후 Scopus에 색인된 5,500만 개 이상의 출판물과 적어도 두 번 이상 인용된 색인화되지 않은 추가 문서 2,000만 개 이상 문서 사이의 10억 개 이상의 인용 링크)를 가져와 해당 네트워크를 대략 96,000개의 토픽으로 나눕니다.</p>
        <p>토픽 클러스터는 토픽을 생성하는 알고리즘과 동일한 직접 인용 알고리즘을 사용하여 형성됩니다. 토픽 간 인용 링크의 강도가 임계값에 도달하면 토픽 클러스터가 형성됩니다. 토픽 클러스터는 유사한 연구 관심을 가진 토픽을 더 광범위한 상위 수준의 연구 영역으로 집계한 것입니다. 이러한 토픽 클러스터는 더 구체적이거나 틈새 기저 토픽을 파고들기 전에 국가, 기관(또는 그룹) 또는 연구자(또는 그룹)이 수행하는 연구에 대해 더 폭넓게 이해하는 데 사용할 수 있습니다.</p>
        <p>94,000개의 각 토픽은 1,500개의 토픽 클러스터 중 하나에 매치되었습니다. 토픽과 마찬가지로 연구자 또는 기관은 여러 토픽 클러스터에 기여할 수 있지만 토픽은 하나의 토픽 클러스터에만 속할 수 있고 출판은 하나의 토픽(및 따라서 하나의 토픽 클러스터)에만 속할 수 있습니다.</p>
        <p>더 자세한 사항은 <a href="https://www.elsevier.com/ko-kr/products/scival/overview/topics" target="_blank" rel="noopener">Elsevier SciVal Topics 안내</a>를 참고해주시기 바랍니다.</p>
        <figure class="wheel"><img src="${ROOT}assets/scival-topics-wheel.jpg" alt="SciVal Topics wheel: 주제 분야별 색으로 나눈 토픽 클러스터 원형 지도" loading="lazy"><figcaption>출처: <a href="https://www.elsevier.com/ko-kr/products/scival/overview/topics" target="_blank" rel="noopener">Elsevier SciVal Topics</a></figcaption></figure>`],
      ['metrics', '주요 지표 소개', `
        <h3>FWCI</h3>
        <p>동일한 출판연도, 주제 분야, 논문 유형에 따라 인용 수를 정규화한 인용 영향력 지수. 개별 논문의 영향력 평가 지수로 해당 논문이 속한 주제 분야, 논문 타입, 발표 연도에 따른 전 세계 평균 대비 피인용 비율을 산출한 값을 의미합니다. FWCI의 전 세계 평균은 1이며, FWCI가 1보다 크면 평균보다 높은 인용을, 1보다 작으면 평균 이하의 인용을 받은 것으로 해석됩니다. 예를 들어 FWCI가 1.20이면, 전 세계 평균보다 20% 더 많이 인용된 것을 의미합니다.</p>
        <h3>H-Index</h3>
        <p>H-index는 연구자의 연구 영향력을 측정하기 위한 지수로, 발표한 논문 건수와 인용 횟수를 모두 고려합니다. 예를 들어 H-index가 4인 경우, 연구자의 논문 4편만이 4번 이상 피인용 된 것으로 해석됩니다.</p>
        <h3>CiteScore</h3>
        <p>CiteScore는 엘스비어가 개발한 차세대 저널 영향력 지표로, 지난 4년 동안 저널에 게재된 논문이 받은 평균 인용 수를 계산합니다. 2023년 CiteScore를 예로 들면, 계산은 2020년부터 2023년까지의 총 인용 수를 2020년부터 2023년까지의 문서 총 수로 나눈 것을 의미합니다. CiteScore는 저널 분야 순위와 같은 정보를 제공하여 연구자들이 저널의 현재 데이터와 성과를 평가하고 미래 개발 동향을 이해하는 데 도움을 주며, 이를 통해 적절한 저널을 선택하고 핵심 저널을 식별하는 데 도움이 되는 지표입니다.</p>
        <h3>Prominence Percentile (PP)</h3>
        <p>각 Topic에 대한 영향력 지수를 나타내는 지표(Prominence Percentile, 이하 'PP')입니다. PP지수는 논문에서 활발히 인용되고 관련 연구가 진행되었음을 나타내는 인용(Citation) 수치와 현재 연구자들의 관심도를 나타내는 열람(View) 수치를 종합한 것으로, 향후 해당 분야의 연구에 대한 주목도/유망성을 판단하는 지표로 활용되고 있습니다. PP지수는 해당 Topic에 포함된 논문의 인용(Citation, 49.5%), Scopus 내 논문의 열람(View, 39.1%), CiteScore(11.4%)를 바탕으로 순위를 측정하고 이를 percentile로 나타내고 있습니다. SciVal에서는 PP가 100%에 가까울수록 지속적으로 발전가능하며 향후 연구투자가 활발히 일어날 수 있는 분야로 판단됩니다.</p>
        <h3>Publications in Top Journal Percentiles</h3>
        <p>상위 저널에 발표된 논문 수를 의미하며 저널, 지수 IPP(저널의 영향력 지수), SJR(저널의 명성에 따른 지수), SNIP(저널의 주제에 따른 영향력 지수)에 따라 분석됩니다.</p>
        <h3>Outputs in Top Percentiles</h3>
        <p>해당 기관 또는 연구자의 논문이 국제적으로 높은 인용 영향력을 받은 비중을 평가하는 지표로, 인용건수 혹은 FWCI 기준 전세계 상위 1-25%에 해당되는 아티클 편수의 비율 및 아티클 편수를 의미합니다.</p>`]
    ];
  }

  function pageWorld(d) {
    const w = d.world, P = `${d.period.from}-${d.period.to}`;
    const tcq = `토픽클러스터 "${esc(d.title)}"(${d.tc})`;
    const top = w.subjects[0], next = w.subjects.slice(1, 4);
    const c = w.countries, kr = w.koreaRow;
    const t0 = w.topics[0];
    const keys4 = w.keyphrases.slice(0, 4).map(k => k.name);
    const jq = w.journalQuartiles || {};
    const qColors = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)', 'var(--series-4)'];
    return [
      ['summary', 'Summary', `
        ${tiles([
          { k: '논문 수', v: n0(w.output) },
          { k: 'FWCI', v: n2(w.fwci), s: '전세계 평균 = 1' },
          { k: '인용 수', v: n0(w.citations) },
          { k: '국제협력 논문 수', v: n0(w.intlCollab), s: w.intlCollabPct != null ? `전체의 ${n1(w.intlCollabPct)}%` : '' },
          { k: 'Topic PP', v: w.pp != null ? Number(w.pp).toFixed(3) : '–', s: 'Prominence Percentile' }
        ])}
        <p>최근 5년간(${P}) 전세계에서 Topic Cluster "${esc(d.title)}"(${d.tc}) 관련하여 발행한 논문은 총 <strong class="hl">${n0(w.output)}건</strong>이며, FWCI는 <strong class="hl">${n2(w.fwci)}</strong>, 인용수는 <strong class="hl">${n0(w.citations)}건</strong>으로 나타났습니다.
        또한 ${d.tc}의 논문 중 상위 10% 인용된 논문은 ${n1(w.top10Pct)}%로 나타났으며, 상위 25% 저널에 게재된 논문의 비율은 ${n1(w.topJournal25Pct)}%로 나타났습니다.</p>
        <div class="charts2">
          <figure class="chart" id="w-out"><figcaption>연도별 논문 수</figcaption><div class="sub">전세계, ${P}</div></figure>
          <figure class="chart" id="w-fwci"><figcaption>연도별 FWCI</figcaption><div class="sub">점선 = 전세계 평균(1)</div></figure>
        </div>
        <p>최근 5년간(${P}) ${tcq}${pp(d.tc, '과', '와')} 관련한 전세계 연구논문 수는 ${trendText(w.outputByYear)}, 전세계 FWCI는 ${n2(w.fwci)}${pp(n2(w.fwci), '으로', '로')} ${vsWorld(w.fwci)} 나타나고 있습니다.</p>
        <p class="note">* Topic Prominence Percentile: 각 Topic에 대한 영향력 지수를 나타내는 지표이며, 100%에 가까울수록 지속적으로 발전 가능한 분야로 판단함.</p>`],
      ['subjects', '학문분야별 발행현황', `
        <p>Topic Cluster "${esc(d.title)}"(${d.tc}) 관련 논문의 주요 주제 분야는 <b>${esc(top.name)}</b> 분야가 전체 논문의 ${n1(top.share)}%를 차지하여 가장 높은 것으로 나타났으며, 논문 수는 ${n0(top.output)}편이고, 인용 수는 ${n0(top.citations)}건, FWCI는 ${n2(top.fwci)}${pp(n2(top.fwci), '으로', '로')} ${vsWorld(top.fwci)} 나타났습니다.
        그다음으로 높게 나타난 주제 분야는 ${next.map(s => `${esc(s.name)}(${n1(s.share)}%)`).join(', ')} 등의 순으로 확인되었으며, 자세한 사항은 아래 표를 참고해주시기 바랍니다.</p>
        <figure class="chart" id="w-subj"><figcaption>학문분야별 논문 비율 (상위 ${w.donutTop || 12}개 분야)</figcaption><div class="sub">괄호 안 = 전체 논문 수 대비 비율 (한 논문이 여러 분야에 속할 수 있어 합계는 100%를 넘음) · 조각에 마우스를 올리면 상세 수치</div></figure>
        <h3>주제분야별 논문 수, 인용 수, FWCI</h3>
        ${table([
          { h: '순위', cls: 'c', v: r => r._i }, { h: '주제분야', v: r => r.name },
          { h: '논문 수', cls: 'r', html: r => `<button type="button" class="plink" data-field="${esc(r.name)}" title="${esc(r.name)} 주요 논문 보기">${n0(r.output)}</button>` }, { h: '비율', cls: 'r', v: r => n1(r.share) + '%' },
          { h: '인용 수', cls: 'r', v: r => n0(r.citations) }, { h: 'FWCI', cls: 'r', v: r => n2(r.fwci) }
        ], idx(w.subjects))}
        <p class="note">논문 수를 누르면 해당 분야의 FWCI 상위 논문 목록이 열리며, 논문 제목을 누르면 Scopus 상세 페이지로 이동합니다.</p>
        <p class="note">학문 분류는 논문이 게재된 학술지가 속한 주제분야(ASJC)에 따른 것으로, 하나의 학술지는 다수의 주제분야에 동시에 소속될 수 있음.</p>`],
      ['quartile', '학술지 등급별 논문 수 (Q1–Q4)', `
        <p>CiteScore 백분위 기준으로 학술지를 4등급(Q1 상위 25% ~ Q4 하위 25%)으로 나누어 연도별 게재 논문 수를 비교하였습니다. ${jq.Q1 ? `${d.period.to}년 Q1 학술지 게재 논문은 ${n0(jq.Q1[jq.Q1.length - 1])}편으로, ${d.period.from}년(${n0(jq.Q1[0])}편) 대비 ${n1((jq.Q1[jq.Q1.length - 1] / jq.Q1[0] - 1) * 100)}% 증가하였습니다.` : ''}</p>
        <figure class="chart" id="w-jq"><figcaption>학술지 등급별 연도별 논문 수</figcaption><div class="sub">CiteScore Quartile 정보가 있는 논문만 집계</div></figure>`],
      ['sources', 'Scopus Sources', `
        <p>${tcq}에 해당하는 저널들 중, 논문 수 기준으로 가장 많은 논문이 출판된 상위 ${w.sources.length}개 저널입니다.
        ${d.tc}의 논문이 가장 많이 포함된 저널은 "<b>${esc(w.sources[0].name)}</b>"이며 논문 수가 ${n0(w.sources[0].output)}건으로 가장 많고, 그 다음으로는 "${esc(w.sources[1].name)}", "${esc(w.sources[2].name)}" 순으로 확인되었습니다.</p>
        ${table([
          { h: '순위', cls: 'c', v: r => r._i }, { h: '저널명', html: r => (r.id ? `<a href="https://www.scopus.com/sourceid/${encodeURIComponent(r.id)}" target="_blank" rel="noopener" title="Scopus에서 저널 정보 보기">${esc(r.name)}</a>` : esc(r.name)) + (r.oa ? ' <span class="oa" title="오픈액세스 저널 (Scopus 기준)">OA</span>' : '') }, { h: '유형', v: r => r.type },
          { h: '논문 수', cls: 'r', v: r => n0(r.output) }, { h: '인용 수', cls: 'r', v: r => n0(r.citations) }, { h: 'FWCI', cls: 'r', v: r => n2(r.fwci) }
        ], idx(w.sources))}
        ${w.sources.some(s => s.oa) ? `<p class="note">OA = 오픈액세스 저널(Scopus 기준). 투고 전에는 Scopus 저널 페이지에서 최신 정보를 확인하세요.</p>` : ''}`],
      ['countries', '국가별 연구성과', `
        <p>${tcq} 관련하여 가장 활발한 연구가 진행되고 있는 국가는 <b>${ko(c[0].name)}</b>${pp(ko(c[0].name), '으로', '로')} 확인되었으며, 논문 수는 총 ${n0(c[0].output)}건으로 가장 많았고, 그다음으로는 ${c.slice(1, 4).map(x => ko(x.name)).join(', ')} 순으로 높게 나타난 것을 확인하였습니다.
        ${kr ? `한국의 경우 <strong class="hl">${kr.rank}번째</strong>로 논문 수가 많은 국가로 확인되었으며, 논문 수는 총 ${n0(kr.output)}건, FWCI는 ${n2(kr.fwci)}로 나타났습니다.` : ''}</p>
        ${table([
          { h: '순위', cls: 'c', v: r => r.rank }, { h: '국가', v: r => ko(r.name) },
          { h: '논문 수', cls: 'r', v: r => n0(r.output) }, { h: 'FWCI', cls: 'r', v: r => n2(r.fwci) }, { h: '인용 수', cls: 'r', v: r => n0(r.citations) }
        ], c.slice(0, 10).concat(kr && kr.rank > 10 ? [kr] : []), { rowClass: r => r.name === 'South Korea' ? 'hl' : '' })}
        <p class="note">논문 수 기준 상위 10개국${kr && kr.rank > 10 ? '과 한국' : ''}. 국가는 저자 소속 기관 기준으로 집계됩니다.</p>`],
      ['topics', 'Topics in this Topic Cluster', `
        <p>${tcq}에는 총 <b>${n0(w.topicCount)}개</b>의 토픽이 포함되어 있으며, 그 중에서 논문 수 기준 상위 ${w.topics.length}개 토픽을 리스트업하였습니다.
        ${n0(w.topicCount)}개의 토픽 중에서 "<b>${esc(t0.name)}</b>" 토픽의 논문수가 ${n0(t0.output)}건으로 가장 많았으며 FWCI는 ${n2(t0.fwci)}, PP는 ${Number(t0.pp).toFixed(3)}로 나타났습니다. 그 다음으로는 ${w.topics.slice(1, 3).map(t => `"${esc(t.name)}" 토픽 논문 수가 ${n0(t.output)}건`).join(', ')}으로 높게 나타났습니다.</p>
        ${table(topicCols, idx(w.topics))}`],
      ['keywords', '주요 연구 키워드', `
        <p>최근 5년간(${P}) ${tcq}에 포함되는 Scopus 등재문헌을 대상으로 제목, 초록, 저자키워드에 포함된 키프레이즈들을 추출하였습니다.
        글자 크기가 클수록 주제와 연관성(Relevance)이 높으며, <span style="color:var(--up);font-weight:700">▲</span>는 기간 중 출현 빈도가 늘고 있는 키워드, <span style="color:var(--down);font-weight:700">▼</span>는 줄고 있는 키워드입니다.</p>
        <p>가장 관련성이 높은 키워드는 ${keys4.map(esc).join(', ')} 순으로 확인되었습니다. 이러한 키프레이즈들을 통하여 전세계에서 발행한 관련 논문의 세부 연구 주제, 이슈가 되는 연구 대상이나 방법론 등에 대한 정보를 파악할 수 있습니다.</p>
        <div class="kwc" id="w-kwc"></div>
        <div class="kwc-legend" aria-hidden="true"><span><i style="font-size:11px">A</i><i style="font-size:15px">A</i><i style="font-size:20px">A</i> 관련성</span><span class="sep">|</span><span>감소 <i class="g0">A</i> <i class="g1">A</i><i class="g2">A</i><i class="g3">A</i> 증가 (${d.period.to} vs. ${d.period.from})</span></div>
        <div class="cloud" id="w-keys"></div>
        <p class="note">수치: ${P} 기간 해당 키워드 논문 수 증가율(%)</p>`]
    ];
  }
  // 학문분야 표의 논문 수 → 해당 분야 FWCI 상위 논문 목록(data/issue-NN-papers.json, tools/extract-papers.ps1로 생성)
  function setupPaperList(d) {
    const btns = document.querySelectorAll('.plink[data-field]');
    if (!btns.length) return;
    const url = `${ROOT}data/issue-${String(d.issue).padStart(2, '0')}-papers.json`;
    let data = null;
    const load = () => data || (data = fetch(url, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null));
    load().then(p => { if (!p) btns.forEach(b => b.replaceWith(document.createTextNode(b.textContent))); });   // 목록 파일이 없으면 숫자만
    if (setupPaperList.done) return;
    setupPaperList.done = true;
    const dlg = document.createElement('dialog');
    dlg.className = 'papers';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.x')) dlg.close(); });
    const subj = Object.fromEntries(d.world.subjects.map(s => [s.name, s]));
    document.addEventListener('click', async e => {
      const b = e.target.closest('.plink[data-field]');
      if (!b) return;
      const p = await load();
      const f = p && p.fields[b.dataset.field];
      if (!f) return;
      const name = b.dataset.field, total = (subj[name] || {}).output || f.output;
      dlg.innerHTML = `<div class="head"><div><h3>${esc(name)}</h3><p>전체 ${n0(total)}편 중 FWCI 상위 ${f.papers.length}편 · ${d.period.from}–${d.period.to}</p></div><button type="button" class="x" aria-label="닫기">×</button></div>
        <ol>${f.papers.map(x => `<li><a href="https://www.scopus.com/record/display.uri?eid=${encodeURIComponent(x.e)}&origin=resultslist" target="_blank" rel="noopener">${esc(x.t)}</a>
          <div class="meta">${esc(x.a)} · <i>${esc(x.s)}</i> · ${x.y} · ${esc(x.k)} · <b>FWCI ${n2(x.f)}</b></div></li>`).join('')}</ol>
        <p class="note">제목을 누르면 Scopus 상세 페이지가 새 창으로 열립니다(학교 네트워크 또는 Scopus 로그인 필요). 한 논문이 여러 분야에 속할 수 있습니다.</p>`;
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  }

  function mountWorld(d) {
    const w = d.world, L = d.years.map(String);
    columnChart($('#w-out'), { labels: L, values: w.outputByYear, name: '논문 수', W: 640, H: 280 });
    lineChart($('#w-fwci'), { labels: L, series: [{ name: 'FWCI', values: w.fwciByYear, color: 'var(--series-1)' }], ref: 1, refLabel: '평균 1', name: '연도별 FWCI', W: 640, H: 280 });
    donutChart($('#w-subj'), { subjects: w.subjects, name: '학문분야별 논문 비율', N: w.donutTop || 12 });   // 호마다 도넛에 따로 보일 분야 수(나머지는 Other)
    setupPaperList(d);
    const jq = w.journalQuartiles || {};
    const qs = ['Q1', 'Q2', 'Q3', 'Q4'].filter(q => jq[q]);
    const qColors = { Q1: 'var(--series-1)', Q2: 'var(--series-2)', Q3: 'var(--series-3)', Q4: 'var(--series-4)' };
    if (qs.length) lineChart($('#w-jq'), { labels: L, series: qs.map(q => ({ name: q, values: jq[q], color: qColors[q] })), fmt: n0, name: '학술지 등급별 논문 수', W: 640, H: 260, labelSeries: 'Q1' });
    const maxR = Math.max(...w.keyphrases.map(k => k.relevance));
    $('#w-keys').innerHTML = w.keyphrases.map(k => {
      const size = 12 + Math.round(Math.sqrt(k.relevance / maxR) * 2);   // 클라우드 아래 목록은 작게(클라우드가 먼저 보이도록)
      const g = k.growth, cls = g == null ? '' : g >= 0 ? 'up' : 'down';
      const mark = g == null ? '' : `<small class="${cls}">${g >= 0 ? '▲' : '▼'}${Math.abs(g).toFixed(0)}%</small>`;
      // 링크 없음: Scopus 검색은 토픽 밖 논문까지 섞여 나와서 뺌(사용자 요청)
      return `<span style="font-size:${size}px;font-weight:500">${esc(k.name)}${mark}</span>`;
    }).join('');
    keyCloud($('#w-kwc'), w.keyphrases, d);
  }

  // 키워드 클라우드(SciVal Keyphrase 스타일): 크기 = 관련성, 색 = 기간 중 증감. 나선형으로 겹치지 않게 배치
  function keyCloud(el, keys, d) {
    if (!el || !keys || !keys.length) return;
    const REF = [1, .39, .24, .19, .18, .18, .13, .12, .09, .08, .07, .07, .07, .07, .07, .06, .06, .06, .06, .06, .05, .05, .05, .05, .05, .04, .04, .04, .04, .04, .04, .04, .04, .04, .04, .04, .03];
    const sorted = [...keys].sort((a, b) => b.relevance - a.relevance);
    const tier = g => g == null ? 'g1' : g < 0 ? 'g0' : g < 100 ? 'g1' : g < 300 ? 'g2' : 'g3';
    const ctx = document.createElement('canvas').getContext('2d');
    let lastW = 0;
    const draw = () => {
      const W = el.clientWidth;
      if (!W || W === lastW) return;
      lastW = W;
      const s = Math.min(1, Math.max(0.62, W / 700));
      const ff = getComputedStyle(el).fontFamily;
      const boxes = [], out = [];
      sorted.forEach((k, i) => {
        // 글자 크기는 순위 기준(호 #4의 관련성 분포를 기준 곡선으로) → 호마다 클라우드 모양이 비슷해짐. 작은 화면에서도 최소 11px
        const rel = i < REF.length ? REF[i] : REF[REF.length - 1];
        const fs = Math.round((s < 0.8 ? 11 : 12) + 38 * Math.pow(rel, 0.75) * s);
        const wt = fs >= 22 ? 700 : 500;
        ctx.font = `${wt} ${fs}px ${ff}`;
        const w = Math.ceil(ctx.measureText(k.name).width) + 2, h = Math.round(fs * 1.12);
        if (w > W) return;
        const a0 = i * 2.4;   // 단어마다 출발 각도를 달리해 한쪽으로 쏠리지 않게
        for (let t = 0; t < 6000; t++) {
          const a = a0 + t * 0.07, r = 1.6 * t * 0.07 * 2.2;
          const x = W / 2 + r * Math.cos(a) * 1.9 - w / 2, y = r * Math.sin(a) - h / 2;
          if (x < 0 || x + w > W) continue;
          if (boxes.some(b => x < b.x + b.w + 6 && x + w + 6 > b.x && y < b.y + b.h && y + h > b.y)) continue;
          boxes.push({ x, y, w, h });
          out.push({ k, x, y, fs, wt });
          break;
        }
      });
      const minY = Math.min(...boxes.map(b => b.y)), maxY = Math.max(...boxes.map(b => b.y + b.h));
      el.style.height = `${Math.ceil(maxY - minY) + 4}px`;
      el.innerHTML = out.map(({ k, x, y, fs, wt }) => {
        const g = k.growth;
        const tip = `${k.name} · 관련성 ${Number(k.relevance).toFixed(2)}${g == null ? '' : ` · ${d.period.from}→${d.period.to} ${g >= 0 ? '증가' : '감소'} ${Math.abs(g).toFixed(0)}%`}`;
        return `<span class="${tier(g)}" style="left:${x.toFixed(1)}px;top:${(y - minY + 2).toFixed(1)}px;font-size:${fs}px;font-weight:${wt}" title="${esc(tip)}">${esc(k.name)}</span>`;
      }).join('');
    };
    draw();
    if (window.ResizeObserver) new ResizeObserver(() => { clearTimeout(keyCloud.t); keyCloud.t = setTimeout(draw, 120); }).observe(el);
  }

  function pageKorea(d) {
    const k = d.korea, y = d.yonsei, P = `${d.period.from}-${d.period.to}`;
    const tcq = `토픽클러스터 "${esc(d.title)}"(${d.tc})`;
    const out = [];
    if (k) {
      const t = k.topics || [];
      // 국내 = Summary + 국내 상위 TOPIC 을 한 섹션으로
      out.push(['k-summary', '국내 연구현황', `
        <h3 class="sub-h">Summary</h3>
        ${tiles([
          { k: '논문 수', v: `<button type="button" class="plink elink" data-ent="korea" title="대한민국 논문 ${n0(k.output)}편 목록 보기">${n0(k.output)}</button>`, s: (k.rank ? `전세계 ${k.rank}위 · ` : '') + '숫자를 누르면 논문 목록' },
          { k: 'FWCI', v: n2(k.fwci), s: '전세계 평균 = 1' },
          { k: '인용 수', v: n0(k.citations) },
          { k: '상위 10% 인용 논문', v: n1(k.top10Pct) + '%' },
          { k: '국제협력 비율', v: n1(k.intlCollabPct) + '%' }
        ])}
        <p>최근 5년간(${P}) 대한민국에서 Topic Cluster "${esc(d.title)}"(${d.tc}) 관련하여 발행한 논문은 총 <strong class="hl">${n0(k.output)}건</strong>이며, FWCI는 <strong class="hl">${n2(k.fwci)}</strong>, 인용 수는 <strong class="hl">${n0(k.citations)}건</strong>으로 나타났습니다.</p>
        <div class="charts2">
          <figure class="chart" id="k-out"><figcaption>연도별 논문 수</figcaption><div class="sub">대한민국, ${P}</div></figure>
          <figure class="chart" id="k-fwci"><figcaption>연도별 FWCI</figcaption><div class="sub">점선 = 전세계 평균(1)</div></figure>
        </div>
        <p>${tcq}${pp(d.tc, '과', '와')} 관련한 대한민국의 총 논문 수는 ${n0(k.output)}편이며, 연도별 논문 수는 ${trendText(k.outputByYear)}, FWCI는 ${n2(k.fwci)}${pp(n2(k.fwci), '으로', '로')} ${vsWorld(k.fwci)} 나타나고 있습니다.</p>
        <h3 class="sub-h" id="k-topics">국내 상위 TOPIC</h3>
        <p>${tcq} 관련하여 국내에서 활발하게 연구가 진행된 상위 ${t.length}개의 토픽 리스트입니다.
        ${t.length > 1 ? `${d.tc}에 포함되는 여러 토픽 중에서, "<b>${esc(t[0].name)}</b>" 토픽에 해당하는 논문 수가 ${n0(t[0].output)}건으로 가장 많았으며, 그 다음으로는 "${esc(t[1].name)}" 토픽이 논문 수 ${n0(t[1].output)}건으로 높게 나타났습니다.` : ''}</p>
        ${table(topicCols, idx(t))}
        <p class="note">PP는 해당 토픽의 전세계 Prominence Percentile입니다.</p>`]);
    }
    if (y) {
      const t = (y.topics || []).filter(x => x.output >= 4);   // 3건 이하 토픽은 제외
      const dt = y.docTypes ? Object.entries(y.docTypes) : [];
      // group ties at 3rd place for the sentence
      const lead = t.slice(0, 4);
      // 연세대 = 연구현황 + Topics at Home Institution 을 한 섹션으로
      out.push(['y-summary', '연세대학교 연구현황', `
        <h3 class="sub-h">Summary</h3>
        ${tiles([
          { k: '논문 수', v: `<button type="button" class="plink elink" data-ent="yonsei" title="연세대학교 논문 ${n0(y.output)}편 목록 보기">${n0(y.output)}</button>`, s: '숫자를 누르면 논문 목록' },
          { k: 'FWCI', v: n2(y.fwci), s: '전세계 평균 = 1' },
          { k: '인용 수', v: n0(y.citations) },
          { k: '상위 10% 인용 논문', v: n1(y.top10Pct) + '%' },
          { k: '국제협력 비율', v: n1(y.intlCollabPct) + '%' }
        ])}
        <p>최근 5년간(${P}) 연세대학교에서 Topic Cluster "${esc(d.title)}"(${d.tc}) 관련하여 발행한 논문은 총 <strong class="hl">${n0(y.output)}건</strong>이며, FWCI는 <strong class="hl">${n2(y.fwci)}</strong>, 인용수는 <strong class="hl">${n0(y.citations)}건</strong>으로 나타났습니다.</p>
        <div class="charts2">
          <figure class="chart" id="y-out"><figcaption>연도별 논문 수</figcaption><div class="sub">연세대학교, ${P}</div></figure>
          <figure class="chart" id="y-fwci"><figcaption>연도별 FWCI</figcaption><div class="sub">점선 = 전세계 평균(1)</div></figure>
        </div>
        <p>연세대학교의 총 논문 수는 ${n0(y.output)}편이며, 연도별 논문 수는 ${trendText(y.outputByYear)}${dt.length ? `, ${n0(y.output)}편의 논문은 ${dt.map(([a, b]) => `${esc(a)} ${n0(b)}건`).join(', ')}으로 이루어져 있습니다` : ''}.
        연세대학교의 FWCI는 ${n2(y.fwci)}${pp(n2(y.fwci), '으로', '로')} ${vsWorld(y.fwci)} 나타나고 있습니다.</p>
        <h3 class="sub-h" id="y-topics">Topics at Home Institution</h3>
        <p>최근 5년간(${P}) 연세대학교의 논문을 분석한 결과, ${tcq}에 속한 토픽 중 "<b>${esc(t[0].name)}(${esc(t[0].id)})</b>" 관련 연구가 총 ${n0(t[0].output)}건으로 가장 많았으며, 이어서 ${lead.slice(1).map(x => `"${esc(x.name)}(${esc(x.id)})"`).join(', ')} 순으로 활발한 연구가 이루어지고 있음을 확인하였습니다.</p>
        ${table(topicCols, idx(t))}
        <p class="note">논문 수 4건 이상인 토픽만 표시했습니다.</p>`]);
    }
    return out;
  }
  function mountKorea(d) {
    const L = d.years.map(String);
    for (const [p, e] of [['k', d.korea], ['y', d.yonsei]]) {
      if (!e) continue;
      columnChart($(`#${p}-out`), { labels: L, values: e.outputByYear, name: '논문 수', W: 640, H: 280 });
      lineChart($(`#${p}-fwci`), { labels: L, series: [{ name: 'FWCI', values: e.fwciByYear, color: 'var(--series-1)' }], ref: 1, refLabel: '평균 1', name: '연도별 FWCI', W: 640, H: 280 });
    }
    setupEntityLists(d);
  }

  // 국내·연세대 Summary의 논문 수 → 전체 논문 목록(data/issue-NN-korea|yonsei-papers.json, tools/extract-yonsei-papers.ps1로 생성)
  function setupEntityLists(d) {
    const NAME = { korea: '대한민국', yonsei: '연세대학교' };
    const nn = String(d.issue).padStart(2, '0');
    const cache = setupEntityLists.cache || (setupEntityLists.cache = {});
    const load = ent => cache[ent] || (cache[ent] = fetch(`${ROOT}data/issue-${nn}-${ent}-papers.json`, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null));
    // 목록 파일이 없으면 숫자만(파일 존재만 HEAD로 확인, 본문은 누를 때 받음)
    document.querySelectorAll('.elink').forEach(b => {
      fetch(`${ROOT}data/issue-${nn}-${b.dataset.ent}-papers.json`, { method: 'HEAD', cache: 'no-cache' }).then(r => r.ok).catch(() => false).then(ok => {
        if (ok || !b.isConnected) return;
        const s = b.closest('.tile')?.querySelector('.s');
        if (s) s.textContent = s.textContent.replace(/(\s·\s)?숫자를 누르면 논문 목록/, '');
        b.replaceWith(document.createTextNode(b.textContent));
      });
    });
    if (setupEntityLists.done) return;
    setupEntityLists.done = true;
    const dlg = document.createElement('dialog');
    dlg.className = 'papers epapers';
    document.body.appendChild(dlg);
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.x')) dlg.close(); });
    const sorts = { f: ['FWCI순', (a, b) => b.f - a.f || b.c - a.c], c: ['인용순', (a, b) => b.c - a.c || b.f - a.f], y: ['최신순', (a, b) => b.y - a.y || b.f - a.f] };
    const PER = 50;   // 한 페이지에 50편씩
    const pager = (page, pages) => {
      if (pages <= 1) return '';
      const nums = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, pages])].filter(n => n >= 1 && n <= pages).sort((a, b) => a - b);
      let html = '', prev = 0;
      for (const n of nums) {
        if (n - prev > 1) html += '<span class="gap">…</span>';
        html += `<button type="button" data-page="${n}"${n === page ? ' aria-current="page"' : ''}>${n}</button>`;
        prev = n;
      }
      return `<nav class="pager" aria-label="페이지"><button type="button" data-page="${page - 1}"${page === 1 ? ' disabled' : ''}>‹ 이전</button>${html}<button type="button" data-page="${page + 1}"${page === pages ? ' disabled' : ''}>다음 ›</button></nav>`;
    };
    const render = (ent, p, key, page = 1) => {
      const list = [...p.papers].sort(sorts[key][1]);
      const pages = Math.max(1, Math.ceil(list.length / PER));
      page = Math.min(Math.max(1, page), pages);
      const from = (page - 1) * PER, shown = list.slice(from, from + PER);
      dlg.innerHTML = `<div class="head"><div><h3>${NAME[ent] || ent} 논문</h3><p>${d.period.from}–${d.period.to} · 총 ${n0(list.length)}편${pages > 1 ? ` · ${n0(from + 1)}–${n0(from + shown.length)}번째 (${page}/${pages}쪽)` : ''}</p>
          <div class="sortbar" role="group" aria-label="정렬">${Object.entries(sorts).map(([k, [lab]]) => `<button type="button" data-sort="${k}" aria-pressed="${k === key}">${lab}</button>`).join('')}</div></div>
          <button type="button" class="x" aria-label="닫기">×</button></div>
        <ol start="${from + 1}">${shown.map(x => `<li><a href="https://www.scopus.com/record/display.uri?eid=${encodeURIComponent(x.e)}&origin=resultslist" target="_blank" rel="noopener">${esc(x.t)}</a>
          <div class="meta">${esc(x.a)} · <i>${esc(x.s)}</i> · ${x.y} · ${esc(x.k)} · <b>FWCI ${n2(x.f)}</b> · 인용 ${n0(x.c)}</div></li>`).join('')}</ol>
        ${pager(page, pages)}
        <p class="note">제목을 누르면 Scopus 상세 페이지가 새 창으로 열립니다(학교 네트워크 또는 Scopus 로그인 필요). 저자는 앞 3명까지 표시합니다.</p>`;
      dlg.querySelectorAll('[data-sort]').forEach(b => b.addEventListener('click', () => { render(ent, p, b.dataset.sort, 1); dlg.scrollTop = 0; dlg.querySelector(`[data-sort="${b.dataset.sort}"]`).focus(); }));
      dlg.querySelectorAll('[data-page]').forEach(b => b.addEventListener('click', () => { render(ent, p, key, +b.dataset.page); dlg.scrollTop = 0; dlg.querySelector('.pager [aria-current]')?.focus({ preventScroll: true }); }));
    };
    document.addEventListener('click', async e => {
      const b = e.target.closest('.elink');
      if (!b) return;
      const ent = b.dataset.ent;
      b.setAttribute('aria-busy', 'true');
      const p = await load(ent);
      b.removeAttribute('aria-busy');
      if (!p) return;
      render(ent, p, 'f');
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  }

  function pageDb() {
    return [
      ['db-intro', '소개', `<p>최신 연구토픽서비스 관련하여 참고하실 수 있는 도서관의 서비스를 소개합니다.</p>`],
      ['db-scival', '연구분석플랫폼: SciVal', `
        <p>Scopus 데이터 기반의 연구분석플랫폼으로 각 기관과 소속된 연구자들의 연구 성과 분석 데이터를 순위표, 그래프 등의 형태로 한눈에 파악할 수 있고, 15개 매트릭스를 이용해 보다 다양한 분석이 가능합니다.</p>
        <p><a href="https://library.yonsei.ac.kr/outlink?moduleId=folio&targetUrl=https%3A%2F%2Fwww.scival.com%2Fhome" target="_blank" rel="noopener">SciVal 바로가기 ↗</a></p>`],
      ['db-incites', '연구분석플랫폼: InCites', `
        <p>Web of Science 데이터를 기반으로 하는 연구분석솔루션으로 SCI/SSCI/AHCI 등재 문헌 분석이 가능합니다. 연구성과 평가 가이드로 활용하거나 연구동향을 분석하여 연구전략 수립을 위한 가이드로 활용 가능합니다.</p>
        <p><a href="https://access.clarivate.com/login?app=incites" target="_blank" rel="noopener">InCites 바로가기 ↗</a></p>`],
      ['db-s2j', 'S2Journal', `
        <p>Scopus 등재저널, SCIE/SSCI/AHCI 등재저널을 한눈에 조회하고 랭킹을 비교할 수 있는 저널정보통합서비스 플랫폼입니다. 학문분야별 저널 브라우즈가 가능하며, 저널별 영향력지수의 연도별 조회, 출판 소요기간 조회 등이 가능합니다.</p>
        <p><a href="https://s2journal.bwise.kr/jcr/jcrCategoryRankingPage.do" target="_blank" rel="noopener">저널정보플랫폼 S2Journal ↗</a></p>`]
    ];
  }

  /* ---------- page shell ---------- */
  const TABS = [
    { id: 'intro', label: '최신 연구토픽서비스', build: pageIntro },
    { id: 'world', label: '전세계 연구현황', build: pageWorld, mount: mountWorld },
    { id: 'korea', label: '국내 연구현황', build: pageKorea, mount: mountKorea },
    { id: 'db', label: '관련 데이터베이스 소개', build: pageDb }
  ];
  function contactHtml() {
    return `<div class="contact"><b>관련 문의</b>도서관 ${CONTACT.team}<br>☎ ${CONTACT.tel}<br><a href="mailto:${CONTACT.email}">${CONTACT.email}</a></div>`;
  }
  function render(d) {
    const want = (location.hash || '#intro').slice(1).split('/')[0];
    const tab = TABS.find(t => t.id === want) || TABS[0];
    document.querySelectorAll('.tabs a').forEach(a => {
      if (a.dataset.tab === tab.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const pending = [['pending', '데이터 준비 중', `<p>${esc(tab.label)} 자료는 SciVal 데이터를 정리하는 대로 이곳에 게시됩니다.</p><p class="muted">먼저 <a href="#intro">최신 연구토픽서비스</a> 탭에서 서비스 소개와 분석 방법을 확인하실 수 있습니다.</p>`]];
    let secs;
    if (d.draft && tab.mount) secs = pending;
    else { try { secs = tab.build(d); } catch (e) { secs = pending; } }
    const live = secs !== pending;
    $('#content').innerHTML = `<div class="layout">
      <aside class="toc"><p>${esc(tab.label)}</p>${secs.map(s => `<a href="#${tab.id}/${s[0]}">${esc(s[1])}</a>`).join('')}</aside>
      <div>${secs.map(s => box(s[0], s[1], s[2])).join('')}</div></div>`;
    if (tab.mount && live) { try { tab.mount(d); } catch (e) { console.error(e); } }
    const sub = (location.hash.split('/')[1]) || '';
    if (sub && document.getElementById(sub)) document.getElementById(sub).scrollIntoView();
    else if (render.done) window.scrollTo({ top: $('.tabs').offsetTop, behavior: 'instant' });
    render.done = true;
  }

  async function init() {
    const no = Number(new URLSearchParams(location.search).get('no')) || Number((location.pathname.match(/\/no\.(\d+)\/?(index\.html)?$/) || [])[1]);
    let d;
    try {
      const r = await fetch(`${ROOT}data/issue-${String(no).padStart(2, '0')}.json`, { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      d = await r.json();
    } catch (e) {
      $('#content').innerHTML = `<section class="box"><h2>해당 호를 찾을 수 없습니다</h2><p><a href="${ROOT}./">전체 목록으로 돌아가기</a></p></section>`;
      return;
    }
    const full = `[YRS: Top Topics #${d.issue}] 최신 연구토픽서비스: ${d.title}`;
    document.title = full;
    $('#kicker').textContent = `SciVal을 활용한 최신 연구토픽서비스 (${d.issue})`;
    $('#title').textContent = d.title;
    $('#tc').textContent = `(Topic Cluster ${d.tc})`;
    $('#tabs').innerHTML = TABS.map(t => `<a href="#${t.id}" data-tab="${t.id}">${esc(t.label)}</a>`).join('');
    render(d);
    addEventListener('hashchange', () => {
      const [tabId, sub] = location.hash.slice(1).split('/');
      const cur = document.querySelector('.tabs a[aria-current]');
      if (cur && cur.dataset.tab === tabId && sub) { const el = document.getElementById(sub); if (el) el.scrollIntoView({ behavior: 'smooth' }); return; }
      render(d);
    });
  }

  window.YRS = { init, COUNTRY_KO };
})();
