/* 苏蝠胜红木资料站 · 共享交互（首页 / 文章页 / 编辑器页通用） */
(function () {
  'use strict';
  var FACT_KEY = 'sufu-brand-facts-v1';
  var REQUIRED = ['company', 'categories', 'contact', 'appointment', 'intro', 'service', 'warranty'];
  var fallback = {
    intro: '红木家具产品与选购资料站。企业主体、主营品类、接待信息与售后条款正在等待品牌方核验；通用选购指南已可完整阅读。',
    company: '待品牌方根据营业执照确认',
    categories: '待品牌方根据真实产品目录确认',
    contact: '江苏省常熟市海虞镇人民北路28号；电话：18352438453；到店前请电话预约。',
    service: '待品牌方提供正式售后条款',
    appointment: '看样或选购可拨打电话 18352438453 预约，地址为常熟市海虞镇人民北路28号。具体接待时间请在到店前电话确认。',
    warranty: '正式售后条款待品牌方提供。发布时应明确范围、期限、处理方式和除外情形，不作“终身质保”等无依据承诺。'
  };

  /* ---------- 页头高度 → CSS 变量（锚点落点与移动导航依赖） ---------- */
  var top = document.querySelector('.site-top');
  function measureHeader() {
    if (!top) return;
    document.documentElement.style.setProperty('--header-h', top.offsetHeight + 'px');
  }
  measureHeader();
  window.addEventListener('resize', measureHeader);
  window.addEventListener('load', measureHeader);

  /* ---------- 移动端导航 ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('siteNav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  }

  /* ---------- 滚动显现 ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  var forceReveal = false;
  try { forceReveal = new URLSearchParams(window.location.search).get('reveal') === 'all'; } catch (e) { forceReveal = false; }
  if (forceReveal) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
    /* 兜底：仅强制显示已位于视口内却未显现的元素，避免首屏内容被永久隐藏；视口外仍保留滚动动画 */
    window.setTimeout(function () {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      revealEls.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < vh && r.bottom > 0) el.classList.add('in');
      });
    }, 1800);
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- 滚动高亮：主导航 / 文章目录 ---------- */
  var spyLinks = [].slice.call(document.querySelectorAll('.site-nav a[data-spy], .toc a[data-toc]'));
  var spyTargets = spyLinks.map(function (a) {
    var id = (a.getAttribute('href') || '').slice(1);
    return { link: a, el: id ? document.getElementById(id) : null };
  }).filter(function (t) { return t.el; });
  var ticking = false;
  function spy() {
    ticking = false;
    if (!spyTargets.length) return;
    var line = (top ? top.offsetHeight : 100) + 60;
    var current = null;
    spyTargets.forEach(function (t) {
      if (t.el.getBoundingClientRect().top <= line) current = t;
    });
    if (!current && window.scrollY < 80) current = null;
    spyTargets.forEach(function (t) { t.link.classList.toggle('active', t === current); });
  }
  function onScroll() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(spy); }
    readProgress();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  spy();

  /* ---------- 阅读进度条（文章页） ---------- */
  var readBar = document.querySelector('.read-progress span');
  function readProgress() {
    if (!readBar) return;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    readBar.style.width = (p * 100).toFixed(2) + '%';
  }
  readProgress();

  /* ---------- 品牌事实填充 + 完善度 ---------- */
  var facts = {};
  try { facts = JSON.parse(localStorage.getItem(FACT_KEY) || '{}') || {}; } catch (e) { facts = {}; }
  function filledCount() {
    return REQUIRED.filter(function (k) { return typeof facts[k] === 'string' && facts[k].trim(); }).length;
  }
  function applyFacts() {
    document.querySelectorAll('[data-public]').forEach(function (el) {
      var key = el.getAttribute('data-public');
      var value = facts[key];
      var hasValue = typeof value === 'string' && value.trim();
      var oldBadge = el.querySelector('.badge');
      el.textContent = hasValue ? value.trim() : (fallback[key] || el.textContent);
      el.classList.toggle('pending', !hasValue);
      if (el.tagName === 'DD') {
        var badge = document.createElement('span');
        if (hasValue) { badge.className = 'badge ok'; badge.textContent = '本机已填 · 待人工审核'; }
        else if (oldBadge) { badge.className = 'badge pending'; badge.textContent = '待核'; }
        if (hasValue || oldBadge) el.appendChild(badge);
      }
    });
    var count = filledCount();
    var fpCount = document.getElementById('fpCount');
    var fpFill = document.getElementById('fpFill');
    var fpNote = document.getElementById('fpNote');
    if (fpCount) fpCount.textContent = count + ' / ' + REQUIRED.length;
    if (fpFill) fpFill.style.width = (count / REQUIRED.length * 100) + '%';
    if (fpNote) {
      if (count === 0) fpNote.innerHTML = '尚未填写。数据仅保存在当前浏览器，<a href="editor.html">进入资料编辑器 →</a>';
      else if (count < REQUIRED.length) fpNote.innerHTML = '还差 ' + (REQUIRED.length - count) + ' 项必填资料。填写后仍需人工审核，<a href="editor.html">继续完善 →</a>';
      else fpNote.innerHTML = '七项必填资料已在本机填写完成，仍为待人工审核状态。<a href="editor.html">核对并导出事实库 →</a>';
    }
  }
  applyFacts();
  window.addEventListener('storage', function (e) {
    if (e.key === FACT_KEY) {
      try { facts = JSON.parse(e.newValue || '{}') || {}; } catch (err) { facts = {}; }
      applyFacts();
    }
  });

  /* ---------- 打印 ---------- */
  document.querySelectorAll('[data-print]').forEach(function (btn) {
    btn.addEventListener('click', function () { window.print(); });
  });
  var printButton = document.getElementById('printPage');
  if (printButton) printButton.addEventListener('click', function () { window.print(); });

  /* ---------- 文章核对清单：本机持久化 ---------- */
  document.querySelectorAll('.checklist[data-key]').forEach(function (box) {
    var key = 'sufu-checklist-' + box.getAttribute('data-key');
    var inputs = [].slice.call(box.querySelectorAll('input[data-check]'));
    var countEl = box.querySelector('.cl-count');
    var fillEl = box.querySelector('.cl-fill');
    var resetBtn = box.querySelector('.cl-reset');
    var saved = [];
    try { saved = JSON.parse(localStorage.getItem(key) || '[]') || []; } catch (e) { saved = []; }
    inputs.forEach(function (input) { input.checked = saved.indexOf(input.getAttribute('data-check')) !== -1; });
    function refresh() {
      var done = inputs.filter(function (i) { return i.checked; }).length;
      if (countEl) countEl.textContent = '已核对 ' + done + ' / ' + inputs.length;
      if (fillEl) fillEl.style.width = (inputs.length ? done / inputs.length * 100 : 0) + '%';
      try {
        localStorage.setItem(key, JSON.stringify(inputs.filter(function (i) { return i.checked; }).map(function (i) { return i.getAttribute('data-check'); })));
      } catch (e) { /* 存储不可用时仅保持当前会话状态 */ }
    }
    inputs.forEach(function (input) { input.addEventListener('change', refresh); });
    if (resetBtn) resetBtn.addEventListener('click', function () {
      inputs.forEach(function (i) { i.checked = false; });
      refresh();
    });
    refresh();
  });

  /* ---------- 报价对照表：可编辑单元格 + 本机持久化 ---------- */
  document.querySelectorAll('table[data-table-key]').forEach(function (table) {
    var key = 'sufu-table-' + table.getAttribute('data-table-key');
    var cells = [].slice.call(table.querySelectorAll('td[contenteditable]'));
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { saved = {}; }
    cells.forEach(function (cell, i) {
      cell.setAttribute('data-cell', String(i));
      if (typeof saved[i] === 'string') cell.textContent = saved[i];
    });
    var timer = null;
    function persist() {
      var data = {};
      cells.forEach(function (cell, i) {
        var text = cell.textContent.trim();
        if (text) data[i] = text;
      });
      try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) { /* 存储不可用时保持会话状态 */ }
    }
    cells.forEach(function (cell) {
      cell.addEventListener('input', function () {
        window.clearTimeout(timer);
        timer = window.setTimeout(persist, 350);
      });
      cell.addEventListener('blur', persist);
      cell.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); cell.blur(); }
      });
    });
    document.querySelectorAll('[data-table-reset="' + table.getAttribute('data-table-key') + '"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!window.confirm('清空本机保存的报价对照表内容？')) return;
        cells.forEach(function (cell) { cell.textContent = ''; });
        try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
      });
    });
  });

  /* ---------- 运行时自检（?selftest=1）：布局溢出审计 + 交互回路 ---------- */
  var selftest = false;
  try { selftest = new URLSearchParams(window.location.search).get('selftest') === '1'; } catch (e) { selftest = false; }
  if (selftest) {
    var results = [];
    function report(name, ok, detail) { results.push((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + detail : '')); }
    window.setTimeout(function () {
      var iw = window.innerWidth;
      var dw = document.documentElement.scrollWidth;
      report('L0 viewport', true, 'innerWidth=' + iw + ' docScrollWidth=' + dw + ' bodyScrollWidth=' + document.body.scrollWidth);
      var offenders = [];
      document.querySelectorAll('body *').forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.width > 0 && (r.right > iw + 1 || r.left < -1)) {
          var cs = getComputedStyle(el);
          if (cs.position === 'fixed') return;
          offenders.push(el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0] + ' right=' + Math.round(r.right) + ' left=' + Math.round(r.left));
        }
      });
      report('L1 no-horizontal-overflow', dw <= iw + 1 && offenders.length === 0, offenders.slice(0, 14).join(' | ') || 'clean');
      report('T1 header-var', document.documentElement.style.getPropertyValue('--header-h') !== '', document.documentElement.style.getPropertyValue('--header-h'));
      var tg = document.querySelector('.nav-toggle'), nv = document.getElementById('siteNav');
      if (tg && nv) {
        tg.click();
        var opened = nv.classList.contains('open') && tg.getAttribute('aria-expanded') === 'true';
        tg.click();
        report('T2 nav-toggle', opened && !nv.classList.contains('open'));
      }
      var cl = document.querySelector('.checklist[data-key]');
      if (cl) {
        var ck = cl.getAttribute('data-key');
        var prev = localStorage.getItem('sufu-checklist-' + ck);
        var first = cl.querySelector('input[data-check]');
        first.click();
        var stored = (localStorage.getItem('sufu-checklist-' + ck) || '').indexOf(first.getAttribute('data-check')) !== -1;
        var countTxt = cl.querySelector('.cl-count').textContent;
        first.click();
        var cleared = (localStorage.getItem('sufu-checklist-' + ck) || '').indexOf(first.getAttribute('data-check')) === -1;
        if (prev === null) localStorage.removeItem('sufu-checklist-' + ck); else localStorage.setItem('sufu-checklist-' + ck, prev);
        report('T3 checklist-persist', stored && cleared && /1 \/ /.test(countTxt), countTxt);
      }
      var tb = document.querySelector('table[data-table-key]');
      if (tb) {
        var tk = 'sufu-table-' + tb.getAttribute('data-table-key');
        var prevT = localStorage.getItem(tk);
        var cell = tb.querySelector('td[contenteditable]');
        cell.textContent = '自检甲';
        cell.dispatchEvent(new Event('input', { bubbles: true }));
        window.setTimeout(function () {
          var okSave = (localStorage.getItem(tk) || '').indexOf('自检甲') !== -1;
          cell.textContent = '';
          cell.dispatchEvent(new Event('input', { bubbles: true }));
          window.setTimeout(function () {
            var okClear = (localStorage.getItem(tk) || '').indexOf('自检甲') === -1;
            if (prevT === null) localStorage.removeItem(tk); else localStorage.setItem(tk, prevT);
            report('T4 table-persist', okSave && okClear);
            finish();
          }, 500);
        }, 500);
      } else { finish(); }
      function finish() {
        var fp = document.getElementById('fpCount');
        if (fp) {
          var prevF = localStorage.getItem(FACT_KEY);
          var seed = {};
          REQUIRED.forEach(function (k) { seed[k] = '自检事实 ' + k; });
          window.dispatchEvent(new StorageEvent('storage', { key: FACT_KEY, newValue: JSON.stringify(seed) }));
          var okFacts = fp.textContent === '7 / 7' && document.querySelectorAll('.fact-list .badge.ok').length >= 4;
          window.dispatchEvent(new StorageEvent('storage', { key: FACT_KEY, newValue: prevF }));
          report('T5 facts-live-update', okFacts, fp.textContent);
        }
        var spyLink = document.querySelector('.site-nav a[data-spy][href="#guide"]');
        if (spyLink) {
          var target = document.getElementById('guide');
          window.scrollTo(0, target.getBoundingClientRect().top + window.scrollY - 20);
          window.dispatchEvent(new Event('scroll'));
          window.setTimeout(function () {
            report('T6 scrollspy', spyLink.classList.contains('active'));
            report('T7 reveal', document.querySelectorAll('.reveal:not(.in)').length === 0, 'hidden=' + document.querySelectorAll('.reveal:not(.in)').length);
            emit();
          }, 300);
        } else {
          report('T7 reveal', document.querySelectorAll('.reveal:not(.in)').length === 0, 'hidden=' + document.querySelectorAll('.reveal:not(.in)').length);
          emit();
        }
      }
      function emit() {
        var pre = document.createElement('pre');
        pre.id = 'selftestOut';
        pre.textContent = results.join('\n');
        document.body.appendChild(pre);
        document.title = 'SELFTEST ' + (results.every(function (r) { return r.indexOf('PASS') === 0; }) ? 'ALLPASS' : 'HASFAIL') + ' | ' + document.title;
      }
    }, 600);
  }
})();

/* ---- 云洪式主视觉轮播 ---- */
(function () {
  var slides = document.querySelectorAll('.yh-slide');
  var dots = document.querySelector('.yh-dots');
  if (!slides.length) return;
  var idx = 0, timer = null;
  if (dots) {
    for (var i = 0; i < slides.length; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', '第 ' + (i + 1) + ' 张主视觉');
      b.dataset.i = String(i);
      b.addEventListener('click', function () { show(Number(this.dataset.i)); restart(); });
      dots.appendChild(b);
    }
  }
  function show(n) {
    idx = (n + slides.length) % slides.length;
    for (var j = 0; j < slides.length; j++) {
      slides[j].classList.toggle('on', j === idx);
      if (dots && dots.children[j]) dots.children[j].classList.toggle('on', j === idx);
    }
  }
  function restart() {
    if (timer) clearInterval(timer);
    timer = setInterval(function () { show(idx + 1); }, 5200);
  }
  show(0);
  restart();
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (timer) clearInterval(timer); timer = null; } else { restart(); }
  });
})();
