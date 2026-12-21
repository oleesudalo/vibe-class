/* 둘째 날(5~8차시) 활동 화면. 질문과 요청 예시는 acts.js에 있어요. */
(function () {
  const { DB, esc, $, toast, copy, play, acts } = VP, A = ACTS;
  const today = (t) => !!t && new Date(t).toDateString() === new Date().toDateString();
  const has = (v) => String(v || '').trim();

  // 점수 순위. 점수가 같으면 같은 등수
  function ranks(data, who) {
    const s = Object.entries((data.cup || {})[who] || {}).filter(([c]) => (data.players || {})[c]).sort((a, b) => b[1] - a[1]);
    return s.map(([c, v]) => ({ c, v, r: s.findIndex((y) => y[1] === v) + 1 }));
  }
  function awards(data, who, nameOf) {
    const top = ranks(data, who), n = {}; Object.entries(data.vote || {}).forEach(([c, o]) => { if ((data.players || {})[c] && (data.gmeta || {})[o]) n[o] = (n[o] || 0) + 1; });
    const m = Math.max(0, ...Object.values(n)), best = Object.keys(n).filter((o) => n[o] === m);
    const box = (icon, t, names, sub, cls) => `<div class="card center award ${cls}"><div class="ic">${icon}</div><b>${t}</b><h2>${names.map(esc).join(', ') || '-'}</h2><p>${esc(sub)}</p></div>`;
    return `<div class="g3">${[['🥇', '점수왕 1등'], ['🥈', '점수왕 2등'], ['🥉', '점수왕 3등']].map(([i, t], k) => { const w = top.filter((x) => x.r === k + 1); return box(i, t, w.map((x) => nameOf(x.c)), w.length ? w[0].v + '점' : '', 'w' + k); }).join('')}</div><div style="margin-top:20px">${box('💖', '인기상', best.map((o) => `${data.gmeta[o].title} (${nameOf(o)})`), m ? m + '표' : '', 'fav')}</div>`;
  }
  const rankRows = (rows, nameOf, del) => rows.map((x) => `<div class="rank"><span class="disp center">${x.r}</span><span>${esc(nameOf(x.c))}</span><span class="disp">${x.v}점${del ? `<button class="x" data-do="ds" data-id="${esc(x.c)}" aria-label="점수 지우기">×</button>` : ''}</span></div>`).join('');

  /* ================= 학생 화면 ================= */
  function student(x) {
    const { P, prog, saveD, savePlan, runner, openPl, closePl, fbForm, fbActs, friends, gcard, nameOf } = x;
    const st = (k, d) => (x.D.d2[k] = x.D.d2[k] || d);
    const count = (k, l) => l.filter((_, i) => st(k, {})['c' + i]).length;
    const checks = (k, l) => l.map((t, i) => `<label class="switch"><input type="checkbox" data-ck="${i}" ${st(k, {})['c' + i] ? 'checked' : ''}>${t}</label>`).join('');
    const onCheck = (r, k, l, after) => r.querySelectorAll('[data-ck]').forEach((c) => { c.onchange = () => { st(k, {})['c' + c.dataset.ck] = c.checked; saveD(); const n = count(k, l); prog({ [k]: n }); after(n); }; });
    const sub = (t) => { const d = document.createElement('h2'); d.style.margin = '30px 0 0'; d.textContent = t; return d; };

    // 요청을 하나 골라 보내고, 성공하면 다음 것으로
    const maker = (act) => (r) => {
      const s = st(act, { t: '', id: '', ok: [] });
      r.innerHTML = `<div class="g2"><div class="card"><h2 style="margin-bottom:12px">1. 하나 고르기</h2><div class="stack" id="sg"></div></div><div class="card"><h2>2. AI에게 보내기</h2><p class="muted small" style="margin:4px 0 10px">내 게임에 맞게 고쳐 써도 돼요.</p><textarea class="input" id="rq" rows="4" aria-label="AI에게 할 요청" placeholder="하나 고르거나 직접 써 보세요">${esc(s.t)}</textarea><div class="row" style="margin-top:12px"><button class="btn pri" data-do="cp">복사하기</button><button class="btn" data-do="cpc">내 코드까지 복사</button></div><p class="muted small" style="margin:10px 0 16px">AI와 새 대화를 시작했다면 [내 코드까지 복사]를 눌러요.</p><button class="btn green full" data-do="ok">바뀐 걸 확인했어요!</button><p class="center" style="margin-top:10px"><b id="cnt"></b></p></div></div>`;
      const d = () => {
        $('#sg').innerHTML = A.D2[act](x.D.plan).map((t) => `<button class="opt" data-do="pick" aria-pressed="${s.id === t}">${s.ok.includes(t) ? '✔ ' : ''}<span>${esc(t)}</span></button>`).join('');
        $('#cnt').textContent = s.ok.length ? `지금까지 ${s.ok.length}개 성공!` : '';
      }; d();
      $('#rq').oninput = (e) => { s.t = e.target.value; saveD(); };
      const send = (code) => {
        const t = has(s.t); if (!t) return toast('요청을 하나 고르거나 써 주세요.');
        if (code && !has(x.D.code)) return toast('게임 실행기에 코드가 없어요.');
        copy(t + '\n' + A.FIX.trim() + (code ? '\n\n지금 내 게임 코드:\n' + clean(x.D.code) : ''));
      };
      acts(r, {
        pick(b) { s.id = s.t = $('span', b).textContent; $('#rq').value = s.t; saveD(); d(); }, cp: () => send(false), cpc: () => send(true),
        ok() { const t = has(s.t); if (!t) return toast('먼저 요청을 하나 골라 주세요.'); const id = s.id || t; if (!s.ok.includes(id)) s.ok.push(id); s.t = s.id = ''; $('#rq').value = ''; saveD(); d(); prog({ [act]: s.ok.length }); toast('좋아요! [버전 저장]을 누르고 다음 것을 골라요.'); },
      });
      return runner(r);
    };

    // 친구 게임을 고르고 반응을 남기는 화면
    function gallery(r, o) {
      let f = null; const fa = fbActs(() => f);
      r.innerHTML = `<div id="pl"></div><h2 style="margin:6px 0 14px">${o.pick}</h2><div class="gal" id="gl"></div><div class="card" style="margin-top:26px"><h2 style="margin-bottom:12px">${o.my}</h2><div id="my"></div></div>`;
      acts(r, { ...fa, ...o.acts, shut: closePl, async go(b) { const own = b.dataset.id, g = fbForm(o.path, own, o.names, o.hint); if (await openPl(own, `<h2>${o.ask}</h2>${g.html}`)) { f = g; fa.open(g); } } });
      return () => {
        const all = x.data[o.path] || {}, g = friends().map(([c, m]) => ({ c, m, n: Object.keys(all[c] || {}).length, me: (all[c] || {})[x.cid] })).sort((a, b) => !!a.me - !!b.me || a.n - b.n);
        $('#gl').innerHTML = g.map((y) => gcard(y.c, y.m, (y.me ? '✔ 남겼어요' : '▶ 해보기') + (today(y.m.at) ? ' · 오늘 냄' : ''))).join('') || '<p class="muted">아직 제출한 친구가 없어요.</p>';
        $('#my').innerHTML = o.mine(all[x.cid]);
      };
    }

    async function load(box, own) { // 대결 게임을 상자에 띄우기
      const c = await DB.get(P('games/' + own)); if (!box.isConnected) return;
      if (c) play(box, String(c), false); else box.innerHTML = '<p class="muted">게임을 불러오지 못했어요.</p>';
    }

    return {
      refine(r) {
        r.innerHTML = `<div class="card" style="margin-bottom:22px"><h2>짝에게 읽어 주고 확인해요</h2>${checks('refine', A.CHK5)}<p class="muted small">짝이 못 알아들으면 아래 칸을 더 쉽게 고쳐 써요.</p></div><div id="pf"></div>`;
        onCheck(r, 'refine', A.CHK5, (n) => { if (n === A.CHK5.length) toast('기획서 준비 완료!'); }); return x.V.plan($('#pf'));
      },
      build(r) {
        const D = x.D, by = Object.fromEntries(A.PLAN.map((y) => [y[0], y])), need = ['goal', 'hero', 'r1', 'r2'].filter((k) => !has(D.plan[k]));
        r.innerHTML = `<div class="card">${need.length ? `<h2>빈칸을 먼저 채워요</h2><div class="g2" style="margin-bottom:22px;gap:0 18px">${need.map((k) => `<label class="lbl">${by[k][1]}<input class="input" data-k="${k}" maxlength="60" placeholder="${by[k][2] || '예: 떨어지는 공을 피하기'}"></label>`).join('')}</div>` : ''}<h2>AI에게 할 첫 요청</h2><div class="prompt" id="pr"></div><button class="btn pri" data-do="cp">복사하기</button><p class="muted small" style="margin-top:12px">AI에서 <b>새 대화</b>를 열고 붙여넣어요. 받은 답은 통째로 아래 실행기에 붙여넣어요.</p></div>`;
        const d = () => { $('#pr').textContent = A.planPrompt(D.plan); }; d();
        r.querySelectorAll('[data-k]').forEach((i) => { i.oninput = () => { D.plan[i.dataset.k] = i.value; d(); savePlan(); }; });
        const g = (x.data.gmeta || {})[x.cid]; if (has(D.plan.name) && (!D.title || (g && !today(g.at) && D.title === g.title))) { D.title = has(D.plan.name).slice(0, 20); saveD(); } // 첫날 제목 대신 기획서 이름
        acts(r, { cp() { if (!has(D.plan.goal)) return toast('게임에서 하는 일을 먼저 써 주세요.'); copy(A.planPrompt(D.plan)); prog({ build: true }); } }); return runner(r);
      },
      deco: maker('deco'), score: maker('score'), react: maker('react'),
      tryout: (r) => gallery(r, { path: 'stars2', names: A.STARS, ask: '어땠나요?', pick: '친구 게임 고르기', my: '내 게임이 받은 반응', mine: (v) => x.drawFb(v, A.STARS) }),
      bugs(r) {
        const g = document.createElement('div'); r.append(g);
        const note = (b) => ((x.data.bugs || {})[x.cid] || {})[b.dataset.id];
        const up = gallery(g, {
          path: 'bugs', names: A.BUGS, hint: '언제 그랬나요? (예: 공을 두 번 눌렀을 때)', ask: '고장 난 곳이 있나요?', pick: '1. 짝의 게임을 눌러 해 보기', my: '2. 내 게임이 받은 쪽지',
          mine: (v) => Object.entries(v || {}).map(([c, y]) => `<div class="cm"><span class="grow"><b>${y.ok ? '✔ 고침 · ' : ''}${esc(A.BUGS[y.k] || '')}</b> ${esc(y.t || '')} <span class="muted small">${esc(nameOf(c))}</span></span>${y.k ? `<button class="btn sm" data-do="say" data-id="${esc(c)}">AI에게 할 말 복사</button><button class="btn sm ${y.ok ? '' : 'green'}" data-do="fixed" data-id="${esc(c)}">${y.ok ? '아직이에요' : '고쳤어요'}</button>` : ''}</div>`).join('') || '<p class="muted">아직 없어요. 내 게임을 제출하면 친구가 해 보고 알려줘요.</p>',
          acts: {
            say(b) { const y = note(b); if (y) copy(`친구가 내 게임을 해 보고 이런 점을 알려줬어: ${A.BUGS[y.k] || ''}${y.t ? `. ${y.t}` : ''}\n원인을 찾아서 고쳐줘.${A.FIX}`); },
            fixed(b) { const y = note(b); if (y) DB.set(P(`bugs/${x.cid}/${b.dataset.id}/ok`), y.ok ? null : true); },
          },
        });
        r.append(sub('3. 내 게임 고치기')); const ur = runner(r);
        return () => { up(); ur(); };
      },
      final(r) {
        const s = st('intro', {}), D = x.D; if (s.a === undefined) s.a = has(D.plan.goal); if (s.b === undefined) s.b = '';
        r.innerHTML = `<div class="g2"><div class="card"><h2>1. 마지막 확인</h2>${checks('final', A.CHK8)}<p><b id="fc"></b></p></div><div class="card"><h2>2. 발표 준비</h2><label class="lbl">내 게임을 한 문장으로 소개하면?<input class="input" data-i="a" maxlength="60" placeholder="예: 빗방울을 피해 멀리 가는 게임이에요" value="${esc(s.a)}"></label><label class="lbl">AI와 고치면서 가장 좋아진 점은?<input class="input" data-i="b" maxlength="60" placeholder="예: 점수판이 커져서 보기 쉬워졌어요" value="${esc(s.b)}"></label><p class="muted small" style="margin-top:10px" id="is">발표할 때 TV에 나와요.</p></div></div>`;
        r.append(sub('3. 실행해 보고 제출하기'));
        const fc = (n) => { $('#fc').textContent = n === A.CHK8.length ? '모두 확인 완료!' : `${n}/${A.CHK8.length} 확인`; }; fc(count('final', A.CHK8)); onCheck(r, 'final', A.CHK8, fc);
        let t; const save = () => {
          clearTimeout(t); const p = P('intro/' + x.cid), v = { a: has(s.a) || null, b: has(s.b) || null };
          t = setTimeout(async () => { const ok = await DB.set(p, v), e = $('#is'); if (e) e.textContent = ok ? '✔ 저장됐어요. 발표할 때 TV에 나와요.' : '저장하지 못했어요. 인터넷을 확인해 주세요.'; }, 600);
        };
        r.querySelectorAll('[data-i]').forEach((i) => { i.oninput = () => { s[i.dataset.i] = i.value; saveD(); save(); }; });
        acts(r, {}); return runner(r);
      },
      show(r) {
        let who, f = null; const fa = fbActs(() => f); acts(r, fa);
        return (ph) => {
          const w = ph.who || ''; if (w === who) return; who = w; f = null;
          if (!w) { r.innerHTML = '<div class="card center"><div style="font-size:4rem">🎤</div><h1>곧 발표를 시작해요</h1><p class="lead">친구가 발표할 때는 손을 멈추고 들어요.</p></div>'; return; }
          const g = (x.data.gmeta || {})[w] || {}, i = (x.data.intro || {})[w] || {}, p = (x.data.plan || {})[w] || {}, t = esc(g.title || p.name || '제목 없는 게임');
          if (w === x.cid) { r.innerHTML = `<div class="card center"><span class="sticker">지금 내 차례!</span><h1 style="margin-top:18px">${t}</h1><div style="max-width:640px;margin:18px auto 0;text-align:left">${A.TALK.map((y, k) => `<div class="cm" style="font-size:1.2rem"><b>${k + 1}</b> ${y}</div>`).join('')}</div></div>`; return; }
          f = fbForm('stars2', w, A.STARS);
          r.innerHTML = `<div class="card"><span class="ticket">지금 발표</span><h1 style="margin-top:12px">${t} <span class="muted small">${esc(nameOf(w))}</span></h1><p class="lead">${esc(i.a || p.goal || '')}</p><h2 style="margin:20px 0 12px">반응을 골라 응원해요</h2>${f.html}</div>`; fa.open(f);
        };
      },
      cup(r) {
        let who, open; r.innerHTML = '<div id="aw"></div><div id="cu"><div id="cg"></div><h2 style="margin:30px 0 4px">인기상 투표</h2><p class="muted" style="margin-bottom:14px">가장 마음에 든 친구 게임을 하나 골라요. 바꿀 수 있어요.</p><div class="gal" id="vt"></div></div>';
        acts(r, { v: (b) => DB.set(P('vote/' + x.cid), b.dataset.id) });
        const post = async (e) => {
          e.preventDefault(); const own = who, v = $('#sc').value.trim(), n = Math.floor(Number(v)); if (!v || !(n >= 0 && n <= 9999999)) return toast('점수를 숫자로 적어 주세요.');
          const old = ((x.data.cup || {})[own] || {})[x.cid]; $('#sc').value = '';
          if (old !== undefined && old >= n) return toast(`최고 점수 ${old}점이 그대로 남아요.`);
          if (await DB.set(P(`cup/${own}/${x.cid}`), n)) toast('순위표에 올렸어요!');
        };
        return (ph) => {
          const w = ph.who || '';
          if (!!ph.open !== open) { open = !!ph.open; $('#cu').hidden = open; if (open) { who = undefined; $('#cg').innerHTML = ''; } else $('#aw').innerHTML = ''; }
          if (open) { $('#aw').innerHTML = awards(x.data, w, nameOf); return; }
          if (w !== who) {
            who = w; const g = (x.data.gmeta || {})[w];
            $('#cg').innerHTML = g ? `<div class="card stack"><h2>대결 게임: ${esc(g.title)} <span class="muted small">${esc(nameOf(w))}</span></h2><div id="cs"></div><form class="row" id="sf"><input class="input grow" style="width:auto;font-size:1.2rem" id="sc" type="number" inputmode="numeric" min="0" max="9999999" aria-label="내 점수" placeholder="게임이 끝나면 내 점수 적기"><button class="btn pri">점수 올리기</button></form><p><b id="mr"></b></p><div id="rk"></div></div>` : '<div class="card center"><div style="font-size:4rem">🏆</div><h1>대결 게임을 고르는 중</h1><p class="lead">선생님이 고르면 여기에 나타나요.</p></div>';
            if (g) { load($('#cs'), w); $('#sf').onsubmit = post; }
          }
          if ($('#rk')) { const k = ranks(x.data, w), m = k.find((y) => y.c === x.cid); $('#mr').textContent = m ? `내 최고 ${m.v}점 · 지금 ${m.r}등` : ''; $('#rk').innerHTML = rankRows(k.slice(0, 5), nameOf); }
          const mine = (x.data.vote || {})[x.cid];
          $('#vt').innerHTML = friends().map(([c, m]) => `<button class="opt" data-do="v" data-id="${esc(c)}" aria-pressed="${mine === c}">${mine === c ? '💖 ' : ''}${esc(m.title)}<br><span class="muted small">${esc(nameOf(c))}</span></button>`).join('') || '<p class="muted">아직 제출한 친구가 없어요.</p>';
        };
      },
    };
  }

  /* ================= 선생님 화면 ================= */
  function teacher(x) {
    const { P, setPh, nameOf, pl, N, tile, pv, fbList, dc, A0, modal } = x;
    const none = '<p class="muted">아직 제출한 게임이 없어요.</p>', num = (o) => Object.keys(o || {}).length;
    const games = () => Object.entries(x.data.gmeta || {}).filter(([c]) => pl()[c]).map(([c, m]) => ({ c, m, n: num((x.data.stars2 || {})[c]) }));
    const done = () => games().filter((g) => today(g.m.at)).length;
    const card = (g, t, act = 'play', path = 'stars2') => `<button class="gcard" data-do="${act}" data-path="${path}" data-id="${esc(g.c)}"><div class="t">${esc(g.m.title)}</div><div class="muted">${esc(nameOf(g.c))}</div><b class="small">${t}</b></button>`;
    const fresh = () => games().sort((a, b) => b.m.at - a.m.at).map((g) => card(g, today(g.m.at) ? '▶ TV로 해보기 · 오늘 냄' : '▶ 첫날 게임')).join('') || none;
    const work = (tiles) => (r) => { r.innerHTML = '<div class="g3" id="ts"></div><h2 style="margin:28px 0 14px">제출한 게임</h2><div class="gal" id="gl"></div>'; acts(r, A0); return () => { $('#ts').innerHTML = tiles(pv()); $('#gl').innerHTML = fresh(); }; };
    const steps = (k) => work((v) => [1, 2].map((n) => tile(v.filter((y) => (y[k] || 0) >= n).length, `${n}개 이상 성공`)).join('') + tile(done(), '오늘 게임 제출'));
    return {
      refine(r) {
        r.className = 'gal'; r.style.gridTemplateColumns = 'repeat(auto-fill, minmax(320px, 1fr))';
        acts(r, { async show(b) { const id = b.dataset.id, p = (x.data.plan || {})[id] || {}, img = await DB.get(P('pimg/' + id)); modal(`<div class="row" style="margin-bottom:16px"><h1 class="grow">${esc(p.name || '이름 없는 게임')} <span class="muted small">${esc(nameOf(id))}</span></h1><button class="btn sm" data-do="close">닫기</button></div>${A.planHTML(p, img)}`, {}); } });
        const line = (l, v) => `<div style="margin-top:6px"><span class="muted small">${l}</span> <b${has(v) ? '' : ' style="color:var(--bad)"'}>${esc(has(v) || '비어 있어요')}</b></div>`;
        return () => {
          r.innerHTML = Object.keys(pl()).map((c) => ({ c, p: (x.data.plan || {})[c] || {}, k: ((x.data.prog || {})[c] || {}).refine || 0 })).sort((a, b) => a.k - b.k || A.filled(a.p) - A.filled(b.p)).map(({ c, p, k }) => `<button class="gcard" data-do="show" data-id="${esc(c)}"><div class="row"><div class="t grow">${esc(p.name || '이름 없는 게임')}</div><b class="small">${k === A.CHK5.length ? '✔ 확인 끝' : `확인 ${k}/${A.CHK5.length}`}</b></div><div class="muted">${esc(nameOf(c))} · ${A.filled(p)}/${A.PLAN.length}칸</div>${line('하는 일', p.goal)}${line('점수', p.r1)}${line('끝', p.r2)}</button>`).join('') || '<p class="lead">학생을 기다리는 중…</p>';
        };
      },
      build: work((v) => tile(v.filter((y) => y.build).length, '첫 요청 복사') + tile(v.filter((y) => today(y.runAt)).length, '오늘 게임 실행') + tile(done(), '오늘 게임 제출')),
      deco: steps('deco'), score: steps('score'), react: steps('react'),
      tryout(r) { r.innerHTML = '<div class="gal" id="gl"></div>'; acts(r, A0); return () => { $('#gl').innerHTML = games().sort((a, b) => a.n - b.n).map((g) => card(g, `▶ TV로 해보기 · 반응 ${g.n}개`)).join('') || none; }; },
      bugs(r) {
        r.innerHTML = '<div class="g3" id="ts"></div><h2 style="margin:28px 0 14px">게임마다 받은 쪽지</h2><div class="gal" id="gl"></div>'; acts(r, A0);
        return () => {
          const gs = games().map((g) => { const l = Object.values((x.data.bugs || {})[g.c] || {}), b = l.filter((y) => y.k); return { ...g, all: l.length, bad: b.length, ok: b.filter((y) => y.ok).length }; }), sum = (k) => gs.reduce((a, g) => a + g[k], 0);
          $('#ts').innerHTML = tile(sum('all'), '보낸 쪽지') + tile(sum('bad'), '찾은 고장') + tile(sum('ok'), '고친 고장');
          $('#gl').innerHTML = gs.sort((a, b) => a.all - b.all).map((g) => card(g, g.all ? `남은 고장 ${g.bad - g.ok} · 고침 ${g.ok}` : '아직 아무도 안 해 봤어요', 'play', 'bugs')).join('') || none;
        };
      },
      final(r) {
        r.innerHTML = '<div class="g3" id="ts"></div><div class="card" style="margin-top:22px"><h2 style="margin-bottom:12px">오늘 아직 제출하지 않은 학생</h2><div class="chips" id="no"></div></div><h2 style="margin:28px 0 14px">제출한 게임</h2><div class="gal" id="gl"></div>'; acts(r, A0);
        return () => {
          const left = Object.keys(pl()).filter((c) => !today(((x.data.gmeta || {})[c] || {}).at));
          $('#ts').innerHTML = tile(`${done()}/${N()}`, '오늘 게임 제출') + tile(pv().filter((y) => y.final === A.CHK8.length).length, '마지막 확인 끝') + tile(num(x.data.intro), '소개 문장 준비');
          $('#no').innerHTML = left.map((c) => `<span class="chip">${esc(nameOf(c))}</span>`).join('') || '<b>모두 제출했어요!</b>'; $('#gl').innerHTML = fresh();
        };
      },
      show(r) {
        let who; r.innerHTML = '<div id="cur"></div><div id="fb" style="margin-top:14px"></div><div class="ctrl"><button class="btn big pri" data-do="next">다음 발표자 뽑기</button></div><div class="card" style="margin-top:22px"><h2 id="ln" style="margin-bottom:12px"></h2><div class="chips" id="od"></div></div>';
        const ready = () => Object.keys(pl()).filter((c) => (x.data.gmeta || {})[c] || A.filled((x.data.plan || {})[c]) > 2), sh = () => x.data.shown || {};
        const go = async (c) => { await DB.set(P('shown/' + c), true); setPh({ act: 'show', q: 0, who: c }); };
        acts(r, { dc, who: (b) => go(b.dataset.id), next() { const l = ready().filter((c) => !sh()[c]); if (!l.length) return toast('모두 발표했어요! 다음은 게임 대회예요.'); go(l[Math.floor(Math.random() * l.length)]); } });
        return async (ph) => {
          const w = ph.who || '', l = ready();
          $('#ln').textContent = `발표할 사람 (${l.filter((c) => sh()[c]).length}/${l.length}명 했어요)`;
          $('#od').innerHTML = l.map((c) => `<button class="chip ${sh()[c] ? 'ok' : ''}" data-do="who" data-id="${esc(c)}">${sh()[c] ? '✔ ' : ''}${esc(nameOf(c))}</button>`).join('');
          $('#fb').innerHTML = w ? fbList('stars2', w, A.STARS) : '';
          if (w === who) return; who = w; const box = $('#cur');
          if (!w) { box.innerHTML = '<div class="card center" style="padding:50px 20px"><div style="font-size:5rem">🎤</div><h1>누가 먼저 발표할까요?</h1><p class="lead">발표자를 뽑으면 게임이 여기에 바로 열려요.</p></div>'; return; }
          const g = (x.data.gmeta || {})[w] || {}, i = (x.data.intro || {})[w] || {}, p = (x.data.plan || {})[w] || {};
          box.innerHTML = `<div class="card"><h1>${esc(g.title || p.name || '제목 없는 게임')} <span class="muted small">${esc(nameOf(w))}</span></h1>${i.a || p.goal ? `<p class="lead">${esc(i.a || p.goal)}</p>` : ''}${i.b ? `<p style="margin:8px 0"><span class="ticket">가장 좋아진 점</span> <b>${esc(i.b)}</b></p>` : ''}<div id="ps" style="margin-top:14px"></div></div>`;
          const c = g.title ? await DB.get(P('games/' + w)) : null, b = $('#ps', box); if (who !== w || !b) return;
          if (c) play(b, String(c), false); else b.innerHTML = A.planHTML(p, '');
        };
      },
      cup(r) {
        let who, open; const cur = () => x.ph(), set = (o) => setPh({ act: 'cup', q: 0, ...o });
        acts(r, { pick: (b) => set({ who: b.dataset.id }), re: () => set({}), op: () => set({ who: cur().who || null, open: !cur().open }), ds(b) { if (confirm(`${nameOf(b.dataset.id)}의 점수를 지울까요?`)) DB.remove(P(`cup/${cur().who}/${b.dataset.id}`)); } });
        return (ph) => {
          const w = ph.who || '';
          if (ph.open) { open = true; r.innerHTML = `${awards(x.data, w, nameOf)}<div class="ctrl"><button class="btn" data-do="op">대결로 돌아가기</button></div>`; return; }
          if (w !== who || open) {
            who = w; open = false;
            r.innerHTML = w ? `<div class="cupg"><div class="card"><h2 style="margin-bottom:12px">대결 게임: ${esc(((x.data.gmeta || {})[w] || {}).title || '')} <span class="muted small">${esc(nameOf(w))}</span></h2><div id="ps"></div></div><div class="card"><h2>순위표</h2><div id="rk"></div></div></div><h2 class="center" style="margin-top:20px" id="vn"></h2><div class="ctrl"><button class="btn" data-do="re">다른 게임 고르기</button><button class="btn big pri" data-do="op">시상식 열기</button></div>` : '<h2 style="margin-bottom:14px">대결할 게임을 하나 고르세요</h2><div class="gal" id="gl"></div>';
            if (w) DB.get(P('games/' + w)).then((c) => { const b = $('#ps', r); if (c && b && who === w) play(b, String(c), false); });
          }
          if (w) { $('#rk').innerHTML = rankRows(ranks(x.data, w).slice(0, 10), nameOf, true) || '<p class="muted" style="padding:20px 0">첫 점수를 기다리는 중…</p>'; $('#vn').textContent = `인기상 투표 ${Object.keys(x.data.vote || {}).filter((c) => pl()[c]).length}/${N()}명`; }
          else $('#gl').innerHTML = games().sort((a, b) => b.n - a.n).map((g) => card(g, `이 게임으로 대결 · 반응 ${g.n}개`, 'pick')).join('') || none;
        };
      },
    };
  }
  VP.day2 = { student, teacher };
})();
