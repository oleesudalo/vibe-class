/* 선생님·학생 화면이 함께 쓰는 도구 */
(function () {
  const { DB } = VP;
  const $ = (s, r = document) => r.querySelector(s);
  let tt;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
  async function copy(t) {
    try { await navigator.clipboard.writeText(t); }
    catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); if (!ok) return toast('복사하지 못했어요. 글을 직접 선택해 복사하세요.'); }
    toast('복사했어요. AI에게 붙여넣으세요!');
  }
  function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/html;charset=utf-8' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
  // 다른 사람이 만든 코드도 안전하게: 항상 격리된 새 화면에서 실행
  function play(box, code, mine) {
    const f = document.createElement('iframe'); f.className = 'frame'; f.title = '게임 화면';
    f.setAttribute('sandbox', 'allow-scripts' + (mine ? ' allow-modals' : '')); f.srcdoc = withHelper(code); f.onload = () => f.focus(); box.replaceChildren(f); return f;
  }
  // data-do="이름" 버튼 연결
  function acts(root, map) { root.onclick = (e) => { const b = e.target.closest('[data-do]'); if (b && root.contains(b) && !b.disabled && map[b.dataset.do]) map[b.dataset.do](b, e); }; }
  // 방 정보를 항목별로 실시간 수신 (큰 게임 코드·그림은 필요할 때만 받음)
  function watch(room, keys, cb) {
    const data = {}, got = new Set(); let q = false;
    const offs = keys.map((k) => DB.on(`rooms/${room}/${k}`, (v) => { data[k] = v; got.add(k); if (got.size === keys.length && !q) { q = true; setTimeout(() => { q = false; cb(data); }, 30); } }));
    return () => offs.forEach((f) => f());
  }
  function online(cb) { if (DB.mode === 'firebase') DB.on('.info/connected', (v) => cb(!!v)); else cb(true); }
  const safeUrl = (u) => /^https:\/\/[^\s"'<>]+$/i.test(u || '') ? u : '';
  Object.assign(VP, { $, toast, copy, download, play, acts, watch, online, safeUrl });
})();
