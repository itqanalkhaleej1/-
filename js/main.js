cmsReady(() => {
    // 1. التحكم في القائمة الجانبية
    const menuToggle = document.querySelector('.menu-toggle');
    const sidebar = document.querySelector('.sidebar');
    const closeSidebar = document.querySelector('.close-sidebar');

    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.add('active');
        });
    }

    if (closeSidebar) {
        closeSidebar.addEventListener('click', () => {
            sidebar.classList.remove('active');
        });
    }

    // 2. تحديث بيانات الموقع من config.js
    const updateSiteData = () => {
        const companyNames = document.querySelectorAll('.company-name');
        companyNames.forEach(el => el.textContent = siteConfig.companyName);

        document.querySelectorAll('.company-tagline').forEach(el => { if (siteConfig.tagline) el.textContent = siteConfig.tagline; });

        // اللوجو: رابط كامل أو مسار ملف جوه الموقع
        document.querySelectorAll('.site-logo').forEach(img => {
            const url = siteConfig.logoUrl;
            if (!url) return;
            const prefix = img.getAttribute('data-prefix') || '';
            img.src = /^(https?:)?\/\//.test(url) ? url : prefix + url;
            img.alt = 'شعار ' + siteConfig.companyName;
        });

        const whatsappLinks = document.querySelectorAll('.whatsapp-link');
        whatsappLinks.forEach(link => {
            link.href = `https://wa.me/${siteConfig.whatsapp.replace('+', '')}`;
        });

        const phoneLinks = document.querySelectorAll('.phone-link');
        phoneLinks.forEach(link => {
            link.href = `tel:${siteConfig.phone}`;
        });

        // تحديث روابط السوشيال ميديا
        document.querySelectorAll('.insta-link').forEach(a => a.href = siteConfig.social.instagram);
        document.querySelectorAll('.tiktok-link').forEach(a => a.href = siteConfig.social.tiktok);
        document.querySelectorAll('.snap-link').forEach(a => a.href = siteConfig.social.snapchat);
    };

    updateSiteData();

    // 3. عرض الخدمات في الصفحة الرئيسية ديناميكياً
    // (لو الـ grid عليه data-limit بيعرض العدد ده بس، وبدونه بيعرض كل الخدمات)
    const servicesGrid = document.querySelector('.services-grid');
    if (servicesGrid && siteConfig.services) {
        const svcLimit = parseInt(servicesGrid.dataset.limit, 10) || siteConfig.services.length;
        servicesGrid.innerHTML = siteConfig.services.slice(0, svcLimit).map(service => `
            <div class="service-card">
                <div class="watermark">
                    <img src="${service.image1}" alt="${service.name}">
                </div>
                <h3>${service.name}</h3>
                <p>${service.description}</p>
                <a href="services/service-detail.html?id=${service.id}" class="btn">عرض التفاصيل</a>
            </div>
        `).join('');
    }

    // قائمة الخدمات في نموذج الاستشارة تتحدث تلقائياً من config.js
    const serviceSelect = document.querySelector('select#service-type');
    if (serviceSelect && siteConfig.services) {
        serviceSelect.innerHTML = '<option value="استشارة عامة">استشارة عامة</option>' +
            siteConfig.services.map(s => `<option value="${s.name}">${s.name}</option>`).join('');
    }

    // 4. معالجة إرسال الفورم إلى واتساب مع الموقع الجغرافي
    const bookingForm = document.getElementById('bookingForm');
    if (bookingForm) {
        let locationUrl = '';

        // نطلب الموقع في الخلفية أول ما العميل يبدأ يكتب (مرة واحدة)
        bookingForm.addEventListener('focusin', () => {
            if (!navigator.geolocation) return;
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    locationUrl = `https://www.google.com/maps?q=${pos.coords.latitude},${pos.coords.longitude}`;
                },
                () => {},
                { timeout: 10000, maximumAge: 600000 }
            );
        }, { once: true });

        bookingForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const name = document.getElementById('name').value;
            const phone = document.getElementById('phone').value;
            const city = document.getElementById('city').value;
            const service = document.getElementById('service-type')?.value || "استشارة عامة";
            const details = document.getElementById('details').value;

            // لو قاعدة البيانات مش متظبطة نرجع للواتساب
            if (!cmsEnabled) return sendToWhatsApp(name, phone, city, service, details, locationUrl || "لم يتم تحديد الموقع");

            const button = bookingForm.querySelector('[type="submit"]');
            let note = bookingForm.querySelector('.form-note');
            if (!note) {
                note = document.createElement('p');
                note.className = 'form-note';
                note.setAttribute('role', 'status');
                note.style.cssText = 'margin-top:1rem;text-align:center;font-weight:700';
                bookingForm.append(note);
            }
            const show = (text, ok) => { note.textContent = text; note.style.color = ok ? '#157f3b' : '#b3261e'; };
            if (name.trim().length < 2 || phone.replace(/\D/g, '').length < 7) return show('تأكد من الاسم ورقم الجوال.', false);

            button.disabled = true;
            show('جارٍ الإرسال…', true);
            cmsSubmit({ source: 'form', name: name.trim(), phone: phone.trim(), city: city.trim(), service, details: details.trim(), location_url: locationUrl || null })
                .then(code => {
                    bookingForm.reset();
                    show('تم استلام طلبك ✅ وسنتواصل معك قريباً.', true);
                    if (!code) return;
                    showTicket(code, [['الاسم', name.trim()], ['الجوال', phone.trim()], ['الخدمة', service]]);
                    const link = document.createElement('a');
                    link.href = (location.pathname.includes('/services/') ? '../' : '') + 'track.html';
                    link.textContent = 'تابع حالة طلبك';
                    link.style.textDecoration = 'underline';
                    note.append(document.createElement('br'), 'رقم المتابعة: ' + code + ' (احتفظ به) — ', link);
                })
                .catch(() => show('تعذر إرسال الطلب، حاول بعد قليل أو اتصل بنا.', false))
                .finally(() => { button.disabled = false; });
        });
    }

    function sendToWhatsApp(name, phone, city, service, details, locationUrl) {
        const message = `طلب جديد من موقع ${siteConfig.companyName}:\n\n` +
                        `الاسم: ${name}\n` +
                        `الجوال: ${phone}\n` +
                        `المدينة: ${city}\n` +
                        `الخدمة: ${service}\n` +
                        `التفاصيل: ${details}\n` +
                        `موقع العميل: ${locationUrl}`;

        const whatsappUrl = `https://wa.me/${siteConfig.whatsapp.replace('+', '')}?text=${encodeURIComponent(message)}`;
        window.location.href = whatsappUrl;
    }
});

