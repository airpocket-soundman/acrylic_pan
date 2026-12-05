/* Slides of the Heroes League talk: content, speaker notes and target times. Each slide renders into a fixed
   1920 x 1080 stage (shared deck system in ../presentation).  Moving parts (bars and sine curves) are drawn by anim.js.
   render(ctx): ctx.preview is true in the presenter thumbnails, where videos are replaced by a placeholder. */
(function () {
  const A = '../assets/';
  const PLAY_VIDEO = `${A}heroes/play-45s.mp4`;   // playing slide: the first 45 s of a screen recording of the play UI, with its sound (2026-10-24)
  const END_VIDEO = `${A}heroes/gameplay.mp4`;   // closing slide: the whole play recording (57 s), with its sound, looped behind the thanks
  const esc = text => String(text).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

  const head = (kicker, title) =>
    `<header class="s-head"><span class="kicker">${kicker}</span><h2>${title}</h2></header>`;

  const MODE_NAMES = ['1/2 波長', '1 波長', '3/2 波長'];

  /* ---- pieces of the vibration drawings ---- */
  const data = o => Object.entries(o).filter(([, v]) => v !== undefined)
    .map(([k, v]) => `data-${k}="${typeof v === 'string' ? v.replace(/"/g, '&quot;') : v}"`).join(' ');

  function weights(o) { return o.ws ? {ws: JSON.stringify(o.ws)} : {w: (o.w || [1, 0, 0]).join(',')}; }

  // wall (hatched) at x, the bar from x to x + len, its swing range for a single mode, and the observed point
  function bar(o) {
    const {x, y, len, amp, cls = '', mode} = o;
    const h = Math.max(110, amp * 2.6);
    const out = [`<g class="v-bar ${cls}">`];
    out.push(`<rect x="${x - 26}" y="${y - h / 2}" width="26" height="${h}" class="v-wall"/>`);
    for (let i = 0; i < h; i += 18) out.push(`<line x1="${x - 26}" y1="${y - h / 2 + i + 18}" x2="${x - 8}" y2="${y - h / 2 + i}" class="v-hatch"/>`);
    out.push(`<line x1="${x}" y1="${y}" x2="${x + len}" y2="${y}" class="v-rest"/>`);
    if (mode) {
      for (const sign of [1, -1]) {
        const pts = [];
        for (let i = 0; i <= 60; i++) { const u = i / 60; pts.push(`${i ? 'L' : 'M'}${(x + u * len).toFixed(1)} ${(y - sign * amp * Math.sin(mode * Math.PI * u)).toFixed(1)}`); }
        out.push(`<path d="${pts.join('')}" class="v-env"/>`);
      }
    }
    const common = {x, y, len, amp, ...weights(o)};
    out.push(`<path ${data({kind: 'bar', ...common})} class="v-beam"/>`);
    if (o.link) out.push(`<line ${data({kind: 'link', ...common, x2: o.link})} class="v-link"/>`);
    out.push(`<circle r="${o.dot || 11}" ${data({kind: 'dot', on: 'bar', ...common})} class="v-dot"/>`);
    out.push('</g>');
    return out.join('');
  }

  // sine curve: the motion of the observed point against time; the newest value is at the left end
  function curve(o) {
    const {x, y, len, amp, cls = ''} = o;
    const common = {x, y, len, amp, ...weights(o)};
    return `<g class="v-sig ${cls}"><line x1="${x}" y1="${y}" x2="${x + len}" y2="${y}" class="v-axis"/>`
      + `<path ${data({kind: 'sig', ...common})} class="v-wave"/>`
      + `<circle r="${o.dot || 11}" ${data({kind: 'dot', on: 'sig', ...common})} class="v-dot"/>`
      + (o.axis === false ? '' : `<text x="${x + len}" y="${y + amp + 44}" class="v-time">過去 ← 時間</text>`)
      + '</g>';
  }

  /* Slide "modes": three rows, a bar in one mode and its sine curve. */
  function modesSvg() {
    const out = ['<svg viewBox="0 0 1728 650" class="v-svg" role="img" aria-label="片側を固定した棒の3つの振動モードとサインカーブ">'];
    [105, 325, 545].forEach((y, i) => {
      const w = [0, 0, 0]; w[i] = 1;
      out.push(`<g class="row r${i}"><text x="0" y="${y + 14}" class="v-label m${i + 1}">${MODE_NAMES[i]}</text>`
        + bar({x: 250, y, len: 600, amp: 66, w, mode: i + 1, cls: `m${i + 1}`, link: 980})
        + curve({x: 980, y, len: 740, amp: 66, w, cls: `m${i + 1}`, axis: i === 2})
        + '</g>');
    });
    out.push('</svg>');
    return out.join('');
  }

  /* Slide "mix": the three modes on the left, their sum on the right. */
  function mixSvg() {
    const out = ['<svg viewBox="0 0 1728 700" class="v-svg" role="img" aria-label="3つの振動モードの重ね合わせ">'];
    [110, 345, 580].forEach((y, i) => {
      const w = [0, 0, 0]; w[i] = 1;
      out.push(`<g class="row r${i}"><text x="0" y="${y - 64}" class="v-label small m${i + 1}">${MODE_NAMES[i]}</text>`
        + bar({x: 30, y, len: 330, amp: 46, w, mode: i + 1, cls: `m${i + 1}`, dot: 8, link: 450})
        + curve({x: 450, y, len: 420, amp: 46, w, cls: `m${i + 1}`, dot: 8, axis: false})
        + '</g>');
      if (i) out.push(`<text x="-6" y="${y - 108}" class="v-plus row r${i}">+</text>`);
    });
    const ws = [[1, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 0], [1, 1, 1]];
    out.push('<g class="mix-panel">'
      + '<rect x="960" y="0" width="768" height="700" rx="26" class="v-panel"/>'
      + '<text x="1000" y="64" class="v-ptitle">重なり合った振動</text>'
      + `<text x="1700" y="64" class="v-pformula"><tspan class="f1">1/2波長</tspan><tspan class="f2"> + 1波長</tspan><tspan class="f3"> + 3/2波長</tspan></text>`
      + bar({x: 1060, y: 235, len: 580, amp: 42, ws, cls: 'mix', dot: 10})
      + `<text x="1000" y="438" class="v-plabel">●の点の揺れ</text>`
      + curve({x: 1000, y: 560, len: 690, amp: 42, ws, cls: 'mix', dot: 10, axis: false})
      + '</g>');
    out.push('</svg>');
    return out.join('');
  }

  /* Slide "ratio": one panel per hit position, with the mixing ratio and the resulting vibration. */
  function ratioSvg(label, hit, ratio) {
    const k = 0.62, bx = 30, by = 40;
    const out = [`<svg viewBox="0 0 820 560" class="v-svg" role="img" aria-label="打点${label}での振動の混ざり方">`];
    out.push(`<rect x="${bx}" y="${by}" width="${400 * k}" height="${300 * k}" rx="6" class="g-board"/>`);
    for (let c = 1; c < 4; c++) out.push(`<line x1="${bx + c * 100 * k}" y1="${by}" x2="${bx + c * 100 * k}" y2="${by + 300 * k}" class="g-line"/>`);
    for (let r = 1; r < 3; r++) out.push(`<line x1="${bx}" y1="${by + r * 100 * k}" x2="${bx + 400 * k}" y2="${by + r * 100 * k}" class="g-line"/>`);
    out.push(`<rect x="${bx + 200 * k - 9}" y="${by + 150 * k - 9}" width="18" height="18" transform="rotate(45 ${bx + 200 * k} ${by + 150 * k})" class="r-sensor"/>`);
    const hx = bx + hit[0] * k, hy = by + hit[1] * k;
    out.push(`<circle cx="${hx}" cy="${hy}" r="10" class="r-ring"/><circle cx="${hx}" cy="${hy}" r="10" class="r-ring late"/>`);
    out.push(`<text x="${hx}" y="${hy + 13}" class="r-star">★</text>`);
    out.push(`<text x="${bx}" y="${by + 300 * k + 46}" class="r-cap">打点 ${label}</text>`);
    ratio.forEach((value, i) => {
      const y = 70 + i * 62;
      out.push(`<text x="330" y="${y + 12}" class="r-name m${i + 1}">${MODE_NAMES[i]}</text>`
        + `<rect x="490" y="${y - 18}" width="${value * 5.2}" height="36" rx="8" class="r-bar m${i + 1}"/>`
        + `<text x="${500 + value * 5.2}" y="${y + 12}" class="r-pct">${value}%</text>`);
    });
    const w = ratio.map(v => v / 50);
    out.push(bar({x: 60, y: 420, len: 300, amp: 62, w, cls: 'mix', dot: 9}));
    out.push(curve({x: 420, y: 420, len: 380, amp: 62, w, cls: 'mix', dot: 9, axis: false}));
    out.push('</svg>');
    return out.join('');
  }

  /* 12 areas of the acrylic plate (4 x 3, 400 x 300 mm) with the sensor in the middle. */
  function areasSvg() {
    const parts = ['<svg viewBox="-14 -14 428 328" class="grid-svg areas-svg" role="img" aria-label="アクリル板の12エリア">'];
    parts.push('<rect x="0" y="0" width="400" height="300" rx="4" class="g-board"/>');
    for (let c = 1; c < 4; c++) parts.push(`<line x1="${c * 100}" y1="0" x2="${c * 100}" y2="300" class="g-line"/>`);
    for (let r = 1; r < 3; r++) parts.push(`<line x1="0" y1="${r * 100}" x2="400" y2="${r * 100}" class="g-line"/>`);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const n = r * 4 + c + 1;
      parts.push(`<rect x="${c * 100 + 4}" y="${r * 100 + 4}" width="92" height="92" rx="6" class="a-cell a${n}"/>`
        + `<text x="${c * 100 + 50}" y="${r * 100 + 62}" class="a-num">${n}</text>`);
    }
    parts.push('<rect x="191" y="141" width="18" height="18" transform="rotate(45 200 150)" class="r-sensor"/>');
    parts.push('</svg>');
    return parts.join('');
  }

  /* 60 measurement points: 12 area centres and 48 points 25 mm from the centre. */
  function gridSvg() {
    const parts = ['<svg viewBox="-14 -14 428 328" class="grid-svg" role="img" aria-label="60か所の打点">'];
    parts.push('<rect x="0" y="0" width="400" height="300" rx="4" class="g-board"/>');
    for (let c = 1; c < 4; c++) parts.push(`<line x1="${c * 100}" y1="0" x2="${c * 100}" y2="300" class="g-line"/>`);
    for (let r = 1; r < 3; r++) parts.push(`<line x1="0" y1="${r * 100}" x2="400" y2="${r * 100}" class="g-line"/>`);
    let i = 0;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const cx = c * 100 + 50, cy = r * 100 + 50;
      for (const dx of [-25, 25]) for (const dy of [-25, 25])
        parts.push(`<circle cx="${cx + dx}" cy="${cy + dy}" r="5" class="g-corner tap" style="animation-delay:${(i++ % 13) * .37}s"/>`);
      parts.push(`<circle cx="${cx}" cy="${cy}" r="8" class="g-center tap" style="animation-delay:${(i++ % 13) * .37}s"/>`);
    }
    parts.push('</svg>');
    return parts.join('');
  }

  const video = (ctx, src, label, extra) => ctx.preview
    ? `<div class="demo-ph">${label}</div>`
    : `<video src="${src}" playsinline preload="auto" data-autoplay ${extra}></video>`;

  const SLIDES = [
    {
      id: 'title', title: '表紙', seconds: 11,
      notes: [
        'こんにちは、エアポケットです。今日は、Solistpan(ソリストパン)についてお話しさせていただきます。よろしくお願いします。',
      ],
      render: () => `
        <div class="s-title">
          <div class="s-title-text">
            <span class="chip">ヒーローズ・リーグ 2026</span>
            <h1>Solistpan</h1>
            <p class="lead">アクリル板を叩いて鳴らす<br><span class="amber">スチールパン型の電子楽器</span></p>
            <p class="foot">airpocket</p>
          </div>
          <figure class="s-title-fig"><img src="${A}solistpan-exterior-illustration.png" alt="Solistpanの外観"></figure>
        </div>`,
    },
    {
      id: 'what', title: 'Solistpanとは', seconds: 13, scenes: 2,
      notes: ['(右矢印で、スチールパンの写真 → アクリル板の12エリアの順に表示)'],
      steps: [
        {title: 'スチールパン', sec: 7,
         action: '右矢印: アクリル板の12エリアを表示する',
         say: 'Solistpanは一言で言うと、スチールドラム、スチールパンを模した電子楽器です。'},
        {title: '12エリア', sec: 6,
         action: '右矢印: 次のスライドへ',
         say: 'アクリル板の上を12のエリアに区切って、叩いた場所に応じて音階を鳴らします。'},
      ],
      render: () => `
        ${head('WHAT IS SOLISTPAN', 'スチールパンを模した電子楽器')}
        <div class="what-layout">
          <figure class="what-photo"><img src="${A}presentation/steelpan.jpg" alt="スチールパン">
            <figcaption>スチールパン(トリニダード・トバゴ)<small>Photo: Terry Ballard / CC BY 2.0 (Wikimedia Commons)</small></figcaption></figure>
          <div class="what-arrow">→</div>
          <div class="what-board">${areasSvg()}
            <p><b>12エリア</b>に区切ったアクリル板。<br>叩いた場所に応じた<span class="amber">音階</span>を鳴らす</p>
          </div>
        </div>`,
    },
    {
      id: 'system', title: 'しくみ', seconds: 16,
      notes: [
        'この画像のように、アクリルの板が固定されています。センターには加速度センサがついていて、マレットでアクリル板を叩いたときの振動を検出します。',
        'そして、その振動情報に含まれる打点の位置情報を、AIで解析する、ということになります。',
      ],
      render: () => `
        ${head('SYSTEM', 'センサ1個とエッジAIで、叩いた場所を当てる')}
        <div class="sys-layout">
          <figure class="sys-fig"><img src="${A}heroes/solistpan-top-view.jpg" alt="Solistpanを上から見た写真(演奏UIのカメラ映像から切り出し)">
            <svg class="sys-ann" viewBox="0 0 896 504" aria-hidden="true">
              <defs><marker id="sysArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" class="sys-arrow-head"/></marker></defs>
              <polygon points="179,29 704,36 739,447 130,438" class="sys-plate"/>
              <rect x="318" y="452" width="260" height="44" rx="10" class="sys-tag-bg plate"/>
              <text x="448" y="483" class="sys-tag plate">アクリル板</text>
              <line x1="292" y1="338" x2="420" y2="238" class="sys-arrow" marker-end="url(#sysArrow)"/>
              <circle cx="440" cy="222" r="34" class="sys-sensor"/>
              <rect x="150" y="334" width="260" height="44" rx="10" class="sys-tag-bg sensor"/>
              <text x="280" y="365" class="sys-tag sensor">加速度センサ</text>
            </svg></figure>
          <ol class="sys-steps">
            <li><b>アクリル板を固定</b><span>400 × 300 × 5 mm</span></li>
            <li><b>中央に加速度センサ1個</b><span>KX134-1211 / 25.6 kHz</span></li>
            <li><b>マレットで叩いた振動を検出</b><span>板の「一点」の振動だけを測る</span></li>
            <li><b>ローカルのエッジAIで位置を推定</b><span>Solist-AI がボード上で推論</span></li>
          </ol>
        </div>`,
    },
    {
      id: 'play', title: '演奏の動画とUI', seconds: 45, scenes: 4,
      notes: ['(画面全体でデモ動画を音付きで流したまま、右矢印で、確率ヒートマップ → 演奏ガイド → AR表示 の説明を動画の上に順に重ねる)'],
      steps: [
        {title: '演奏の動画', sec: 15,
         action: '右矢印: 確率ヒートマップの説明を重ねる',
         say: '実際に演奏しているのは、このような動画になります。'},
        {title: 'ヒートマップ', sec: 8,
         action: '右矢印: 演奏ガイドの説明を重ねる',
         say: 'そして、その結果をヒートマップに表示したり'},
        {title: '演奏ガイド', sec: 8,
         action: '右矢印: AR表示の説明を重ねる',
         say: 'たたく順番を、グラフィカルに表示したり、'},
        {title: 'AR表示', sec: 14,
         action: '右矢印: 次のスライドへ',
         say: '画面の中にAR表示をすることで、ゲーム風に演奏を学ぶことができる、というようなUIを付け加えて、完成としています。'},
      ],
      render: ctx => `
        <div class="full-video">${video(ctx, PLAY_VIDEO, '演奏の動画', 'controls data-volume="0.12"')}</div>
        <div class="play-over">
          <section class="play-card p1"><span class="num">1</span><div><h3>確率ヒートマップ</h3><p>叩いた場所を、確率の濃淡で表示</p></div></section>
          <section class="play-card p2"><span class="num">2</span><div><h3>演奏ガイド</h3><p>どの順番に、どのタイミングで叩くかを表示</p></div></section>
          <section class="play-card p3"><span class="num">3</span><div><h3>AR表示</h3><p>カメラ映像の板の上に、情報を重ねる</p></div></section>
        </div>`,
    },
    {
      id: 'question', title: '一点の振動に座標が織り込まれている', seconds: 31, scenes: 2,
      notes: ['(右矢印で、下の帯「一点の振動に座標が織り込まれている」を表示)'],
      steps: [
        {title: 'センサは1個', sec: 16,
         action: '右矢印: 下の帯を表示する',
         say: '今日は主に、この装置の技術的な側面にフォーカスして、面白さを紹介したいと思います。この装置は、たった一つの加速度センサで、アクリル板の一点の振動を測定することで、どこが叩かれたかという位置情報を推定することができます。'},
        {title: '座標が織り込まれている', sec: 15,
         action: '右矢印: 次のスライドへ',
         say: '言い方を変えると、その一点の振動情報の中に、アクリル板の叩かれた場所、座標という情報が織り込まれている、ということができます。では、どうしてそういうことが起きるのか。物理現象の面から少し説明します。'},
      ],
      render: () => `
        ${head('TECHNOLOGY', 'センサ1個、測るのは「一点」の振動だけ')}
        <div class="q-layout">
          <div class="q-board">
            <svg viewBox="-14 -14 428 328" class="grid-svg" role="img" aria-label="打点からセンサへ伝わる振動">
              <rect x="0" y="0" width="400" height="300" rx="4" class="g-board"/>
              <circle cx="80" cy="70" r="12" class="q-wave"/><circle cx="80" cy="70" r="12" class="q-wave d2"/><circle cx="80" cy="70" r="12" class="q-wave d3"/>
              <text x="80" y="84" class="r-star big">★</text>
              <rect x="189" y="139" width="22" height="22" transform="rotate(45 200 150)" class="r-sensor"/>
              <text x="80" y="124" class="q-tag">叩いた場所 (x, y)</text>
              <text x="200" y="196" class="q-tag teal">加速度センサ</text>
            </svg>
          </div>
          <div class="q-arrow">→</div>
          <div class="q-out">
            <div class="q-box"><small>測るもの</small><b>一点の振動</b>
              <svg viewBox="0 0 520 120" class="q-sig"><path ${data({kind: 'sig', x: 0, y: 60, len: 520, amp: 24, w: '1,0.6,0.5'})} class="v-wave mixline"/></svg></div>
            <div class="q-down">↓</div>
            <div class="q-box amber-box"><small>わかること</small><b>どこを叩いたか</b></div>
          </div>
        </div>
        <div class="banner q-banner">一点の振動の中に、叩いた場所の<span class="amber">座標</span>が織り込まれている</div>`,
    },
    {
      id: 'modes', title: '固有振動(振動モード)', seconds: 34, scenes: 4,
      notes: ['(片側を固定した棒の横から見た図。右矢印で、1/2波長 → 1波長 → 3/2波長 → まとめ の順に表示。棒の振動と、●の点の揺れのサインカーブが動く)'],
      steps: [
        {title: '1/2 波長', sec: 12,
         action: '右矢印: 1波長の振動を表示する',
         say: '片側が固定された棒の振動で簡単に説明します。物体の振動には、形状に応じて振動しやすいパターンがあります。このケースだと、棒の長さが2分の1波長になるような振動、'},
        {title: '1 波長', sec: 3,
         action: '右矢印: 3/2波長の振動を表示する',
         say: '1波長になるような振動、'},
        {title: '3/2 波長', sec: 6,
         action: '右矢印: まとめを表示する',
         say: '2分の3波長になるような振動が、振動しやすい振動の種類になっています。'},
        {title: 'まとめ', sec: 13,
         action: '右矢印: 次のスライドへ',
         say: '実際にこのような棒を叩いて振動させると、その中間の波長の振動は消えて、このようなちょうど揺れやすい振動だけが残ります。これを物体の固有振動数とか、振動モードと呼びます。'},
      ],
      render: () => `
        ${head('NATURAL VIBRATION', '形によって、揺れやすい振動が決まっている')}
        <div class="v-stage modes-stage">${modesSvg()}</div>
        <div class="v-caption modes-cap">中間の波長は残らず、揺れやすい振動だけが残る = <b>固有振動(振動モード)</b></div>`,
    },
    {
      id: 'plate', title: 'アクリル板の固有振動', seconds: 10,
      notes: [
        'このアクリル板についても同じことが言えます。いくつかの固有振動を持っていて、その振動が複数混ざり合って、一つの振動になります。',
      ],
      render: () => `
        ${head('ACRYLIC PLATE', 'アクリル板にも、いくつもの固有振動がある')}
        <div class="plate-grid">
          ${[['1', '13.2'], ['2', '20.7'], ['3', '44.6'], ['4', '73.5'], ['5', '98.6'], ['6', '118.7']].map(([n, hz]) => `
            <figure><img src="${A}simulation/5mm-400x300/calculix/calculix-mode-${n}.svg" alt="振動モード${n}"><figcaption>モード ${n}<b>${hz} Hz</b></figcaption></figure>`).join('')}
        </div>
        <p class="plate-cap">400 × 300 × 5 mm のアクリル板をFEMで解析した振動モード。実際の振動は、これらが<span class="amber">混ざり合った</span>もの</p>`,
    },
    {
      id: 'mix', title: '振動の重ね合わせ', seconds: 31, scenes: 5,
      notes: ['(右矢印で、1/2波長 → 1波長 → 重ね合わせ → 3/2波長 → 重ね合わせ の順に表示。右のパネルの棒とサインカーブが、重なった振動に変わる)'],
      steps: [
        {title: '1/2 波長', sec: 8,
         action: '右矢印: 1波長の振動を表示する',
         say: '振動が混ざるとはどういうことでしょうか。2分の1波長の振動は、時間とともに、このようなサインカーブを描きます。'},
        {title: '1 波長', sec: 3,
         action: '右矢印: 重ね合わせを表示する',
         say: 'ここに、1波長の振動が同時に起きた場合、'},
        {title: '重ね合わせ(2つ)', sec: 8,
         action: '右矢印: 3/2波長の振動を表示する',
         say: '振動のグラフは、1波長の振動と2分の1波長の振動が重なり合って、このようなグラフを描くことになります。'},
        {title: '3/2 波長', sec: 4,
         action: '右矢印: 3つの重ね合わせを表示する',
         say: 'さらに、2分の3波長の振動も重ね合わせると、'},
        {title: '重ね合わせ(3つ)', sec: 8,
         action: '右矢印: 次のスライドへ',
         say: 'さらに細かな振動が現れてきます。このように、固有振動が混ざり合うことによって、実際の一つの振動となります。'},
      ],
      render: () => `
        ${head('SUPERPOSITION', '固有振動が重なり合って、ひとつの振動になる')}
        <div class="v-stage mix-stage">${mixSvg()}</div>`,
    },
    {
      id: 'ratio', title: '混ざる比率が位置で決まる', seconds: 28, scenes: 3,
      notes: ['(右矢印で、打点A → 打点B → まとめの帯 の順に表示。比率は説明用の模式値)'],
      steps: [
        {title: '打点A', sec: 17,
         action: '右矢印: 打点Bを表示する',
         say: 'では、この振動の合成が、どうして位置座標を持つのか。アクリル板を叩いたとき、振動の混ざる比率は、叩かれた場所によって決まってきます。例えば、1つ目の波長が50%、残りの波長が25%ずつの場合、このようなパターンの振動が観測されますし、'},
        {title: '打点B', sec: 5,
         action: '右矢印: まとめの帯を表示する',
         say: '25対50対25で混ざった場合には、このようなグラフになります。'},
        {title: '座標が織り込まれる', sec: 6,
         action: '右矢印: 次のスライドへ',
         say: 'この違いの中に、座標の情報が織り込まれている、と言うことができます。'},
      ],
      render: () => `
        ${head('POSITION ENCODING', '叩いた場所で、振動の「混ざる比率」が変わる')}
        <div class="ratio-grid">
          <section class="card ratio-card ra">${ratioSvg('A', [50, 50], [50, 25, 25])}</section>
          <section class="card ratio-card rb">${ratioSvg('B', [250, 250], [25, 50, 25])}</section>
        </div>
        <div class="banner ratio-banner">混ざる比率の違い = <span class="amber">叩いた場所の座標</span>の情報<small>比率は説明のための模式値</small></div>`,
    },
    {
      id: 'learn', title: 'データセットとAI', seconds: 16, scenes: 2,
      notes: ['(右矢印で、右側の推論の流れを表示)'],
      steps: [
        {title: 'データを集める', sec: 8,
         action: '右矢印: 推論の流れを表示する',
         say: '実際にSolistpanでは、アクリル板の60か所をたたいた時の振動をデータセットとして集めました。'},
        {title: 'E2Eで位置を推論', sec: 8,
         action: '右矢印: 次のスライドへ',
         say: 'そして、このデータセットで学習したＡＩを使ってその振動がどの場所を叩いたものに相当するかを推定することができます。'},
      ],
      render: () => `
        ${head('DATASET &amp; AI', '60か所の振動を学習し、エンドツーエンドで位置を当てる')}
        <div class="learn-layout">
          <div class="learn-data">${gridSvg()}
            <p class="strong"><b>60か所</b>を、それぞれ<b>数十回</b>ずつ叩く</p>
            <p class="learn-sub">12エリアの中心 + 各エリアの四隅 / 6セッション・計 4,680打</p>
          </div>
          <div class="learn-flow">
            <div class="lf-node"><small>入力</small><b>叩いた後の振動</b>
              <svg viewBox="0 0 520 90" class="q-sig"><path ${data({kind: 'sig', x: 0, y: 45, len: 520, amp: 18, w: '1,0.6,0.5'})} class="v-wave mixline"/></svg></div>
            <div class="lf-down">↓</div>
            <div class="lf-node teal-box"><small>学習済みモデル</small><b>Solist-AI</b><span>モード解析はしない。波形から直接(E2E)</span></div>
            <div class="lf-down">↓</div>
            <div class="lf-node amber-box"><small>出力</small><b>どこを叩いたか</b><span>60か所それぞれの確率</span></div>
          </div>
        </div>`,
    },
    {
      id: 'end', title: 'おわり', seconds: 5,
      notes: ['以上で発表を終わります。ありがとうございました。'],
      render: ctx => `
        <div class="full-video bg">${video(ctx, END_VIDEO, '演奏の動画', 'loop data-volume="0.12"')}</div>
        <div class="end-shade"></div>
        <div class="end-text">
          <h1>Solistpan</h1>
          <p class="lead">ありがとうございました</p>
          <p class="foot">airpocket</p>
        </div>`,
    },
  ];

  const totalSeconds = SLIDES.reduce((sum, slide) => sum + slide.seconds, 0);
  window.DECK = {
    DEMO_INSTRUMENTS: [], DEMO_SONGS: [], SLIDES, esc, totalSeconds,
    storageKey: 'solistpan-heroes-deck-state-v3', channel: 'solistpan-heroes-deck', defaultTotal: totalSeconds,
  };
})();
