(() => {
'use strict';
const S = window.SUPABASE || {};
const base = (S.url || '').replace(/\/+$/, '');
const $ = id => document.getElementById(id);
const clone = v => JSON.parse(JSON.stringify(v));

// بناء العناصر: النصوص دايماً textContent عشان بيانات الزوار ماتتنفذش ككود
function h(tag, props, ...kids) {
    const n = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
        if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
        else if (k in n && k !== 'list') n[k] = v;
        else n.setAttribute(k, v);
    });
    n.append(...kids.flat().filter(x => x != null && x !== false));
    return n;
}
let toastTimer;
function toast(text) {
    $('toast').textContent = text; $('toast').hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 4000);
}

/* ---------- الاتصال بـ Supabase ---------- */
let session = null;
try { session = JSON.parse(localStorage.getItem('etqan-admin')); } catch (e) { /* ignore */ }
function setSession(s) {
    session = s;
    try { s ? localStorage.setItem('etqan-admin', JSON.stringify(s)) : localStorage.removeItem('etqan-admin'); } catch (e) { /* ignore */ }
}
async function auth(grant, body) {
    const r = await fetch(`${base}/auth/v1/token?grant_type=${grant}`, { method: 'POST', headers: { apikey: S.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('auth');
    setSession(await r.json());
}
async function api(path, opts = {}, retry = true) {
    const r = await fetch(base + path, { ...opts, headers: { apikey: S.anonKey, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json', ...opts.headers } });
    if (r.status === 401 && retry) {
        try { await auth('refresh_token', { refresh_token: session.refresh_token }); }
        catch (e) { logout(); throw e; }
        return api(path, opts, false);
    }
    if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    const t = await r.text();
    return t ? JSON.parse(t) : null;
}

/* ---------- المحتوى ---------- */
let content = {}, dirty = false;
const pages = { index: 'الرئيسية', about: 'من نحن', services: 'خدماتنا', gallery: 'معرض الأعمال', consultation: 'حجز استشارة', contact: 'تواصل معنا', 'services/service-detail': 'تفاصيل الخدمة' };
async function save(key, value) {
    await api('/rest/v1/site_content?on_conflict=key', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ key, value, updated_at: new Date().toISOString() }) });
    content[key] = clone(value); dirty = false;
    toast('تم الحفظ ✅');
}
function saveBar(fn, extra) {
    const b = h('button', { className: 'primary', type: 'button', onclick: async () => {
        b.disabled = true;
        try { await fn(); } catch (e) { console.error(e); toast('فشل الحفظ، حاول تاني'); }
        b.disabled = false;
    } }, 'حفظ التغييرات');
    return h('div', { className: 'savebar' }, b, extra);
}
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });

async function upload(file) {
    if (file.size > 50 * 1024 * 1024) throw new Error('الملف أكبر من 50 ميجا');
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    await api('/storage/v1/object/media/' + name, { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
    return `${base}/storage/v1/object/public/media/${name}`;
}

/* ---------- حقول ---------- */
function field(obj, [key, label, type, options]) {
    const change = v => { obj[key] = v; dirty = true; };
    if (type === 'select') {
        const sel = h('select', { onchange: () => change(sel.value) }, options().map(([v, t]) => h('option', { value: v }, t)));
        if (obj[key] == null) obj[key] = sel.value;
        sel.value = obj[key];
        return h('label', {}, label, sel);
    }
    if (type === 'area' || type === 'lines') {
        const t = h('textarea', { value: type === 'lines' ? (obj[key] || []).join('\n') : obj[key] || '' });
        t.oninput = () => change(type === 'lines' ? t.value.split('\n').map(x => x.trim()).filter(Boolean) : t.value);
        return h('label', {}, label, t);
    }
    const input = h('input', { value: obj[key] || '', oninput: () => change(input.value.trim()) });
    if (type !== 'image' && type !== 'video') return h('label', {}, label, input);
    input.dir = 'ltr'; input.placeholder = 'رابط، أو ارفع ملف';
    const thumb = type === 'image' ? h('img', { className: 'thumb', src: obj[key] || '', alt: '', hidden: !obj[key] }) : null;
    input.addEventListener('input', () => { if (thumb) { thumb.src = input.value; thumb.hidden = !input.value; } });
    const file = h('input', { type: 'file', accept: type + '/*', onchange: async () => {
        if (!file.files[0]) return;
        toast('جارٍ الرفع…');
        try {
            input.value = await upload(file.files[0]);
            input.dispatchEvent(new Event('input'));
            toast('تم الرفع، دوس حفظ');
        } catch (e) { console.error(e); toast('فشل رفع الملف'); }
    } });
    return h('label', {}, label, h('div', { className: 'row' }, thumb, h('div', { className: 'grow' }, input)), file);
}

/* ---------- محرر القوائم ---------- */
function listEditor(items, fields, makeNew, addLabel) {
    const box = h('div', { style: 'display:grid;gap:.8rem' });
    const move = (i, d) => { const [x] = items.splice(i, 1); items.splice(i + d, 0, x); dirty = true; draw(); };
    function draw() {
        box.replaceChildren(...items.map((item, i) => h('div', { className: 'card' },
            h('div', { className: 'row' },
                h('b', { className: 'grow' }, `${i + 1}. ${item.name || item.title || item.q || item.label || ''}`),
                h('button', { type: 'button', disabled: i === 0, onclick: () => move(i, -1), title: 'لفوق' }, '↑'),
                h('button', { type: 'button', disabled: i === items.length - 1, onclick: () => move(i, 1), title: 'لتحت' }, '↓'),
                h('button', { type: 'button', className: 'danger', onclick: () => { if (confirm('تمسح العنصر ده؟')) { items.splice(i, 1); dirty = true; draw(); } } }, 'مسح')),
            fields.map(f => field(item, f)))),
            h('button', { type: 'button', onclick: () => { items.push(makeNew()); dirty = true; draw(); box.lastChild.previousSibling.scrollIntoView(); } }, '+ ' + addLabel));
    }
    draw();
    return box;
}

/* ---------- الطلبات ---------- */
const STATUS = { new: 'جديد', contacted: 'تم التواصل', in_progress: 'جاري التنفيذ', done: 'خلص', cancelled: 'ملغي' };
let requests = [], filter = '', query = '', lastId = null, reqList = null;
const when = d => new Date(d).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' });
function beep() {
    try {
        const a = new AudioContext(), o = a.createOscillator(), g = a.createGain();
        o.connect(g); g.connect(a.destination); g.gain.value = 0.15; o.frequency.value = 880;
        o.start(); o.stop(a.currentTime + 0.35);
    } catch (e) { /* ignore */ }
}
async function loadRequests() {
    requests = await api('/rest/v1/requests?select=*&order=created_at.desc&limit=1000');
    const max = requests.reduce((m, r) => Math.max(m, r.id), 0);
    if (lastId !== null && max > lastId) {
        beep(); toast('وصل طلب جديد 🔔');
        if (window.Notification && Notification.permission === 'granted') new Notification('طلب جديد على الموقع');
    }
    lastId = max;
    const n = requests.filter(r => r.status === 'new').length;
    document.title = (n ? `(${n}) ` : '') + 'لوحة التحكم | إتقان الخليج';
}
function requestCard(r) {
    const patch = async body => {
        try { await api('/rest/v1/requests?id=eq.' + r.id, { method: 'PATCH', body: JSON.stringify(body) }); Object.assign(r, body); toast('تم الحفظ ✅'); }
        catch (e) { toast('فشل الحفظ'); }
    };
    let digits = r.phone.replace(/\D/g, '');
    if (/^05\d{8}$/.test(digits)) digits = '966' + digits.slice(1);
    const status = h('select', { onchange: async () => { await patch({ status: status.value }); drawRequests(); } }, Object.entries(STATUS).map(([v, t]) => h('option', { value: v }, t)));
    status.value = r.status;
    const notes = h('input', { value: r.notes || '', placeholder: 'ملاحظاتك على الطلب', onchange: () => patch({ notes: notes.value }) });
    const info = [['المدينة / العنوان', r.city], ['الخدمة', r.service], ['المكان', r.place], ['الأولوية', r.priority], ['التفاصيل', r.details]];
    return h('article', { className: 'card' + (r.status === 'new' ? ' new' : '') },
        h('div', { className: 'row' }, h('b', { className: 'grow' }, r.name), h('span', { className: 'badge' }, r.source === 'assistant' ? 'المساعد الذكي' : 'نموذج'), h('span', { className: 'muted' }, when(r.created_at))),
        info.filter(x => x[1]).map(([k, v]) => h('div', { className: 'pre' }, h('span', { className: 'muted' }, k + ': '), v)),
        h('div', { className: 'row' },
            h('a', { className: 'btn primary', href: 'tel:' + r.phone.replace(/[^\d+]/g, ''), dir: 'ltr' }, '📞 ' + r.phone),
            h('a', { className: 'btn', href: 'https://wa.me/' + digits, target: '_blank', rel: 'noopener' }, 'واتساب'),
            r.location_url && r.location_url.startsWith('https://www.google.com/maps') ? h('a', { className: 'btn', href: r.location_url, target: '_blank', rel: 'noopener' }, '📍 الموقع') : null),
        h('div', { className: 'row' }, h('div', { className: 'grow' }, status), h('div', { className: 'grow' }, notes),
            h('button', { className: 'danger', onclick: async () => {
                if (!confirm('تمسح الطلب نهائياً؟')) return;
                try { await api('/rest/v1/requests?id=eq.' + r.id, { method: 'DELETE' }); requests = requests.filter(x => x !== r); drawRequests(); }
                catch (e) { toast('فشل المسح'); }
            } }, 'مسح')));
}
function drawRequests() {
    if (!reqList) return;
    const q = query.trim().toLowerCase();
    const list = requests.filter(r => (!filter || r.status === filter) && (!q || [r.name, r.phone, r.city, r.service, r.details].join(' ').toLowerCase().includes(q)));
    reqList.replaceChildren(...(list.length ? list.map(requestCard) : [h('p', { className: 'card muted' }, 'مفيش طلبات هنا.')]));
}
function exportCsv() {
    const cols = ['created_at', 'name', 'phone', 'city', 'service', 'place', 'priority', 'details', 'status', 'notes', 'location_url'];
    const cell = v => { let s = String(v == null ? '' : v); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const csv = '\ufeff' + [cols.join(','), ...requests.map(r => cols.map(c => cell(r[c])).join(','))].join('\r\n');
    const a = h('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'requests.csv' });
    a.click();
}

/* ---------- النصوص ---------- */
const docs = {};
async function pageDoc(p) {
    if (!docs[p]) docs[p] = new DOMParser().parseFromString(await (await fetch(p + '.html', { cache: 'no-store' })).text(), 'text/html');
    return docs[p];
}
function plain(node) {
    let out = '';
    node.childNodes.forEach(c => {
        if (c.nodeType === 3) out += c.textContent;
        else if (c.nodeType === 1 && c.tagName !== 'I') out += c.tagName === 'BR' ? ' ' : `*${c.textContent}*`;
    });
    return out.replace(/\s+/g, ' ').trim();
}
let textPage = 'index';
async function textsView(view) {
    const doc = await pageDoc(textPage);
    const draft = clone(content.texts || {});
    const items = new Map();
    const slug = textPage.split('/').pop();
    items.set(`meta.${slug}.title`, ['عنوان الصفحة (في المتصفح وجوجل)', doc.title]);
    const desc = doc.querySelector('meta[name="description"]');
    if (desc) items.set(`meta.${slug}.desc`, ['وصف الصفحة في جوجل', desc.content]);
    doc.querySelectorAll('[data-t],[data-tp]').forEach(n => {
        if (n.dataset.t) items.set(n.dataset.t, ['', plain(n)]);
        if (n.dataset.tp) items.set(n.dataset.tp, ['مثال داخل الخانة', n.placeholder]);
    });
    const pick = h('select', { onchange: () => { textPage = pick.value; show('texts'); } }, Object.entries(pages).map(([v, t]) => h('option', { value: v }, t)));
    pick.value = textPage;
    const inputs = [...items].map(([key, [label, def]]) => {
        const t = h('textarea', { value: draft[key] || def, rows: def.length > 70 ? 3 : 1, style: 'min-height:0', oninput: () => {
            dirty = true;
            if (!t.value.trim() || t.value === def) delete draft[key]; else draft[key] = t.value;
        } });
        return h('label', {}, label, t);
    });
    view.append(h('label', {}, 'اختار الصفحة', pick),
        h('p', { className: 'muted' }, 'الكلام اللي بين نجمتين *كده* بيظهر ملون. لو فضّيت خانة بترجع للنص الأصلي. النصوص المتكررة (القائمة والفوتر) بتتغير في كل الصفحات.'),
        h('div', { className: 'card' }, inputs), saveBar(() => save('texts', draft)));
}

/* ---------- باقي التبويبات ---------- */
const current = key => clone(content[key] || siteConfig[key]);
function listView(view, key, items, fields, makeNew, addLabel) {
    view.append(listEditor(items, fields, makeNew, addLabel), saveBar(() => save(key, items)));
}
const ICONS = [['gear', 'ترس'], ['drop', 'مياه'], ['shield', 'عزل'], ['flame', 'غاز'], ['sparkle', 'تنظيف'], ['wrench', 'سباكة'], ['brick', 'ترميم'], ['window', 'زجاج'], ['truck', 'نقل'], ['roller', 'دهان'], ['bath', 'حمام'], ['bolt', 'كهرباء'], ['home', 'بيت']];
const OLD_ICONS = { 'water-leak': 'drop', insulation: 'shield', gas: 'flame', cleaning: 'sparkle', plumbing: 'wrench', restoration: 'brick', 'glass-facades': 'window', moving: 'truck', painting: 'roller', bathrooms: 'bath', maintenance: 'gear' };

const views = {
    requests: ['الطلبات', async view => {
        await loadRequests();
        const sel = h('select', { onchange: () => { filter = sel.value; drawRequests(); } }, h('option', { value: '' }, 'كل الحالات'), Object.entries(STATUS).map(([v, t]) => h('option', { value: v }, t)));
        sel.value = filter;
        const search = h('input', { type: 'search', value: query, placeholder: 'بحث بالاسم أو الرقم…', oninput: () => { query = search.value; drawRequests(); } });
        reqList = h('div', { style: 'display:grid;gap:.8rem' });
        view.append(h('div', { className: 'row' }, h('div', { className: 'grow' }, search), h('div', {}, sel), h('button', { onclick: exportCsv }, 'تصدير Excel (CSV)'),
            window.Notification && Notification.permission === 'default' ? h('button', { onclick: e => { Notification.requestPermission(); e.target.remove(); } }, '🔔 فعّل الإشعارات') : null), reqList);
        drawRequests();
    }],
    texts: ['النصوص', textsView],
    services: ['الخدمات', view => {
        const items = current('services');
        items.forEach(s => { s.icon = s.icon || OLD_ICONS[s.id] || 'gear'; });
        listView(view, 'services', items, [['name', 'اسم الخدمة'], ['description', 'الوصف', 'area'], ['features', 'المميزات (كل ميزة في سطر)', 'lines'], ['image1', 'الصورة الأولى', 'image'], ['image2', 'الصورة التانية', 'image'], ['icon', 'الأيقونة في المساعد', 'select', () => ICONS]],
            () => ({ id: 's' + Date.now().toString(36), name: '', description: '', features: [], image1: '', image2: '', icon: 'gear' }), 'خدمة جديدة');
    }],
    gallery: ['المعرض', view => {
        const cats = current('galleryCategories'), items = current('gallery');
        const catRows = Object.entries(cats).map(([id, name]) => ({ id, name }));
        const catBox = h('div', { className: 'card' }, h('b', {}, 'أقسام المعرض'),
            listEditor(catRows, [['name', 'اسم القسم']], () => ({ id: 'c' + Date.now().toString(36), name: '' }), 'قسم جديد'),
            saveBar(async () => { await save('galleryCategories', Object.fromEntries(catRows.filter(c => c.name).map(c => [c.id, c.name]))); show('gallery'); }));
        view.append(catBox, h('h3', {}, 'الصور والفيديوهات'));
        listView(view, 'gallery', items, [['title', 'العنوان'], ['category', 'القسم', 'select', () => Object.entries(cats)], ['image', 'صورة', 'image'], ['video', 'أو فيديو (سيب الصورة فاضية)', 'video']],
            () => ({ category: Object.keys(cats)[0] || '', title: '', image: '' }), 'صورة / فيديو');
    }],
    beforeAfter: ['قبل وبعد', view => listView(view, 'beforeAfter', current('beforeAfter'), [['title', 'العنوان'], ['location', 'المدينة'], ['before', 'صورة قبل', 'image'], ['after', 'صورة بعد', 'image']],
        () => ({ title: '', location: '', before: '', after: '' }), 'مشروع جديد')],
    faq: ['الأسئلة الشائعة', async view => {
        const doc = await pageDoc('index');
        const items = content.faq ? clone(content.faq) : [...doc.querySelectorAll('.faq-item')].map(n => ({ q: n.querySelector('.faq-q').textContent.trim(), a: n.querySelector('.faq-a').textContent.trim() }));
        listView(view, 'faq', items, [['q', 'السؤال'], ['a', 'الإجابة', 'area']], () => ({ q: '', a: '' }), 'سؤال جديد');
    }],
    stats: ['الأرقام', async view => {
        const doc = await pageDoc('index');
        const items = content.stats ? clone(content.stats) : [...doc.querySelectorAll('.stat-item')].map(n => ({ value: n.querySelector('h3').textContent.trim(), label: n.querySelector('p').textContent.trim(), icon: n.querySelector('i').className }));
        listView(view, 'stats', items, [['value', 'الرقم (مثال: +215)'], ['label', 'الوصف']], () => ({ value: '', label: '', icon: 'fas fa-star' }), 'رقم جديد');
    }],
    settings: ['الإعدادات', view => {
        const s = clone(content.settings || {});
        ['companyName', 'tagline', 'logoUrl', 'phone', 'whatsapp'].forEach(k => { if (s[k] == null) s[k] = siteConfig[k].trim(); });
        s.social = { ...siteConfig.social, ...s.social };
        s.hide = s.hide || {};
        const toggles = [['stats', 'الأرقام'], ['beforeAfter', 'قبل وبعد'], ['steps', 'خطوات العمل'], ['map', 'خريطة المدن'], ['faq', 'الأسئلة الشائعة'], ['assistant', 'المساعد الذكي'], ['floating', 'أزرار الواتساب والاتصال العائمة']];
        view.append(
            h('div', { className: 'card' }, [['companyName', 'اسم الشركة'], ['tagline', 'السطر تحت الاسم'], ['logoUrl', 'اللوجو', 'image'], ['phone', 'رقم الاتصال'], ['whatsapp', 'رقم الواتساب (بكود الدولة)']].map(f => field(s, f))),
            h('div', { className: 'card' }, [['instagram', 'إنستجرام'], ['tiktok', 'تيك توك'], ['snapchat', 'سناب شات']].map(f => field(s.social, f))),
            h('div', { className: 'card' }, h('b', {}, 'إظهار أقسام الموقع'), toggles.map(([k, t]) => {
                const c = h('input', { type: 'checkbox', checked: !s.hide[k], onchange: () => { s.hide[k] = !c.checked; dirty = true; } });
                return h('label', { className: 'check' }, c, t);
            })),
            saveBar(() => save('settings', s)));
    }]
};

let tab = 'requests', run = 0;
async function show(name) {
    tab = name; dirty = false; reqList = null;
    const mine = ++run;
    [...$('tabs').children].forEach(b => b.classList.toggle('on', b.dataset.tab === name));
    $('view').replaceChildren(h('p', { className: 'muted' }, 'جارٍ التحميل…'));
    const box = h('div', { style: 'display:grid;gap:.8rem' });
    try { await views[name][1](box); }
    catch (e) { console.error(e); box.append(h('p', { className: 'card danger' }, 'حصل خطأ في التحميل. اتأكد من الإنترنت ومن إنك شغلت ملف SQL.')); }
    if (mine === run) $('view').replaceChildren(box);
}

async function start() {
    if (!(await api('/rest/v1/rpc/is_admin', { method: 'POST', body: '{}' }))) { setSession(null); throw new Error('not-admin'); }
    const rows = await api('/rest/v1/site_content?select=key,value');
    content = Object.fromEntries(rows.map(r => [r.key, r.value]));
    $('login').hidden = true; $('app').hidden = false;
    $('tabs').replaceChildren(...Object.entries(views).map(([k, [label]]) => h('button', { 'data-tab': k, onclick: () => { if (!dirty || confirm('فيه تغييرات مش محفوظة، تسيبها؟')) show(k); } }, label)));
    show(tab);
}
function logout() { setSession(null); location.reload(); }

$('logout').onclick = logout;
$('login').onsubmit = async e => {
    e.preventDefault();
    $('loginMsg').textContent = '';
    try { await auth('password', { email: $('email').value.trim(), password: $('password').value }); await start(); }
    catch (err) { $('loginMsg').textContent = err.message === 'not-admin' ? 'الحساب ده مش متضاف كمدير.' : 'تعذر الدخول. راجع الإيميل وكلمة السر.'; }
};
if (!base || !S.anonKey) $('loginMsg').textContent = 'لسه ماحطيتش بيانات Supabase في js/supabase-config.js';
else if (session) start().catch(() => { setSession(null); });

setInterval(async () => {
    if (!session || $('app').hidden) return;
    try {
        await loadRequests();
        // مانعيدش رسم القائمة وإنت بتكتب ملاحظة
        if (tab === 'requests' && !reqList?.contains(document.activeElement)) drawRequests();
    } catch (e) { /* ignore */ }
}, 20000);
})();
