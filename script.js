/* ==========================================================
   script.js — منطق التطبيق
   1) الخطط والصلاحيات   2) نظام الإعلانات   3) الحفظ المحلي
   4) النموذج والمعاينة   5) التصدير   6) الذكاء الاصطناعي
   ========================================================== */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = CVT.esc;

  /* ---------------------------------------------------------
     1) الخطط والصلاحيات
     rank: المستوى الرقمي — القالب متاح إذا rank الخطة >= rank القالب
     --------------------------------------------------------- */
  const PLANS = {
    free: { rank: 0, name: 'المجانية', price: '0$', ads: true, formats: ['pdf'], custom: false, ai: false,
      features: ['3 قوالب نظيفة واحترافية', 'تصدير PDF (طباعة)', '📺 إعلان قبل كل إنشاء/تحميل'] },
    basic: { rank: 1, name: 'Basic Pro', price: '4.99$', ads: false, formats: ['pdf', 'json'], custom: false, ai: false,
      features: ['5 قوالب (تشمل قوالب احترافية إضافية)', 'بدون إعلانات', 'تصدير PDF + JSON'] },
    advanced: { rank: 2, name: 'Advanced Pro', price: '9.99$', ads: false, formats: ['pdf', 'json', 'html', 'png', 'txt'], custom: true, ai: false,
      features: ['7 قوالب تشمل Luxury الفاخرة', 'تصدير PDF · HTML · PNG · TXT · JSON', 'تخصيص الألوان والخطوط', 'بدون إعلانات'] },
    ultimate: { rank: 3, name: 'Ultimate', price: '19.99$', ads: false, formats: ['pdf', 'json', 'html', 'png', 'txt'], custom: true, ai: true,
      features: ['كل القوالب (9) بما فيها الحصرية', '✨ مساعد الذكاء الاصطناعي لتحسين النصوص', 'كل ميزات Advanced Pro'] }
  };
  const FORMATS = { pdf: '📄 PDF / طباعة', json: '🧩 JSON (بيانات قابلة للاستيراد)', html: '🌐 HTML مستقل', png: '🖼 صورة PNG', txt: '📝 نص TXT' };

  /* ---------------------------------------------------------
     3) التخزين المحلي (LocalStorage)
     --------------------------------------------------------- */
  const K = { data: 'cvb_data_v1', plan: 'cvb_plan_v1', opt: 'cvb_opt_v1' };
  const store = {
    get(k, fallback) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast('تعذّر الحفظ: مساحة التخزين ممتلئة'); return false; } }
  };
  const emptyData = () => ({
    personal: { name: '', title: '', email: '', phone: '', location: '', website: '', summary: '', photo: '' },
    experience: [{ role: '', company: '', period: '', desc: '' }],
    education: [{ degree: '', school: '', period: '' }],
    skills: '', languages: ''
  });

  const state = {
    data: Object.assign(emptyData(), store.get(K.data, {})),
    plan: store.get(K.plan, 'free'),
    opt: Object.assign({ tpl: 'classic', dir: 'rtl', accent: '', font: '' }, store.get(K.opt, {}))
  };
  if (!PLANS[state.plan]) state.plan = 'free';
  state.data.personal = Object.assign(emptyData().personal, state.data.personal);
  if (!Array.isArray(state.data.experience) || !state.data.experience.length) state.data.experience = emptyData().experience;
  if (!Array.isArray(state.data.education) || !state.data.education.length) state.data.education = emptyData().education;

  const isEmpty = (d) => !d.personal.name && !d.personal.title && !d.personal.summary &&
    !d.experience.some((e) => e.role || e.company) && !d.education.some((e) => e.degree || e.school);

  let tSave, tPrev;
  function saveNow() { store.set(K.data, state.data); store.set(K.opt, state.opt); }
  function changed() {
    clearTimeout(tSave); tSave = setTimeout(saveNow, 300);
    clearTimeout(tPrev); tPrev = setTimeout(renderPreview, 120);
  }
  // حفظ فوري عند مغادرة الصفحة / الذهاب لتطبيق آخر (مثلاً بسبب الإعلان)
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
  window.addEventListener('pagehide', saveNow);

  /* ---------------------------------------------------------
     أدوات الواجهة
     --------------------------------------------------------- */
  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600);
  }
  const openModal = (id) => $('#' + id).classList.add('open');
  const closeModal = (id) => $('#' + id).classList.remove('open');
  $$('.modal:not(.ad-modal)').forEach((m) => m.addEventListener('click', (e) => {
    if (e.target === m || e.target.hasAttribute('data-close')) m.classList.remove('open');
  }));

  function setTab(t) {
    $('#app').dataset.tab = t;
    $$('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === t));
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => { fitPreview(); fitThumbs(); });
  }
  $$('.tab').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
  $('#go-preview').addEventListener('click', () => setTab('preview'));

  /* ---------------------------------------------------------
     4) النموذج
     --------------------------------------------------------- */
  function fillForm() {
    $$('[data-p]').forEach((el) => { el.value = state.data.personal[el.dataset.p] || ''; });
    $$('[data-r]').forEach((el) => { el.value = state.data[el.dataset.r] || ''; });
    renderLists(); renderPhoto();
  }

  function renderLists() {
    $('#exp-list').innerHTML = state.data.experience.map((e, i) => `
      <div class="card item-card" data-list="experience" data-i="${i}">
        <div class="row-between"><b>خبرة ${i + 1}</b><button class="x" type="button" data-del="experience" data-i="${i}">حذف</button></div>
        <label class="lbl">المسمى الوظيفي<input class="inp" data-k="role" value="${esc(e.role)}"></label>
        <div class="grid2">
          <label class="lbl">الشركة<input class="inp" data-k="company" value="${esc(e.company)}"></label>
          <label class="lbl">الفترة<input class="inp" data-k="period" value="${esc(e.period)}" placeholder="2021 - 2024"></label>
        </div>
        <label class="lbl">الوصف (سطر لكل إنجاز)<textarea class="inp" data-k="desc">${esc(e.desc)}</textarea></label>
        <button class="btn btn-ai" type="button" data-ai="desc">✨ تحسين الصياغة</button>
      </div>`).join('');
    $('#edu-list').innerHTML = state.data.education.map((e, i) => `
      <div class="card item-card" data-list="education" data-i="${i}">
        <div class="row-between"><b>مؤهل ${i + 1}</b><button class="x" type="button" data-del="education" data-i="${i}">حذف</button></div>
        <label class="lbl">الشهادة / التخصص<input class="inp" data-k="degree" value="${esc(e.degree)}"></label>
        <div class="grid2">
          <label class="lbl">المؤسسة<input class="inp" data-k="school" value="${esc(e.school)}"></label>
          <label class="lbl">الفترة<input class="inp" data-k="period" value="${esc(e.period)}"></label>
        </div>
      </div>`).join('');
  }

  function renderPhoto() {
    const p = state.data.personal.photo;
    $('#photo-pv').style.backgroundImage = p ? `url(${p})` : '';
    $('#photo-rm').hidden = !p;
  }

  $('#panel-form').addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.p) state.data.personal[t.dataset.p] = t.value;
    else if (t.dataset.r) state.data[t.dataset.r] = t.value;
    else if (t.dataset.k) {
      const c = t.closest('[data-list]');
      state.data[c.dataset.list][+c.dataset.i][t.dataset.k] = t.value;
    } else return;
    changed();
  });

  $('#panel-form').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.add) {
      state.data[b.dataset.add].push(b.dataset.add === 'experience'
        ? { role: '', company: '', period: '', desc: '' } : { degree: '', school: '', period: '' });
      renderLists(); changed();
    } else if (b.dataset.del) {
      const arr = state.data[b.dataset.del]; arr.splice(+b.dataset.i, 1);
      if (!arr.length) arr.push(b.dataset.del === 'experience' ? { role: '', company: '', period: '', desc: '' } : { degree: '', school: '', period: '' });
      renderLists(); changed();
    } else if (b.dataset.ai) runAI(b);
  });

  // الصورة الشخصية (تُصغَّر لتوفير مساحة التخزين)
  $('#photo-in').addEventListener('change', (e) => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, 360 / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        state.data.personal.photo = c.toDataURL('image/jpeg', 0.82);
        renderPhoto(); changed();
      };
      img.src = r.result;
    };
    r.readAsDataURL(f); e.target.value = '';
  });
  $('#photo-rm').addEventListener('click', () => { state.data.personal.photo = ''; renderPhoto(); changed(); });
  $('#clear-all').addEventListener('click', () => {
    if (confirm('سيتم مسح كل البيانات المدخلة. هل أنت متأكد؟')) { state.data = emptyData(); fillForm(); saveNow(); renderPreview(); toast('تم المسح'); }
  });

  /* ---------------------------------------------------------
     القوالب والمعاينة
     --------------------------------------------------------- */
  const TIER_TITLES = { free: '🆓 مجانية', basic: '⭐ Basic Pro', advanced: '👑 Advanced Pro — فاخرة', ultimate: '💎 Ultimate — حصرية' };

  function renderTemplates() {
    const rank = PLANS[state.plan].rank;
    const sample = state.opt.dir === 'rtl' ? CVT.SAMPLE_AR : CVT.SAMPLE_EN;
    $('#tpl-groups').innerHTML = Object.keys(PLANS).map((tier) => {
      const items = CVT.TEMPLATES.filter((t) => t.tier === tier);
      return `<div class="tier-h">${TIER_TITLES[tier]}</div><div class="tgrid">` + items.map((t) => {
        const locked = rank < PLANS[t.tier].rank;
        return `<div class="tcard ${t.id === state.opt.tpl ? 'sel' : ''} ${locked ? 'lock' : ''}" data-tpl="${t.id}">
          ${locked ? '<span class="lock-ico">🔒</span>' : ''}
          <div class="thumb">${CVT.renderCV(sample, { tpl: t.id, dir: state.opt.dir })}</div>
          <div class="nm">${t.name}</div></div>`;
      }).join('') + '</div>';
    }).join('');
    fitThumbs();
  }
  $('#tpl-groups').addEventListener('click', (e) => {
    const c = e.target.closest('[data-tpl]'); if (!c) return;
    const t = CVT.TEMPLATES.find((x) => x.id === c.dataset.tpl);
    if (PLANS[state.plan].rank < PLANS[t.tier].rank) {
      toast('🔒 هذا القالب ضمن خطة ' + PLANS[t.tier].name); openPricing(t.tier); return;
    }
    state.opt.tpl = t.id; state.opt.accent = '';
    saveNow(); syncOpts(); renderTemplates(); renderPreview(); toast('تم اختيار القالب ✓'); setTab('preview');
  });

  function fitThumbs() {
    $$('.thumb').forEach((th) => {
      const cv = th.firstElementChild; if (!cv || !th.clientWidth) return;
      cv.style.transform = `scale(${th.clientWidth / cv.offsetWidth})`;
    });
  }
  function fitPreview() {
    const wrap = $('#pv-wrap'), stage = $('#pv-stage');
    if (!wrap.clientWidth || !stage.firstElementChild) return;
      const page = stage.querySelector('.preview-page');
      const s = Math.min(1, wrap.clientWidth / page.offsetWidth);
      stage.style.transform = `scale(${s})`;
      wrap.style.height = stage.offsetHeight * s + 'px';
  }
  function renderPreview() {
    const empty = isEmpty(state.data);
    const data = empty ? (state.opt.dir === 'rtl' ? CVT.SAMPLE_AR : CVT.SAMPLE_EN) : state.data;
    $('#pv-stage').innerHTML = `<div class="preview-page">${CVT.renderCV(data, state.opt)}</div>`;
    $('#sample-note').hidden = !empty;
    fitPreview();
  }
  window.addEventListener('resize', () => { fitPreview(); fitThumbs(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fitPreview(); fitThumbs(); });

  // خيارات التخصيص
  function syncOpts() {
    const t = CVT.TEMPLATES.find((x) => x.id === state.opt.tpl) || CVT.TEMPLATES[0];
    $('#opt-dir').value = state.opt.dir;
    $('#opt-font').value = state.opt.font || '';
    $('#opt-accent').value = state.opt.accent || t.accent;
    const custom = PLANS[state.plan].custom;
    ['#lk-font', '#lk-color'].forEach((s) => $(s).classList.toggle('locked', !custom));
    $('#opt-font').disabled = !custom; $('#opt-accent').disabled = !custom;
  }
  $('#opt-dir').addEventListener('change', (e) => { state.opt.dir = e.target.value; saveNow(); renderTemplates(); renderPreview(); });
  $('#opt-font').addEventListener('change', (e) => { state.opt.font = e.target.value; saveNow(); renderPreview(); });
  $('#opt-accent').addEventListener('input', (e) => { state.opt.accent = e.target.value; saveNow(); renderPreview(); });
  $('#reset-accent').addEventListener('click', () => { state.opt.accent = ''; state.opt.font = ''; saveNow(); syncOpts(); renderPreview(); });
  ['#lk-font', '#lk-color'].forEach((s) => $(s).addEventListener('click', () => {
    if (!PLANS[state.plan].custom) { toast('🔒 تخصيص الألوان والخطوط ضمن Advanced Pro وما فوق'); openPricing('advanced'); }
  }));

  /* ---------------------------------------------------------
     الخطط والاشتراك
     ملاحظة: هنا التفعيل "محاكاة" محلية. في الإنتاج: اربط زر الاختيار
     بنظام دفع (Stripe / Paddle / ...) وتحقق من الاشتراك من الخادم،
     ولا تعتمد على LocalStorage لأنه قابل للتعديل من المستخدم.
     --------------------------------------------------------- */
  function openPricing(highlight) {
    $('#pricing-list').innerHTML = Object.keys(PLANS).map((id) => {
      const p = PLANS[id], cur = id === state.plan;
      return `<div class="plan ${cur ? 'cur' : ''} ${id === highlight ? 'hl' : ''}">
        <div class="plan-h"><b>${p.name}</b><span class="price">${p.price}<small> /شهر</small></span></div>
        <ul>${p.features.map((f) => `<li>✓ ${f}</li>`).join('')}</ul>
        <button class="btn ${cur ? 'btn-ghost' : 'btn-primary'} btn-block" data-plan="${id}" ${cur ? 'disabled' : ''}>${cur ? 'خطتك الحالية' : 'اختيار الخطة'}</button></div>`;
    }).join('');
    openModal('pricing-modal');
  }
  $('#pricing-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-plan]'); if (!b) return;
    setPlan(b.dataset.plan);
    closeModal('pricing-modal'); toast('تم تفعيل خطة ' + PLANS[state.plan].name + ' (محاكاة) ✓');
  });
  function setPlan(id) {
    state.plan = id; store.set(K.plan, id);
    const t = CVT.TEMPLATES.find((x) => x.id === state.opt.tpl);
    if (!t || PLANS[id].rank < PLANS[t.tier].rank) state.opt.tpl = 'classic';
    if (!PLANS[id].custom) { state.opt.accent = ''; state.opt.font = ''; }
    saveNow(); updatePlanUI(); renderTemplates(); renderPreview();
  }
  function updatePlanUI() {
    const p = PLANS[state.plan];
    const b = $('#plan-badge'); b.textContent = 'الخطة: ' + p.name; b.classList.toggle('paid', state.plan !== 'free');
    $('#ad-hint').hidden = !p.ads;
    syncOpts();
  }
  $('#plan-badge').addEventListener('click', () => openPricing());
  $('#ad-upgrade').addEventListener('click', () => { closeModal('ad-modal'); clearInterval(adTimer); openPricing('basic'); });

  /* ---------------------------------------------------------
     2) نظام الإعلانات (الخطة المجانية)
     gate(callback): إن كانت الخطة تحتوي إعلانات يُعرض إعلان أولاً،
     وبعد انتهاء العدّ والضغط على «متابعة» يُنفَّذ callback (التحميل).
     --------------------------------------------------------- */
  const AD = {
    onds: 5,
    creatives: [
      { t: 'تطبيق اللغات السريع', d: 'تعلّم الإنجليزية في 15 دقيقة يومياً', c: 'linear-gradient(135deg,#0ea5e9,#6366f1)' },
      { t: 'متجر الإلكترونيات', d: 'خصم 30% على سماعات البلوتوث', c: 'linear-gradient(135deg,#f97316,#ef4444)' },
      { t: 'دورة البرمجة الشاملة', d: 'ابدأ مسارك المهني كمطوّر ويب', c: 'linear-gradient(135deg,#10b981,#0f766e)' }
    ]
  };
  let adTimer = null, adIdx = 0;

  function showAd(done) {
    saveNow();                                   // نضمن حفظ البيانات قبل الإعلان
    clearInterval(adTimer);
    const c = AD.creatives[adIdx++ % AD.creatives.length];
    $('#ad-creative').style.background = c.c;
    $('#ad-creative').innerHTML = `<h3>${c.t}</h3><p>${c.d}</p><p style="font-size:12px;opacity:.7">(إعلان تجريبي)</p>`;
    const btn = $('#ad-close'), bar = $('#ad-bar');
    let n = AD.seconds;
    btn.disabled = true; btn.textContent = `انتظر ${n}…`;
    bar.style.transition = 'none'; bar.style.width = '0';
    openModal('ad-modal');
    requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = `width ${AD.seconds}s linear`; bar.style.width = '100%'; }));
    adTimer = setInterval(() => {
      n--;
      if (n > 0) { btn.textContent = `انتظر ${n}…`; return; }
      clearInterval(adTimer); btn.disabled = false; btn.textContent = 'إغلاق ✕ ومتابعة التحميل';
    }, 1000);
    btn.onclick = () => { if (btn.disabled) return; closeModal('ad-modal'); done(); };

    /* لربط إعلان حقيقي لاحقاً: استبدل محتوى هذه الدالة باستدعاء مزوّد الإعلانات،
       مثلاً Google Ad Manager / AdSense (H5 Games Ads: adBreak({type:'next', afterAd: done}))
       أو شبكة إعلانات أخرى تدعم الويب، ثم استدعِ done() عند انتهاء الإعلان. */
  }
  const gate = (done) => (PLANS[state.plan].ads ? showAd(done) : done());

  /* ---------------------------------------------------------
     5) التصدير
     --------------------------------------------------------- */
  $('#open-export').addEventListener('click', () => {
    if (isEmpty(state.data)) { toast('أدخل بياناتك أولاً ثم ارجع للتحميل'); setTab('form'); return; }
    const p = PLANS[state.plan];
    $('#export-list').innerHTML = Object.keys(FORMATS).map((f) => {
      const ok = p.formats.includes(f);
      return `<button class="fmt ${ok ? '' : 'locked'}" data-fmt="${f}"><span>${FORMATS[f]}</span><span>${ok ? '›' : '🔒'}</span></button>`;
    }).join('');
    $('#export-note').textContent = p.ads ? '📺 سيظهر إعلان قصير قبل بدء التحميل (الخطة المجانية).' : 'بدون إعلانات ✓';
    openModal('export-modal');
  });
  $('#export-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-fmt]'); if (!b) return;
    const f = b.dataset.fmt;
    if (!PLANS[state.plan].formats.includes(f)) { toast('🔒 هذه الصيغة غير متاحة في خطتك'); closeModal('export-modal'); openPricing(f === 'json' ? 'basic' : 'advanced'); return; }
    closeModal('export-modal');
    gate(() => runExport(f));
  });

  const cvHtml = () => CVT.renderCV(state.data, state.opt);
  const fileBase = () => (state.data.personal.name || 'cv').trim().replace(/[^\p{L}\p{N}]+/gu, '_') || 'cv';

  function download(name, content, type) {
    const blob = content instanceof Blob ? content : new Blob([content], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  function runExport(fmt) {
    const base = fileBase();
    if (fmt === 'pdf') {
      $('#print-area').innerHTML = cvHtml();
      const go = () => setTimeout(() => window.print(), 150);   // اختر «حفظ كـ PDF» من نافذة الطباعة
      (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(go);
      toast('اختر «حفظ كملف PDF» من نافذة الطباعة');
    } else if (fmt === 'json') {
      download(base + '.json', JSON.stringify({ data: state.data, opt: state.opt }, null, 2), 'application/json');
    } else if (fmt === 'txt') {
      download(base + '.txt', toText(), 'text/plain;charset=utf-8');
    } else if (fmt === 'html') {
      buildStandaloneHtml().then((h) => download(base + '.html', h, 'text/html;charset=utf-8'));
    } else if (fmt === 'png') {
      exportPng(base);
    }
  }

  function toText() {
    const d = state.data, p = d.personal, L = [];
    L.push(p.name, p.title, [p.email, p.phone, p.location, p.website].filter(Boolean).join(' | '), '');
    if (p.summary) L.push(p.summary, '');
    d.experience.filter((e) => e.role || e.company).forEach((e) => { L.push(`${e.role} — ${e.company} (${e.period})`); String(e.desc || '').split('\n').filter(Boolean).forEach((x) => L.push('  • ' + x)); L.push(''); });
    d.education.filter((e) => e.degree || e.school).forEach((e) => L.push(`${e.degree} — ${e.school} (${e.period})`));
    L.push('', 'Skills: ' + CVT.list(d.skills).join(', '), 'Languages: ' + CVT.list(d.languages).join(', '));
    return L.join('\n');
  }

  async function buildStandaloneHtml() {
    let css = '';
    try { css = await (await fetch('style.css')).text(); } catch (e) { /* يعمل بدون CSS إن فشل الجلب */ }
    const dir = state.opt.dir;
    return `<!DOCTYPE html><html lang="${dir === 'rtl' ? 'ar' : 'en'}" dir="${dir}"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(state.data.personal.name)} — CV</title>
<link href="https://fonts.googleapis.com/css2?family=Amiri&family=Cairo:wght@400;700;800&family=Inter&family=Playfair+Display:wght@500;700&family=Tajawal&display=swap" rel="stylesheet">
<style>${css}\nbody{background:#e5e7eb;padding:0}.cv{margin:0 auto}@media print{body{background:#fff}}</style></head>
<body><div id="print-area" style="display:block">${cvHtml()}</div></body></html>`;
  }

  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  async function exportPng(base) {
    toast('جاري إنشاء الصورة…');
    const stage = document.createElement('div');
    stage.style.cssText = 'position:fixed;left:-10000px;top:0;direction:ltr';
    stage.innerHTML = cvHtml(); document.body.appendChild(stage);
    try {
      if (!window.html2canvas) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
      const canvas = await window.html2canvas(stage.firstElementChild, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
      canvas.toBlob((b) => download(base + '.png', b, 'image/png'), 'image/png');
    } catch (e) { toast('تعذّر إنشاء الصورة (تحقق من الإنترنت)'); }
    finally { stage.remove(); }
  }

  /* ---------------------------------------------------------
     6) الذكاء الاصطناعي (خطة Ultimate)
     - بدون خادم: مُحسِّن نصوص محلي بسيط (استبدال أفعال ضعيفة بأفعال قوية).
     - لجودة حقيقية: ضع رابط خادمك في AI.endpoint، وهو يستدعي نموذج LLM.
       لا تضع مفتاح API داخل ملف JavaScript أبداً (سيكون مكشوفاً لكل زائر).
       المتوقع من الخادم: POST {text, kind, lang}  →  {text: "..."}
     --------------------------------------------------------- */
  const AI = { endpoint: '' };
  const AR_MAP = [[/كنت مسؤولا?[ًا]? عن/g, 'قُدتُ'], [/عملت على/g, 'أنجزتُ'], [/ساعدت في/g, 'أسهمتُ في'], [/قمت بإدارة/g, 'أدرتُ'],
    [/قمت بتطوير/g, 'طوّرتُ'], [/قمت بـ?/g, 'نفّذتُ '], [/شاركت في/g, 'ساهمتُ في']];
  const EN_MAP = [[/\bresponsible for\b/gi, 'Led'], [/\bworked on\b/gi, 'Delivered'], [/\bhelped( to)?\b/gi, 'Supported'], [/\bin charge of\b/gi, 'Managed'], [/\bdid\b/gi, 'Executed']];

  function localImprove(text, kind) {
    let lines = String(text).split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
    lines = lines.map((l) => {
      AR_MAP.concat(EN_MAP).forEach(([re, to]) => { l = l.replace(re, to); });
      l = l.replace(/^[-•*]\s*/, '').replace(/\s+/g, ' ').trim();
      return l.charAt(0).toUpperCase() + l.slice(1);
    });
    if (kind === 'summary') { let s = lines.join(' '); if (!/[.!؟?]$/.test(s)) s += '.'; return s; }
    return lines.map((l) => l.replace(/[.،,]$/, '')).join('\n');
  }
  async function aiImprove(text, kind) {
    if (!AI.endpoint) return localImprove(text, kind);
    const r = await fetch(AI.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, kind, lang: state.opt.dir === 'rtl' ? 'ar' : 'en' }) });
    if (!r.ok) throw new Error('AI error');
    return (await r.json()).text;
  }
  async function runAI(btn) {
    if (!PLANS[state.plan].ai) { toast('🔒 ميزات الذكاء الاصطناعي ضمن خطة Ultimate'); openPricing('ultimate'); return; }
    const kind = btn.dataset.ai;
    const ta = kind === 'summary' ? $('[data-p=summary]') : btn.closest('[data-list]').querySelector('[data-k=desc]');
    if (!ta.value.trim()) { toast('اكتب نصاً أولاً ثم اضغط تحسين'); return; }
    const old = btn.textContent; btn.disabled = true; btn.textContent = '⏳ جاري التحسين…';
    try {
      ta.value = await aiImprove(ta.value, kind);
      ta.dispatchEvent(new Event('input', { bubbles: true }));   // يحدّث الحالة والمعاينة
      toast('✨ تم تحسين النص');
    } catch (e) { toast('فشل التحسين، حاول لاحقاً'); }
    finally { btn.disabled = false; btn.textContent = old; }
  }

  /* ---------------------------------------------------------
     تشغيل أولي
     --------------------------------------------------------- */
  (function init() {
    const t = CVT.TEMPLATES.find((x) => x.id === state.opt.tpl);
    if (!t || PLANS[state.plan].rank < PLANS[t.tier].rank) state.opt.tpl = 'classic';
    fillForm(); updatePlanUI(); renderTemplates(); renderPreview();
  })();
})();
