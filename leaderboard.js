(() => {
  const KEY = 'smack-waveshine-user';
  const $ = (id) => document.getElementById(id);
  let user = null;
  try { user = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { user = null; }
  if (!user || !user.name || !user.token) user = null;

  const boxes = [];

  async function api(path, opts) {
    const r = await fetch(path, opts);
    let data = {};
    try { data = await r.json(); } catch (e) { /* non-json */ }
    if (!r.ok) throw new Error(data.error || 'something went wrong');
    return data;
  }

  function build() {
    const root = document.createElement('div');
    root.className = 'lb';
    root.innerHTML =
      '<h3>leaderboard <small></small></h3>' +
      '<div class="who"></div>' +
      '<form autocomplete="off"><input type="text" maxlength="16" minlength="3" placeholder="pick a username" aria-label="username" spellcheck="false"><button type="submit">claim</button></form>' +
      '<p class="msg" aria-live="polite"></p>' +
      '<ol></ol>';
    const box = {
      root,
      count: root.querySelector('small'),
      who: root.querySelector('.who'),
      form: root.querySelector('form'),
      input: root.querySelector('input'),
      btn: root.querySelector('button'),
      msg: root.querySelector('.msg'),
      list: root.querySelector('ol'),
    };
    box.form.addEventListener('submit', (e) => { e.preventDefault(); claim(box); });
    boxes.push(box);
    return box;
  }

  function say(text, cls) {
    boxes.forEach((b) => { b.msg.textContent = text || ''; b.msg.className = 'msg' + (cls ? ' ' + cls : ''); });
  }

  function refreshIdentity() {
    boxes.forEach((b) => {
      b.form.hidden = !!user;
      b.who.hidden = !user;
      b.who.textContent = '';
      if (user) {
        const p = document.createElement('p');
        p.className = 'hint';
        p.style.cssText = 'margin:0!important;text-align:left';
        p.textContent = 'playing as ' + user.name + '. your best score is posted automatically.';
        b.who.appendChild(p);
      }
    });
  }

  async function claim(box) {
    const name = box.input.value.trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) { say('3 to 16 letters, numbers or underscores.', 'err'); return; }
    boxes.forEach((b) => { b.btn.disabled = true; });
    try {
      const res = await api('/api/claim', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name }) });
      user = { name: res.name, token: res.token };
      try { localStorage.setItem(KEY, JSON.stringify(user)); } catch (e) { /* storage unavailable */ }
      refreshIdentity();
      say('username claimed. it is yours for good.', 'ok');
      if (!$('endOv').hidden) await submit();
      else await load();
    } catch (e) {
      say(e.message, 'err');
    } finally {
      boxes.forEach((b) => { b.btn.disabled = false; });
    }
  }

  async function load() {
    try {
      const d = await api('/api/leaderboard' + (user ? '?name=' + encodeURIComponent(user.name) : ''));
      boxes.forEach((b) => {
        b.count.textContent = d.total ? d.total + (d.total === 1 ? ' player' : ' players') : '';
        b.list.textContent = '';
        if (!d.entries.length) {
          const p = document.createElement('p');
          p.className = 'hint empty';
          p.textContent = 'no scores yet. be the first.';
          b.list.appendChild(p);
          return;
        }
        d.entries.forEach((e, i) => {
          const li = document.createElement('li');
          if (user && e.name.toLowerCase() === user.name.toLowerCase()) li.className = 'me';
          const r = document.createElement('span'); r.textContent = i + 1;
          const n = document.createElement('b'); n.textContent = e.name;
          const s = document.createElement('span'); s.textContent = e.score;
          li.append(r, n, s);
          b.list.appendChild(li);
        });
      });
    } catch (e) {
      boxes.forEach((b) => { b.list.textContent = ''; });
      say('leaderboard unavailable right now.', 'err');
    }
  }

  async function submit() {
    const score = parseInt($('finalScore').textContent, 10) || 0;
    const hits = parseInt($('sHits').textContent, 10) || 0;
    const combo = parseInt($('sCombo').textContent, 10) || 0;
    if (!user) { say('claim a username to post your score.'); await load(); return; }
    if (score <= 0) { await load(); return; }
    try {
      const res = await api('/api/score', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: user.name, token: user.token, score, hits, combo }) });
      say(res.updated ? 'new personal best posted: ' + res.best : 'your best on the board is still ' + res.best, res.updated ? 'ok' : '');
    } catch (e) {
      say(e.message, 'err');
    }
    await load();
  }

  function init() {
    const startBtn = $('startBtn'), againBtn = $('againBtn');
    if (!startBtn || !againBtn) return;
    startBtn.parentNode.insertBefore(build().root, startBtn);
    againBtn.parentNode.insertBefore(build().root, againBtn);
    refreshIdentity();
    load();
    new MutationObserver(() => { if (!$('endOv').hidden) submit(); }).observe($('endOv'), { attributes: true, attributeFilter: ['hidden'] });
  }
  init();
})();
