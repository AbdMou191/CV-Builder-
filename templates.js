/* ==========================================================
   templates.js  —  قوالب السيرة الذاتية
   كل قالب = { id, name, tier, accent, render(data, labels) }
   tier: free | basic | advanced | ultimate
   لإضافة قالب جديد: أضف كائناً جديداً إلى مصفوفة TEMPLATES
   ثم أضف CSS له في style.css بالصنف .tpl-<id>
   ========================================================== */
(function () {
  'use strict';

  /* ---------- أدوات مساعدة ---------- */
  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));

  const list = (s) =>
    String(s || '').split(/[,،\n]/).map((x) => x.trim()).filter(Boolean);

  const LABELS = {
    rtl: { summary: 'نبذة مختصرة', exp: 'الخبرات العملية', edu: 'التعليم',
           skills: 'المهارات', lang: 'اللغات', contact: 'التواصل' },
    ltr: { summary: 'Profile', exp: 'Experience', edu: 'Education',
           skills: 'Skills', lang: 'Languages', contact: 'Contact' }
  };

  const FONTS = {
    cairo: "'Cairo',sans-serif",
    tajawal: "'Tajawal',sans-serif",
    amiri: "'Amiri',serif",
    inter: "'Inter','Cairo',sans-serif",
    playfair: "'Playfair Display','Amiri',serif"
  };

  const contacts = (p) => [p.email, p.phone, p.location, p.website].filter(Boolean);
  const ctSpans = (p) => contacts(p).map((c) => `<span>${esc(c)}</span>`).join('');
  const ctLines = (p) => contacts(p).map((c) => `<div class="ci">${esc(c)}</div>`).join('');
  const photo = (p) => (p.photo ? `<img class="ph" src="${p.photo}" alt="">` : '');
  const chips = (s) => {
    const l = list(s);
    return l.length ? `<div class="chips">${l.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : '';
  };
  const bullets = (t) => {
    const l = String(t || '').split('\n').map((x) => x.trim()).filter(Boolean);
    return l.length
      ? `<ul class="bul">${l.map((x) => `<li>${esc(x.replace(/^[-•*]\s*/, ''))}</li>`).join('')}</ul>` : '';
  };
  const expItems = (d) => {
    const h = (d.experience || []).filter((e) => e.role || e.company).map((e) =>
      `<div class="item" data-cv-item data-cv-item-type="experience"><div class="item-h"><b>${esc(e.role)}</b><span class="date">${esc(e.period)}</span></div>` +
      `<div class="sub">${esc(e.company)}</div>${bullets(e.desc)}</div>`).join('');
    return h ? `<div class="exp">${h}</div>` : '';
  };
  const eduItems = (d) => (d.education || []).filter((e) => e.degree || e.school).map((e) =>
    `<div class="item" data-cv-item data-cv-item-type="education"><div class="item-h"><b>${esc(e.degree)}</b><span class="date">${esc(e.period)}</span></div>` +
    `<div class="sub">${esc(e.school)}</div></div>`).join('');
  const sum = (d) => (d.personal.summary ? `<p>${esc(d.personal.summary)}</p>` : '');
  const sec = (title, body) =>
  body ? `<section class="sec" data-cv-section>
    <h3>${title}</h3>
    <div class="sb">${body}</div>
  </section>` : '';

  /* ---------- القوالب ---------- */
  const TEMPLATES = [
    /* ===== مجانية (3) ===== */
    { id: 'classic', name: 'Classic Clean', tier: 'free', accent: '#2563eb',
      render: (d, T) => { const p = d.personal; return `
        <header class="hd"><div><h1>${esc(p.name)}</h1><div class="ttl">${esc(p.title)}</div></div>${photo(p)}</header>
        <div class="ct">${ctSpans(p)}</div>
        ${sec(T.summary, sum(d))}${sec(T.exp, expItems(d))}${sec(T.edu, eduItems(d))}
        ${sec(T.skills, chips(d.skills))}${sec(T.lang, chips(d.languages))}`; } },

    { id: 'modern', name: 'Modern Side', tier: 'free', accent: '#0f766e',
      render: (d, T) => { const p = d.personal; return `
        <aside class="side" data-cv-lane="side">${photo(p)}${sec(T.contact, ctLines(p))}${sec(T.skills, chips(d.skills))}${sec(T.lang, chips(d.languages))}</aside>
        <div class="main" data-cv-lane="main"><h1>${esc(p.name)}</h1><div class="ttl">${esc(p.title)}</div>
        ${sec(T.summary, sum(d))}${sec(T.exp, expItems(d))}${sec(T.edu, eduItems(d))}</div>`; } },

    { id: 'minimal', name: 'Minimal Line', tier: 'free', accent: '#111827',
      render: (d, T) => { const p = d.personal; return `
        <header class="hd">${photo(p)}<h1>${esc(p.name)}</h1><div class="ttl">${esc(p.title)}</div>
        <div class="ct">${ctSpans(p)}</div></header>
        ${sec(T.summary, sum(d))}${sec(T.exp, expItems(d))}${sec(T.edu, eduItems(d))}
        ${sec(T.skills, chips(d.skills))}${sec(T.lang, chips(d.languages))}`; } },

    /* ===== Basic Pro (2) ===== */
    { id: 'executive', name: 'Executive Banner', tier: 'basic', accent: '#1e3a8a',
      render: (d, T) => { const p = d.personal; return `
        <header class="banner"><div><h1>${esc(p.name)}</h1><div class="ttl">${esc(p.title)}</div></div>${photo(p)}</header>
        <div class="ct">${ctSpans(p)}</div>
        <div class="cols">
  <div data-cv-lane="main">${sec(T.summary, sum(d))}${sec(T.exp, expItems(d))}</div>
  <div data-cv-lane="side">${sec(T.edu, eduItems(d))}${sec(T.skills, chips(d.skills))}${sec(T.lang, chips(d.languages))}</div>
</div>`; } },

    { id: 'creative', name: 'Creative Pills', tier: 'basic', accent: '#7c3aed',
      render: (d, T) => { const p = d.personal; return `
        <div class="main" data-cv-lane="main"><h1>${esc(p.name)}</h1><div class="ttl">${esc(p.title)}</div>
        ${sec(T.summary, sum(d))}${sec(T.exp, expItems(d))}${sec(T.edu, eduItems(d))}</div>
        <aside class="side" data-cv-lane="side">${photo(p)}${sec(T.contact, ctLines(p))}${sec(T.skills, chips(d.skills))}${sec(T.lang, chips(d.languages))}</aside>`; } },

    /* ===== Advanced Pro — فاخرة (2) ===== */
    { id: 'goldlux', name: 'Gold Luxe', tier: 'advanced', accent: '#c9a24b',
      render: (d, T) => { const p = d.personal; return `
        <aside class="side" data-cv-lane="side">${photo(p)}${sec(T.contact, ctLines(p))}${sec(T.skills, chips(d.skills))}${sec(T.lang, chips(d.languages))}</aside>
        <div class="main" data-cv-lane="main"><h1>${esc(p.name)}</h1><div class="ttl">${esc(p.title)}</div>
        ${sec(T.summary, sum(d))}${sec(T.exp, expItems(d))}${sec(T.edu, eduItems(d))}</div>`; } },

    { id: 'noir', name: 'Noir Timeline', tier: 'advanced', accent: '#d4af37',
      render: (d, T) => { const p = d.personal; return `
        <header class="top"><div><h1>${esc(p.name)}</h1><div class="ttl">${esc(p.title)}</div></div>${photo(p)}</header>
        <div class="ct">${ctSpans(p)}</div>
        <div class="body">
  <div data-cv-lane="main">${sec(T.summary, sum(d))}${sec(T.exp, expItems(d))}</div>
  <div class="aside" data-cv-lane="side">${sec(T.edu, eduItems(d))}${sec(T.skills, chips(d.skills))}${sec(T.lang, chips(d.languages))}</div>
</div>`; } },

    /* ===== Ultimate — حصرية (2) ===== */
    { id: 'royal', name: 'Royal Frame', tier: 'ultimate', accent: '#b8913a',
      render: (d, T) => { const p = d.personal; return `
        <div class="frame"><header class="hd">${photo(p)}<h1>${esc(p.name)}</h1><div class="ttl">${esc(p.title)}</div>
        <div class="ct">${ctSpans(p)}</div></header>
        <div class="cols">
  <div data-cv-lane="main">${sec(T.summary, sum(d))}${sec(T.exp, expItems(d))}</div>
  <div data-cv-lane="side">${sec(T.edu, eduItems(d))}${sec(T.skills, chips(d.skills))}${sec(T.lang, chips(d.languages))}</div>
</div>`; } },

    { id: 'platinum', name: 'Platinum Edge', tier: 'ultimate', accent: '#0d9488',
      render: (d, T) => { const p = d.personal; return `
        <header class="hero"><div><h1>${esc(p.name)}</h1><div class="ttl">${esc(p.title)}</div>
        <div class="ct">${ctSpans(p)}</div></div>${photo(p)}</header>
        <div class="body">
  <div data-cv-lane="main">${sec(T.summary, sum(d))}${sec(T.exp, expItems(d))}</div>
  <div class="aside" data-cv-lane="side">${sec(T.edu, eduItems(d))}${sec(T.skills, chips(d.skills))}${sec(T.lang, chips(d.languages))}</div>
</div>`; } }
  ];

  /* ---------- بيانات تجريبية للمعاينة والصور المصغّرة ---------- */
  const SAMPLE_AR = {
    personal: { name: 'سارة أحمد', title: 'مطوّرة واجهات أمامية', email: 'sara@example.com',
      phone: '+213 555 00 00 00', location: 'الجزائر العاصمة', website: 'sara.dev', photo: '',
      summary: 'مطوّرة واجهات بخبرة 5 سنوات في بناء تطبيقات ويب سريعة ومتجاوبة مع تركيز على تجربة المستخدم.' },
    experience: [
      { role: 'مطوّرة واجهات أولى', company: 'شركة تقنية', period: '2022 - الآن',
        desc: 'قدت فريقاً من 4 مطورين\nحسّنت سرعة التحميل بنسبة 40%\nبنيت نظام تصميم موحّد' },
      { role: 'مطوّرة ويب', company: 'استوديو رقمي', period: '2019 - 2022',
        desc: 'طوّرت أكثر من 15 موقعاً متجاوباً\nتعاونت مع فرق التصميم والمنتج' }
    ],
    education: [{ degree: 'ليسانس في الإعلام الآلي', school: 'جامعة الجزائر', period: '2015 - 2018' }],
    skills: 'JavaScript, React, CSS, Tailwind, Git, Figma',
    languages: 'العربية، الإنجليزية، الفرنسية'
  };
  const SAMPLE_EN = {
    personal: { name: 'Sara Ahmed', title: 'Front-End Developer', email: 'sara@example.com',
      phone: '+213 555 00 00 00', location: 'Algiers, DZ', website: 'sara.dev', photo: '',
      summary: 'Front-end developer with 5 years of experience building fast, responsive web apps with a strong focus on UX.' },
    experience: [
      { role: 'Senior Front-End Developer', company: 'Tech Company', period: '2022 - Present',
        desc: 'Led a team of 4 developers\nImproved load time by 40%\nBuilt a unified design system' },
      { role: 'Web Developer', company: 'Digital Studio', period: '2019 - 2022',
        desc: 'Shipped 15+ responsive websites\nCollaborated with design and product teams' }
    ],
    education: [{ degree: 'BSc in Computer Science', school: 'University of Algiers', period: '2015 - 2018' }],
    skills: 'JavaScript, React, CSS, Tailwind, Git, Figma',
    languages: 'Arabic, English, French'
  };

  /* ---------- الدالة الرئيسية ---------- */
  function renderCV(data, opt) {
    opt = opt || {};
    const t = TEMPLATES.find((x) => x.id === opt.tpl) || TEMPLATES[0];
    const dir = opt.dir === 'ltr' ? 'ltr' : 'rtl';
    const accent = /^#[0-9a-f]{6}$/i.test(opt.accent || '') ? opt.accent : t.accent;
    const ff = opt.font && FONTS[opt.font] ? `--ff:${FONTS[opt.font]};` : '';
    
    const lane = ['classic', 'minimal'].includes(t.id)
  ? ' data-cv-lane="main"'
  : '';
  return `<div class="cv tpl-${t.id}"${lane} dir="${dir}" style="--accent:${accent};${ff}">${t.render(data, LABELS[dir])}</div>`;
  }

  window.CVT = { TEMPLATES, FONTS, renderCV, esc, list, SAMPLE_AR, SAMPLE_EN };
})();