/* لمعة الكروت بتتبع الماوس */
cmsReady(function () {
    if (!window.matchMedia('(hover: hover)').matches) return;
    document.querySelectorAll('.service-card, .info-card').forEach(function (card) {
        card.addEventListener('mousemove', function (e) {
            var r = card.getBoundingClientRect();
            card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
            card.style.setProperty('--my', (e.clientY - r.top) + 'px');
        });
    });
});

/* ===== لمسات الفخامة ===== */
cmsReady(function () {
    // شريط التقدم
    var bar = document.createElement('div');
    bar.className = 'scroll-progress';
    document.body.appendChild(bar);

    // زرار الرجوع للأعلى
    var top = document.createElement('button');
    top.className = 'to-top';
    top.setAttribute('aria-label', 'رجوع للأعلى');
    top.innerHTML = '<i class="fas fa-arrow-up"></i>';
    top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    document.body.appendChild(top);

    function onScroll() {
        var h = document.documentElement;
        var max = h.scrollHeight - h.clientHeight;
        bar.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0) + ')';
        top.classList.toggle('show', window.scrollY > 500);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // أدوات سباكة ومقاولات طايرة في الهيرو
    var hero = document.querySelector('.hero');
    if (hero && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        var tools = [
            'fa-wrench', 'fa-faucet', 'fa-toilet', 'fa-shower', 'fa-droplet',
            'fa-hammer', 'fa-screwdriver-wrench', 'fa-helmet-safety', 'fa-trowel',
            'fa-paint-roller', 'fa-ruler-combined', 'fa-bolt', 'fa-plug', 'fa-fan', 'fa-broom'
        ];
        var wrap = document.createElement('div');
        wrap.className = 'hero-particles';
        var count = window.innerWidth < 600 ? 12 : 20;
        for (var i = 0; i < count; i++) {
            var el = document.createElement('i');
            el.className = 'fas ' + tools[i % tools.length];
            el.style.right = (Math.random() * 96) + '%';
            el.style.setProperty('--s', (16 + Math.random() * 22) + 'px');
            el.style.setProperty('--t', (14 + Math.random() * 12) + 's');
            el.style.setProperty('--dl', (-Math.random() * 20) + 's');
            el.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px');
            el.style.setProperty('--r', (Math.random() * 360 - 180) + 'deg');
            el.style.setProperty('--o', (.2 + Math.random() * .25).toFixed(2));
            wrap.appendChild(el);
        }
        hero.appendChild(wrap);
    }
});

