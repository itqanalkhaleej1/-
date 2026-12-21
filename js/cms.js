/* يقرا محتوى الموقع من قاعدة البيانات ويطبقه، ويبعت الطلبات.
   لو Supabase لسه متظبطش، الموقع بيشتغل بالمحتوى الأصلي والطلبات على الواتساب. */
(function () {
    var S = window.SUPABASE || {};
    var enabled = !!(S.url && S.anonKey);
    var base = (S.url || '').replace(/\/+$/, '');
    var CACHE = 'etqan-content';

    function headers(extra) {
        var h = { apikey: S.anonKey, 'Content-Type': 'application/json' };
        if (/^eyJ/.test(S.anonKey)) h.Authorization = 'Bearer ' + S.anonKey;
        return Object.assign(h, extra || {});
    }
    function timed(url, opts, ms) {
        var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms);
        return fetch(url, Object.assign({ signal: c.signal }, opts)).finally(function () { clearTimeout(t); });
    }
    function cached() { try { return JSON.parse(localStorage.getItem(CACHE)); } catch (e) { return null; } }
    function load() {
        if (!enabled) return Promise.resolve({});
        return timed(base + '/rest/v1/site_content?select=key,value', { headers: headers(), cache: 'no-store' }, 4000)
            .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
            .then(function (rows) {
                var data = {};
                rows.forEach(function (x) { data[x.key] = x.value; });
                try { localStorage.setItem(CACHE, JSON.stringify(data)); } catch (e) { /* ignore */ }
                return data;
            })
            .catch(function () { return cached() || {}; });
    }

    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }
    // النص بين نجمتين *كده* بيتلون، والأيقونة اللي قبل النص بتفضل
    function setText(node, value) {
        var icons = [].filter.call(node.children, function (c) { return c.tagName === 'I'; });
        var mark = node.querySelector(':scope > em, :scope > strong, :scope > span:not([class])');
        var tag = mark ? mark.tagName : 'SPAN';
        node.textContent = '';
        icons.forEach(function (i) { node.append(i, ' '); });
        String(value).split('*').forEach(function (part, i) {
            if (part) node.append(i % 2 ? el(tag, '', part) : document.createTextNode(part));
        });
    }

    function apply(d) {
        var cfg = siteConfig, s = d.settings || {};
        ['companyName', 'tagline', 'logoUrl', 'phone', 'whatsapp'].forEach(function (k) { if (s[k]) cfg[k] = s[k]; });
        if (s.social) cfg.social = Object.assign({}, cfg.social, s.social);
        ['services', 'gallery', 'galleryCategories', 'beforeAfter'].forEach(function (k) { if (d[k]) cfg[k] = d[k]; });

        var texts = d.texts || {};
        document.querySelectorAll('[data-t]').forEach(function (n) {
            var v = texts[n.dataset.t];
            if (v != null && v !== '') setText(n, v);
        });
        document.querySelectorAll('[data-tp]').forEach(function (n) {
            var v = texts[n.dataset.tp];
            if (v) n.placeholder = v;
        });
        var page = document.body.dataset.page;
        if (texts['meta.' + page + '.title']) document.title = texts['meta.' + page + '.title'];
        var desc = document.querySelector('meta[name="description"]');
        if (desc && texts['meta.' + page + '.desc']) desc.content = texts['meta.' + page + '.desc'];

        var faq = document.querySelector('.faq-wrap');
        if (faq && d.faq) {
            faq.textContent = '';
            d.faq.forEach(function (f) {
                var item = el('div', 'faq-item'), q = el('button', 'faq-q', f.q), a = el('div', 'faq-a');
                q.setAttribute('aria-expanded', 'false');
                a.append(el('p', '', f.a)); item.append(q, a); faq.append(item);
            });
        }
        var stats = document.querySelector('.stats-section');
        if (stats && d.stats) {
            stats.textContent = '';
            d.stats.forEach(function (x) {
                var item = el('div', 'stat-item');
                item.append(el('i', x.icon || 'fas fa-star'), el('h3', '', x.value), el('p', '', x.label));
                stats.append(item);
            });
        }
        // الأرقام الظاهرة كنص
        if (s.phone) document.querySelectorAll('span.phone-link, p.phone-link').forEach(function (n) { n.textContent = s.phone; });
        if (s.whatsapp) document.querySelectorAll('span.whatsapp-link, p.whatsapp-link').forEach(function (n) { n.textContent = s.whatsapp; });

        var hide = s.hide || {};
        var map = {
            stats: '.stats-section', beforeAfter: '#before-after', steps: '#steps', map: '.map-title, .ksa-map',
            assistant: '.fx-ai, .fx-panel', floating: '.floating-btns'
        };
        var css = Object.keys(map).filter(function (k) { return hide[k]; })
            .map(function (k) { return map[k] + '{display:none!important}'; }).join('');
        if (hide.faq && faq) faq.closest('section').style.display = 'none';
        if (css) document.head.append(el('style', '', css));
    }

    var dom = new Promise(function (res) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', res); else res();
    });
    var ready = Promise.all([load(), dom]).then(function (r) {
        try { apply(r[0]); } catch (e) { console.error(e); }
    });

    window.cmsReady = function (fn) { ready.then(fn); };
    window.cmsEnabled = enabled;
    function newCode() {
        var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        return [].map.call(crypto.getRandomValues(new Uint8Array(6)), function (n) { return abc[n % abc.length]; }).join('');
    }
    window.cmsRpc = function (name, args) {
        return timed(base + '/rest/v1/rpc/' + name, { method: 'POST', headers: headers(), body: JSON.stringify(args) }, 12000)
            .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    };
    // بيرجع رقم المتابعة
    window.cmsSubmit = function (row) {
        row.code = newCode();
        row.page = location.pathname.split('/').pop() || 'index.html';
        function post() {
            return timed(base + '/rest/v1/requests', {
                method: 'POST', headers: headers({ Prefer: 'return=minimal' }), body: JSON.stringify(row)
            }, 12000);
        }
        return post().then(function (r) {
            // قاعدة البيانات لسه من غير upgrade.sql: نبعت من غير رقم متابعة
            if (r.status === 400 && row.code) { delete row.code; return post(); }
            return r;
        }).then(function (r) {
            if (!r.ok) throw new Error(r.status);
            if (row.code) {
                try {
                    var mine = JSON.parse(localStorage.getItem('etqan-mine') || '[]');
                    mine.unshift({ code: row.code, phone: row.phone });
                    localStorage.setItem('etqan-mine', JSON.stringify(mine.slice(0, 5)));
                } catch (e) { /* ignore */ }
            }
            return row.code || '';
        });
    };
})();
