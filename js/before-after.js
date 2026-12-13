/* قسم قبل وبعد: يرسم الكروت من config.js + سلايدر المقارنة + ظهور الخطوات */
(function () {
    document.addEventListener('DOMContentLoaded', function () {
        var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        /* ---------- 1) رسم كروت قبل/بعد ---------- */
        var grid = document.getElementById('ba-grid');
        var items = (typeof siteConfig !== 'undefined' && siteConfig.beforeAfter) || [];
        var section = document.getElementById('before-after');

        if (grid) {
            if (!items.length) {
                if (section) section.style.display = 'none';
            } else {
                grid.innerHTML = items.map(function (it, i) {
                    var t = it.title || '';
                    return '' +
                    '<article class="ba-card">' +
                        '<div class="ba" style="--pos:50%">' +
                            '<img class="ba-img" src="' + it.before + '" alt="قبل: ' + t + '" loading="lazy" draggable="false">' +
                            '<div class="ba-after"><img class="ba-img" src="' + it.after + '" alt="بعد: ' + t + '" loading="lazy" draggable="false"></div>' +
                            '<span class="ba-tag ba-tag--after">بعد</span>' +
                            '<span class="ba-tag ba-tag--before">قبل</span>' +
                            '<div class="ba-handle" aria-hidden="true"><span><i class="fas fa-arrows-left-right"></i></span></div>' +
                            '<input class="ba-range" type="range" min="0" max="100" value="50" aria-label="اسحب للمقارنة بين قبل وبعد - ' + t + '">' +
                        '</div>' +
                        '<div class="ba-info">' +
                            '<h3>' + t + '</h3>' +
                            (it.location ? '<span class="ba-meta"><i class="fas fa-location-dot"></i> ' + it.location + '</span>' : '') +
                        '</div>' +
                    '</article>';
                }).join('');
            }
        }

        /* ---------- 2) السلايدر ---------- */
        document.querySelectorAll('.ba').forEach(function (box) {
            var range = box.querySelector('.ba-range');
            var touched = false;
            function set(v) { box.style.setProperty('--pos', v + '%'); }
            range.addEventListener('input', function () { touched = true; box.classList.add('dragging'); set(range.value); });
            ['change', 'blur'].forEach(function (ev) { range.addEventListener(ev, function () { box.classList.remove('dragging'); }); });
            ['pointerdown', 'keydown'].forEach(function (ev) { range.addEventListener(ev, function () { touched = true; }); });

            // حركة تلميح مرة واحدة عند الظهور (عشان الزائر يفهم إنه يتسحب)
            if (!reduce && 'IntersectionObserver' in window) {
                var hint = new IntersectionObserver(function (en, ob) {
                    if (!en[0].isIntersecting) return;
                    ob.disconnect();
                    var frames = [50, 72, 28, 50], idx = 0, cur = 50, t0 = null;
                    function go(ts) {
                        if (touched) return;
                        if (t0 === null) t0 = ts;
                        var target = frames[idx + 1], from = frames[idx];
                        var p = Math.min((ts - t0) / 700, 1);
                        var e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
                        cur = from + (target - from) * e;
                        range.value = cur; set(cur);
                        if (p >= 1) { idx++; t0 = null; if (idx >= frames.length - 1) return; }
                        requestAnimationFrame(go);
                    }
                    setTimeout(function () { requestAnimationFrame(go); }, 500);
                }, { threshold: 0.6 });
                hint.observe(box);
            }
        });

        /* ---------- 3) ظهور الكروت والخطوات ---------- */
        var els = document.querySelectorAll('.ba-card, .step, .steps-grid');
        els.forEach(function (el, i) {
            if (el.classList.contains('step')) {
                var idx = Array.prototype.indexOf.call(el.parentElement.children, el);
                el.style.setProperty('--d', (idx * 0.12) + 's');
            } else if (el.classList.contains('ba-card')) {
                var k = Array.prototype.indexOf.call(el.parentElement.children, el);
                el.style.setProperty('--d', (k * 0.1) + 's');
            }
            el.classList.add('reveal');
        });
        if ('IntersectionObserver' in window && !reduce) {
            var io = new IntersectionObserver(function (entries) {
                entries.forEach(function (e) {
                    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
                });
            }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
            els.forEach(function (el) { io.observe(el); });
        } else {
            els.forEach(function (el) { el.classList.add('in'); });
        }
    });
})();