/* ===== حركة خريطة المدن ===== */
cmsReady(function () {
    var stage = document.querySelector('.ksa-stage');
    if (!stage) return;

    // نفعّل كلاس js لو مش متفعّل من ملف تاني
    document.documentElement.classList.add('js');

    // ترتيب ظهور المدن (الرياض الأول)
    stage.querySelectorAll('.ksa-dot').forEach(function (d, i) {
        d.style.setProperty('--d', (0.8 + i * 0.2) + 's');
    });

    // تشغيل الحركة لما الخريطة تدخل الشاشة
    if ('IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) { stage.classList.add('in'); io.disconnect(); }
            });
        }, { threshold: 0.25 });
        io.observe(stage);
    } else {
        stage.classList.add('in');
    }

    // حركة عمق خفيفة مع الماوس
    if (window.matchMedia('(hover: hover)').matches) {
        var box = stage.closest('.ksa-map');
        box.addEventListener('mousemove', function (e) {
            var r = box.getBoundingClientRect();
            stage.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3));
            stage.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3));
        });
        box.addEventListener('mouseleave', function () {
            stage.style.setProperty('--px', 0);
            stage.style.setProperty('--py', 0);
        });
    }
});

/* ===== تفعيل الكروت باللمس (موبايل) ===== */
cmsReady(function () {
    if (!window.matchMedia('(hover: none)').matches) return;

    var cards = document.querySelectorAll('.service-card, .stat-item, .info-card');
    if (!cards.length) return;

    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            e.target.classList.toggle('active', e.isIntersecting);
        });
    }, { rootMargin: '-40% 0px -40% 0px' });

    cards.forEach(function (c) { io.observe(c); });
});

