/* حركات التصميم الجديد: تظهر العناصر عند السكرول + هيدر زجاجي + عدّاد الأرقام */
(function () {
    document.documentElement.classList.add('js');

    document.addEventListener('DOMContentLoaded', function () {
        var header = document.querySelector('header');
        var onScroll = function () {
            if (header) header.classList.toggle('scrolled', window.scrollY > 40);
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });

        // تمييز الصفحة الحالية في القائمة
        var page = location.pathname.split('/').pop() || 'index.html';
        document.querySelectorAll('nav a').forEach(function (a) {
            var href = a.getAttribute('href').split('/').pop();
            if (href === page || (page.indexOf('service-detail') > -1 && href === 'services.html')) a.classList.add('active');
        });

        // إغلاق القائمة الجانبية عند الضغط على أي رابط
        var sidebar = document.querySelector('.sidebar');
        if (sidebar) sidebar.querySelectorAll('a').forEach(function (a) {
            a.addEventListener('click', function () { sidebar.classList.remove('active'); });
        });

        // Reveal
        var selector = '.service-card, .info-card, .gallery-item, .stat-item, .section-title, .form-container, .features-list li, .service-images .watermark, .cta-band, .map-container, .map-title, .value-card';
        var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }) : null;

        var seen = new WeakSet();
        function scan() {
            document.querySelectorAll(selector).forEach(function (el) {
                if (seen.has(el)) return;
                seen.add(el);
                var sibs = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
                el.style.setProperty('--d', Math.min(sibs % 6, 5) * 0.07 + 's');
                el.classList.add('reveal');
                if (io) io.observe(el); else el.classList.add('in');
            });
        }
        scan();
        // العناصر اللي بتتحمل من config.js
        new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });

        // عدّاد الأرقام
        document.querySelectorAll('.stat-item h3').forEach(function (h) {
            var txt = h.textContent.trim();
            var m = txt.match(/(\d+)/);
            if (!m) return;
            var target = parseInt(m[1], 10), pre = txt.slice(0, m.index), post = txt.slice(m.index + m[1].length);
            var done = false;
            var run = function () {
                if (done) return; done = true;
                var start = performance.now(), dur = 1600;
                (function tick(t) {
                    var p = Math.min((t - start) / dur, 1), eased = 1 - Math.pow(1 - p, 3);
                    h.textContent = pre + Math.round(target * eased) + post;
                    if (p < 1) requestAnimationFrame(tick);
                })(start);
            };
            if (io && 'IntersectionObserver' in window) {
                new IntersectionObserver(function (en, ob) {
                    if (en[0].isIntersecting) { run(); ob.disconnect(); }
                }, { threshold: 0.6 }).observe(h);
            } else run();
        });
    });
})();