/* ===== تحديث بريميوم ===== */
cmsReady(function () {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1) الهيدر يتحول لزجاجي داكن عند النزول
    var header = document.querySelector('header');
    function onHeader() { if (header) header.classList.toggle('scrolled', window.scrollY > 40); }
    window.addEventListener('scroll', onHeader, { passive: true });
    onHeader();

    // 2) زرار القائمة يتلون وتتقفل لما تدوس على لينك
    var toggle = document.querySelector('.menu-toggle');
    var side = document.querySelector('.sidebar');
    if (toggle && side) {
        toggle.addEventListener('click', function () { toggle.classList.add('open'); });
        var closeAll = function () { side.classList.remove('active'); toggle.classList.remove('open'); };
        var closeBtn = side.querySelector('.close-sidebar');
        if (closeBtn) closeBtn.addEventListener('click', closeAll);
        side.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeAll); });
        document.addEventListener('click', function (e) {
            if (side.classList.contains('active') && !side.contains(e.target) && !toggle.contains(e.target)) closeAll();
        });
    }

    // 3) ظهور الأقسام بنعومة مع التمرير
    if (!reduce && 'IntersectionObserver' in window) {
        var targets = document.querySelectorAll(
            '.section-title, .stats-section, .value-card, .info-card, .gallery-item, .cta-band, .map-container, .form-container, .faq-item, .review-card, .about-wrap .lead'
        );
        var rv = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) { en.target.classList.add('in'); rv.unobserve(en.target); }
            });
        }, { threshold: 0.12 });
        targets.forEach(function (el, i) {
            el.classList.add('reveal');
            el.style.setProperty('--d', ((i % 4) * 0.08) + 's');
            rv.observe(el);
        });
    }

    // 4) عدّاد الأرقام
    var counters = document.querySelectorAll('.stat-item h3');
    counters.forEach(function (el) {
        var m = el.textContent.trim().match(/^(\D*)(\d+)(\D*)$/);
        if (!m) return;
        el.dataset.pre = m[1];
        el.dataset.end = m[2];
        el.dataset.post = m[3];
        el.dataset.final = el.textContent.trim();
    });
    function runCounter(el) {
        if (el.dataset.done || !el.dataset.end) return;
        el.dataset.done = '1';
        var pre = el.dataset.pre, end = parseInt(el.dataset.end, 10), post = el.dataset.post;
        if (reduce) { el.textContent = el.dataset.final; return; }
        var start = performance.now(), dur = 1800;
        function step(now) {
            var p = Math.min((now - start) / dur, 1);
            var eased = 1 - Math.pow(1 - p, 3);
            el.textContent = pre + Math.round(end * eased) + post;
            if (p < 1) requestAnimationFrame(step);
            else el.textContent = el.dataset.final;
        }
        requestAnimationFrame(step);
        setTimeout(function () { el.textContent = el.dataset.final; }, 2200);
    }
    if ('IntersectionObserver' in window) {
        var co = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) { runCounter(en.target); co.unobserve(en.target); }
            });
        }, { threshold: 0.3 });
        counters.forEach(function (c) { co.observe(c); });
    } else {
        counters.forEach(function (c) { c.textContent = c.dataset.final || c.textContent; });
    }

    // 5) الأسئلة الشائعة (أكورديون)
    document.querySelectorAll('.faq-item .faq-q').forEach(function (q) {
        q.addEventListener('click', function () {
            var item = q.parentElement;
            var open = item.classList.contains('open');
            document.querySelectorAll('.faq-item.open').forEach(function (i) { i.classList.remove('open'); });
            if (!open) item.classList.add('open');
            q.setAttribute('aria-expanded', !open);
        });
    });
});

/* ===== المعرض: علامة مائية + تكبير الصور ===== */
cmsReady(function () {
    var MARK = siteConfig.companyName;
    var cards = document.querySelectorAll('.gallery-item');
    if (!cards.length) return;

    // العلامة على كل صورة وفيديو
    cards.forEach(function (card) {
        var m = document.createElement('span');
        m.className = 'gallery-mark';
        m.textContent = MARK;
        card.appendChild(m);
    });

    // نافذة التكبير
    var box = document.createElement('div');
    box.className = 'lightbox';
    box.innerHTML =
        '<button class="lightbox-close" aria-label="إغلاق"><i class="fas fa-times"></i></button>' +
        '<div class="lightbox-frame"><img alt=""><span class="gallery-mark">' + MARK + '</span></div>';
    document.body.appendChild(box);
    var big = box.querySelector('.lightbox-frame img');

    function close() { box.classList.remove('show'); }
    cards.forEach(function (card) {
        var img = card.querySelector('img');
        if (!img) return;
        card.addEventListener('click', function () {
            big.src = img.currentSrc || img.src;
            big.alt = img.alt || '';
            box.classList.add('show');
        });
    });
    box.addEventListener('click', function (e) { if (!big.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
});

/* ===== شريط تمرير جانبي للموبايل ===== */
cmsReady(function () {
    if (!window.matchMedia('(hover: none)').matches) return;

    var track = document.createElement('div');
    track.className = 'side-scroll';
    track.innerHTML = '<i></i>';
    document.body.appendChild(track);
    var thumb = track.firstChild;

    function update() {
        var d = document.documentElement;
        var max = d.scrollHeight - d.clientHeight;
        if (max <= 0) { track.style.display = 'none'; return; }
        var h = track.clientHeight;
        var size = Math.max(36, h * d.clientHeight / d.scrollHeight);
        thumb.style.height = size + 'px';
        thumb.style.top = ((h - size) * window.scrollY / max) + 'px';
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
});