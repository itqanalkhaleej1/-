/* ==========================================================
   future.js — شاشة تحميل هادئة + مساعد الطلب الذكي
   الخدمات ورقم الواتساب والاتصال واسم الشركة واللوجو
   كلها بتتقرأ تلقائياً من config.js (siteConfig).
   التركيب: <script src="js/future.js"></script> في <head>
   ========================================================== */
(() => {
  "use strict";
  if (window.__FX__) return;
  window.__FX__ = true;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const ready = (fn) => {
    const run = () => (window.cmsReady ? window.cmsReady(fn) : fn());
    return document.readyState === "loading"
      ? document.addEventListener("DOMContentLoaded", run)
      : run();
  };
  const cfg = () => (typeof siteConfig !== "undefined" ? siteConfig : null);

  /* ---------------- أيقونات (SVG خطّي) ---------------- */
  const P = {
    drop: '<path d="M12 3s-6 6.5-6 11a6 6 0 0 0 12 0c0-4.5-6-11-6-11z"/><path d="M9.5 14.5a2.6 2.6 0 0 0 2 2.4"/>',
    shield:
      '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/>',
    flame:
      '<path d="M12 3c1 3 4 5 4 9a4 4 0 0 1-8 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 0-8z"/>',
    sparkle:
      '<path d="M11 3l1.8 4.7L17.5 9.5l-4.7 1.8L11 16l-1.8-4.7L4.5 9.5l4.7-1.8L11 3z"/><path d="M18.5 14l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z"/>',
    wrench:
      '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3.5 17.2a1.8 1.8 0 0 0 2.6 2.6l5.8-5.8a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6z"/>',
    brick:
      '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 10h18M3 15h18M9 5v5M15 10v5M9 15v4"/>',
    window:
      '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M12 3v18M4 12h16"/>',
    truck:
      '<path d="M2 6h11v10H2z"/><path d="M13 9h4l3 3v4h-7z"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>',
    roller:
      '<rect x="4" y="3" width="14" height="5" rx="1.5"/><path d="M18 5.5h2v5h-8v3"/><rect x="10.5" y="13.5" width="3" height="7" rx="1"/>',
    bath: '<path d="M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-2z"/><path d="M6 12V6a2 2 0 0 1 3.5-1.3"/><path d="M7 19l-1 2M17 19l1 2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    utensils:
      '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 3c-2 2-3 5-3 8h3v10"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
    calendar:
      '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.7 7L4 20l1.2-4.5A8 8 0 1 1 21 12z"/>',
    phone:
      '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    back: '<path d="M9 6l6 6-6 6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    robot:
      '<path d="M12 3.2v2.6"/><circle cx="12" cy="2.6" r="1.1" fill="currentColor" stroke="none"/><rect x="4.5" y="6" width="15" height="11.5" rx="4"/><circle cx="9.2" cy="11" r="1.5" fill="currentColor" stroke="none"/><circle cx="14.8" cy="11" r="1.5" fill="currentColor" stroke="none"/><path d="M9.3 14.4h5.4"/><path d="M2.6 10.2v3.4M21.4 10.2v3.4"/><path d="M8 17.5v2.3h8v-2.3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  };
  const ico = (n, s = 24) =>
    `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || P.gear}</svg>`;

  const SERVICE_ICON = {
    "water-leak": "drop",
    insulation: "shield",
    gas: "flame",
    cleaning: "sparkle",
    plumbing: "wrench",
    restoration: "brick",
    "glass-facades": "window",
    moving: "truck",
    painting: "roller",
    bathrooms: "bath",
    maintenance: "gear",
  };
  const FALLBACK_SERVICES = [
    ["كشف وإصلاح تسربات المياه", "drop"],
    ["العزل المائي والحراري", "shield"],
    ["تمديدات الغاز", "flame"],
    ["تنظيف المنازل والشقق", "sparkle"],
    ["أعمال السباكة", "wrench"],
    ["الترميم والصيانة العامة", "brick"],
    ["الزجاج والواجهات", "window"],
    ["نقل العفش", "truck"],
    ["الدهانات والتشطيبات الداخلية", "roller"],
    ["تجديد الحمامات والمطابخ", "bath"],
    ["الصيانة الشاملة للعقارات", "gear"],
  ];

  /* ---------------- CSS ---------------- */
  const css = `
/* ---- شاشة التحميل ---- */
.fx-lock{overflow:hidden!important}
.fx-pre{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;color:#fff;
 background:linear-gradient(160deg,#04101d,#0a1d33 60%,#0f3558);opacity:1;transition:opacity .5s ease}
.fx-pre.out{opacity:0;pointer-events:none}
.fx-pre-box{text-align:center;padding:0 1rem}
.fx-pre-logo{width:92px;height:92px;margin:0 auto 1.1rem;border-radius:50%;overflow:hidden;opacity:0;
 border:2px solid #e3b341;box-shadow:0 0 0 6px rgba(227,179,65,.14);background:#0a1d33;transition:opacity .4s}
.fx-pre-logo.show{opacity:1}
.fx-pre-logo img{width:100%;height:100%;object-fit:cover;display:block}
.fx-pre-name{font-family:'Cairo','Segoe UI',Tahoma,sans-serif;font-weight:900;font-size:1.5rem;min-height:2.2rem;margin-bottom:1rem}
.fx-pre-bar{width:min(220px,64vw);height:4px;margin:0 auto;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden}
.fx-pre-bar i{display:block;height:100%;width:0;margin-left:auto;background:linear-gradient(90deg,#f7d98a,#e3b341);
 transition:width 1.1s cubic-bezier(.2,.7,.2,1)}

/* ---- زرار المساعد ---- */
.fx-ai{position:fixed;bottom:20px;right:20px;z-index:9990;width:60px;height:60px;border:0;border-radius:50%;cursor:pointer;
 display:grid;place-items:center;color:#0a1d33;background:linear-gradient(135deg,#fbe3a3,#e3b341 50%,#a8771a);
 box-shadow:0 10px 28px rgba(168,119,26,.48),inset 0 1px 0 rgba(255,255,255,.55);
 transition:transform .28s cubic-bezier(.34,1.56,.64,1),box-shadow .28s ease;
 animation:fx-float 3.4s ease-in-out infinite}
.fx-ai::before{content:'';position:absolute;inset:-4px;border-radius:50%;border:2px solid rgba(247,217,138,.55);
 pointer-events:none;animation:fx-ring 2.6s ease-out infinite}
.fx-ai svg{width:31px;height:31px;stroke-width:1.95;transition:transform .28s ease}
.fx-ai:hover{transform:translateY(-3px) scale(1.06);box-shadow:0 14px 34px rgba(168,119,26,.6),inset 0 1px 0 rgba(255,255,255,.7)}
.fx-ai:hover svg{transform:rotate(-8deg) scale(1.06)}
.fx-ai:active{transform:scale(.95)}
.fx-live{position:absolute;top:4px;right:4px;width:15px;height:15px;border-radius:50%;background:#2fe27a;
 border:2.5px solid #fff;box-shadow:0 0 0 0 rgba(47,226,122,.7);animation:fx-ping 2.2s infinite}

@keyframes fx-float{
 0%,100%{transform:translateY(0)}
 50%{transform:translateY(-5px)}
}
@keyframes fx-ring{
 0%{transform:scale(.96);opacity:.75}
 75%,100%{transform:scale(1.26);opacity:0}
}
@keyframes fx-ping{
 0%{box-shadow:0 0 0 0 rgba(47,226,122,.75)}
 70%{box-shadow:0 0 0 7px rgba(47,226,122,0)}
 100%{box-shadow:0 0 0 0 rgba(47,226,122,0)}
}
@media(prefers-reduced-motion:reduce){
 .fx-ai,.fx-ai::before,.fx-live{animation:none!important}
 .fx-ai,.fx-ai svg{transition:none!important}
}

/* ---- اللوحة ---- */
.fx-panel{position:fixed;bottom:92px;right:20px;z-index:9991;width:min(330px,calc(100vw - 28px));
 max-height:min(500px,calc(100vh - 118px));overflow:auto;direction:rtl;text-align:right;color:#fff;
 font-family:'Cairo','Segoe UI',Tahoma,sans-serif;background:linear-gradient(170deg,#0f3558,#04101d 70%);
 border:1px solid rgba(247,217,138,.45);border-radius:20px;box-shadow:0 24px 70px rgba(0,0,0,.5);
 opacity:0;visibility:hidden;transition:opacity .2s}
.fx-panel.open{opacity:1;visibility:visible}
.fx-ph{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:.6rem;padding:.65rem .85rem;
 background:rgba(10,29,51,.96);border-bottom:1px solid rgba(247,217,138,.22)}
.fx-ph .lg{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;color:#0a1d33;
 background:linear-gradient(135deg,#fbe3a3,#e3b341)}
.fx-ph b{flex:1;font-size:.95rem;font-weight:900;line-height:1.3}
.fx-ph b small{display:block;color:#8be8ff;font-weight:600;font-size:.7rem}
.fx-x{background:rgba(255,255,255,.1);border:0;color:#fff;width:30px;height:30px;border-radius:50%;cursor:pointer;display:grid;place-items:center}
.fx-x:hover{background:rgba(255,255,255,.2)}
.fx-pb{padding:.85rem}
.fx-steps{display:flex;gap:5px;margin-bottom:.6rem}
.fx-steps i{flex:1;height:4px;border-radius:3px;background:rgba(255,255,255,.15)}
.fx-steps i.on{background:linear-gradient(90deg,#2ec4ff,#e3b341)}
.fx-meta{display:flex;align-items:center;justify-content:space-between;margin-bottom:.45rem;color:#f7d98a;font-weight:700;font-size:.78rem}
.fx-back{display:inline-flex;align-items:center;gap:.25rem;background:none;border:0;color:#8be8ff;font-family:inherit;font-weight:700;font-size:.8rem;cursor:pointer;padding:0}
.fx-back:hover{color:#fff}
.fx-q{font-size:1.15rem;font-weight:900;margin-bottom:.9rem;line-height:1.6}

.fx-grid{display:grid;grid-template-columns:1fr 1fr;gap:.45rem}
.fx-grid.one{grid-template-columns:1fr}
.fx-opt{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:.35rem;text-align:center;cursor:pointer;
 padding:.6rem .35rem;font-family:inherit;font-size:.8rem;font-weight:800;line-height:1.4;color:#fff;
 background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:13px}
.fx-grid.one .fx-opt{flex-direction:row;text-align:right;padding:.5rem .65rem;font-size:.88rem;gap:.6rem}
.fx-ic{flex:none;width:36px;height:36px;border-radius:11px;display:grid;place-items:center;color:#f7d98a;
 background:rgba(227,179,65,.12);border:1px solid rgba(227,179,65,.4)}
.fx-opt:hover{background:rgba(227,179,65,.14);border-color:#e3b341}
.fx-opt:hover .fx-ic{color:#0a1d33;background:linear-gradient(135deg,#fbe3a3,#e3b341);border-color:#e3b341}

.fx-wait{text-align:center;padding:2.2rem 0;font-weight:800;color:#f7d98a}
.fx-ticket{background:rgba(255,255,255,.06);border:1px dashed rgba(247,217,138,.6);border-radius:15px;padding:.7rem .85rem;margin-bottom:.8rem}
.fx-ticket h4{display:flex;align-items:center;gap:.4rem;color:#f7d98a;font-weight:900;margin-bottom:.45rem;font-size:.92rem}
.fx-row{display:flex;align-items:center;gap:.55rem;padding:.32rem 0;font-weight:700;font-size:.84rem;border-top:1px solid rgba(255,255,255,.08)}
.fx-row:first-of-type{border-top:0}
.fx-row .fx-ic{width:30px;height:30px;border-radius:9px}
.fx-row small{display:block;color:#8be8ff;font-weight:600;font-size:.68rem;line-height:1.2}
.fx-act{display:flex;gap:.35rem;flex-wrap:wrap}
.fx-act a,.fx-act button{flex:1;min-width:auto;display:inline-flex;align-items:center;justify-content:center;gap:.3rem;text-decoration:none;cursor:pointer;
 font-family:inherit;font-weight:800;font-size:.76rem;padding:.42rem .6rem;border-radius:999px;border:1px solid rgba(247,217,138,.5);color:#fff;background:transparent}
.fx-act .go{background:linear-gradient(135deg,#2fe27a,#1ebe5d);border:0;color:#04101d}

/* ---- روبوت + فقاعات + نموذج البيانات ---- */
.fx-bot{display:flex;gap:.5rem;align-items:flex-start;margin-bottom:.75rem}
.fx-bot .av{flex:none;width:32px;height:32px;border-radius:10px;display:grid;place-items:center;color:#0a1d33;
 background:linear-gradient(135deg,#fbe3a3,#e3b341);box-shadow:0 4px 12px rgba(0,0,0,.25)}
.fx-bot .bb{background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.14);border-radius:16px 4px 16px 16px;
 padding:.5rem .75rem;font-weight:700;line-height:1.7;font-size:.84rem}
.fx-bot .bb b{color:#f7d98a;font-weight:900}
.fx-field{margin-bottom:.65rem}
.fx-field label{display:block;font-weight:800;font-size:.78rem;color:#f7d98a;margin-bottom:.25rem}
.fx-field .w{position:relative}
.fx-field .w svg{position:absolute;right:11px;top:50%;margin-top:-9px;color:#8be8ff}
.fx-field input{width:100%;padding:.6rem 2.4rem .6rem .75rem;font-family:inherit;font-size:14px;font-weight:600;color:#fff;
 background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.18);border-radius:12px;outline:none}
.fx-field input::placeholder{color:rgba(255,255,255,.45)}
.fx-field input:focus{border-color:#e3b341;background:rgba(255,255,255,.11)}
.fx-err{min-height:1.2rem;color:#ffb4a8;font-weight:700;font-size:.8rem;margin-bottom:.3rem}
.fx-submit{width:100%;padding:.65rem;border:0;border-radius:999px;cursor:pointer;font-family:inherit;font-size:.92rem;font-weight:900;
 color:#0a1d33;background:linear-gradient(135deg,#fbe3a3,#e3b341 50%,#a8771a);box-shadow:0 8px 20px rgba(168,119,26,.35)}

/* ---- شاشة تجهيز الطلب (4 ثوانٍ) ---- */
.fx-prog2{height:5px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden;margin:.1rem 0 .8rem}
.fx-prog2 i{display:block;height:100%;width:0;margin-left:auto;background:linear-gradient(90deg,#f7d98a,#e3b341);transition:width 4s linear}
.fx-stat{display:flex;align-items:center;gap:.5rem;font-weight:700;font-size:.82rem;color:rgba(255,255,255,.45);padding:.26rem 0}
.fx-stat .d{flex:none;width:18px;height:18px;border-radius:50%;border:1.5px solid rgba(255,255,255,.28);display:grid;place-items:center;color:#04101d}
.fx-stat .d svg{opacity:0}
.fx-stat.ok{color:#fff}
.fx-stat.ok .d{background:#2fe27a;border-color:#2fe27a}
.fx-stat.ok .d svg{opacity:1}
@media(max-width:600px){.fx-ai{bottom:16px;right:12px;width:54px;height:54px}.fx-ai svg{width:28px;height:28px}.fx-panel{right:12px;bottom:82px}.fx-field input{font-size:16px}}
`;
  const style = document.createElement("style");
  style.textContent = css;
  (document.head || root).appendChild(style);

  /* ---------------- شاشة التحميل ---------------- */
  let seen = false;
  try {
    seen = sessionStorage.getItem("fx-pre") === "1";
  } catch (e) {
    /* ignore */
  }

  if (!seen) {
    root.classList.add("fx-lock");
    const pre = document.createElement("div");
    pre.className = "fx-pre";
    pre.innerHTML =
      '<div class="fx-pre-box"><div class="fx-pre-logo"></div><div class="fx-pre-name"></div><div class="fx-pre-bar"><i></i></div></div>';
    root.appendChild(pre);
    const bar = pre.querySelector(".fx-pre-bar i");
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        bar.style.width = "85%";
      }),
    );

    ready(() => {
      const c = cfg();
      const nameEl = pre.querySelector(".fx-pre-name");
      const logoEl = pre.querySelector(".fx-pre-logo");
      const strong = $(".logo-text strong");
      nameEl.textContent = (
        (c && c.companyName) ||
        (strong ? strong.textContent : document.title.split(/[-|—–]/)[0])
      ).trim();
      const img = $(".logo img");
      const icon = $('link[rel~="icon"]');
      const src =
        (c && c.logoUrl) ||
        (img ? img.currentSrc || img.src : icon ? icon.href : "");
      if (src) {
        const i = new Image();
        i.alt = "";
        i.onload = () => {
          logoEl.appendChild(i);
          logoEl.classList.add("show");
        };
        i.src = src;
      }
    });

    const t0 = performance.now();
    let loaded = document.readyState === "complete",
      done = false;
    const finish = () => {
      if (done) return;
      done = true;
      try {
        sessionStorage.setItem("fx-pre", "1");
      } catch (e) {
        /* ignore */
      }
      bar.style.transition = "width .25s ease";
      bar.style.width = "100%";
      setTimeout(() => {
        pre.classList.add("out");
        root.classList.remove("fx-lock");
        setTimeout(() => pre.remove(), 550);
      }, 250);
    };
    const check = () => {
      const el = performance.now() - t0;
      if (loaded && el > 700) return finish();
      if (el > 2500) return finish();
      setTimeout(check, 80);
    };
    addEventListener("load", () => {
      loaded = true;
    });
    check();
  }

  /* ---------------- مساعد الطلب الذكي ---------------- */
  ready(() => {
    const c = cfg();
    const esc = (v) =>
      String(v).replace(
        /[&<>"']/g,
        (m) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[m],
      );
    const services =
      c && Array.isArray(c.services) && c.services.length
        ? c.services.map((s) => ({
            label: s.name,
            icon: s.icon || SERVICE_ICON[s.id] || "gear",
          }))
        : FALLBACK_SERVICES.map(([label, icon]) => ({ label, icon }));

    // خطوات الاختيار (والخطوة الأخيرة نموذج الاسم والعنوان)
    const CH = [
      {
        k: "الخدمة",
        t: "مرحباً بك 👋 أنا <b>مساعدك الذكي</b>، سأجهّز طلبك في 4 خطوات سريعة.<br>ما الخدمة التي تحتاجها؟",
        o: services,
      },
      {
        k: "المكان",
        t: "ممتاز! أين موقع العمل؟",
        o: [
          { label: "حمام", icon: "bath" },
          { label: "مطبخ", icon: "utensils" },
          { label: "سطح / عزل", icon: "layers" },
          { label: "فيلا أو شقة كاملة", icon: "home" },
        ],
      },
      {
        k: "الأولوية",
        t: "ما مدى استعجال الطلب؟",
        one: true,
        o: [
          { label: "عاجل — اليوم", icon: "bolt" },
          { label: "خلال أيام", icon: "calendar" },
          { label: "استفسار وعرض سعر", icon: "chat" },
        ],
      },
    ];
    const TOTAL = CH.length + 1;

    // رقم الواتساب والاتصال من config.js، وإلا من الأزرار الموجودة في الصفحة
    const digits = (v) => String(v || "").replace(/\D/g, "");
    const waDom = $('a[href*="wa.me"], a[href*="whatsapp.com"]');
    const telDom = $('a[href^="tel:"]');
    const waNum =
      digits(c && c.whatsapp) ||
      (waDom ? (waDom.href.match(/wa\.me\/(\d+)/) || [])[1] : "");
    const telHref =
      c && c.phone
        ? "tel:" + String(c.phone).replace(/[^\d+]/g, "")
        : telDom
          ? telDom.getAttribute("href")
          : "";
    const strong = $(".logo-text strong");
    const brand = (
      (c && c.companyName) ||
      (strong ? strong.textContent : document.title.split(/[-|—–]/)[0])
    ).trim();

    const store = {
      get() {
        try {
          return JSON.parse(localStorage.getItem("fx-cust") || "{}");
        } catch (e) {
          return {};
        }
      },
      set(v) {
        try {
          localStorage.setItem("fx-cust", JSON.stringify(v));
        } catch (e) {
          /* ignore */
        }
      },
    };

    const btn = document.createElement("button");
    btn.className = "fx-ai";
    btn.setAttribute("aria-label", "المساعد الذكي");
    btn.innerHTML = ico("robot", 31) + '<span class="fx-live"></span>';
    const panel = document.createElement("div");
    panel.className = "fx-panel";
    if (!(window.SUPABASE && window.SUPABASE.chat)) document.body.append(btn, panel);

    let ans = {},
      ansIcon = {},
      i = 0,
      token = 0;
    const head = `<div class="fx-ph"><span class="lg">${ico("robot", 22)}</span><b>المساعد الذكي<small>متصل الآن — جهّز طلبك في ثوانٍ</small></b><button class="fx-x" aria-label="إغلاق">${ico("close", 18)}</button></div>`;
    const bar = (n) =>
      '<div class="fx-steps">' +
      Array.from(
        { length: TOTAL },
        (_, k) => `<i class="${k <= n ? "on" : ""}"></i>`,
      ).join("") +
      "</div>";
    const meta = (n) =>
      `<div class="fx-meta"><span>الخطوة ${n + 1} من ${TOTAL}</span>${n > 0 ? `<button class="fx-back" id="fxBack">${ico("back", 14)}رجوع</button>` : "<span></span>"}</div>`;
    const bot = (t) =>
      `<div class="fx-bot"><span class="av">${ico("robot", 20)}</span><div class="bb">${t}</div></div>`;

    function render(html) {
      panel.innerHTML = head + '<div class="fx-pb">' + html + "</div>";
      panel.querySelector(".fx-x").onclick = () =>
        panel.classList.remove("open");
      panel.scrollTop = 0;
    }
    function wireBack() {
      const bk = $("#fxBack", panel);
      if (bk)
        bk.onclick = () => {
          i--;
          ask();
        };
    }
    function ask() {
      if (i >= CH.length) return form();
      const s = CH[i];
      render(
        bar(i) +
          meta(i) +
          bot(s.t) +
          `<div class="fx-grid${s.one ? " one" : ""}">` +
          s.o
            .map(
              (o, n) =>
                `<button class="fx-opt" data-n="${n}"><span class="fx-ic">${ico(o.icon, 19)}</span><span>${esc(o.label)}</span></button>`,
            )
            .join("") +
          "</div>",
      );
      wireBack();
      $$(".fx-opt", panel).forEach(
        (b) =>
          (b.onclick = () => {
            const o = s.o[+b.dataset.n];
            ans[s.k] = o.label;
            ansIcon[s.k] = o.icon;
            i++;
            ask();
          }),
      );
    }
    function form() {
      const saved = store.get();
      render(
        bar(i) +
          meta(i) +
          bot(
            "أوشكنا على الانتهاء! أخبرنا <b>باسمك ورقمك وعنوانك</b> ليتواصل معك الفريق.",
          ) +
          `<div class="fx-field"><label for="fxName">الاسم الكريم</label><div class="w">${ico("user", 17)}<input id="fxName" type="text" autocomplete="name" maxlength="60" placeholder="مثال: محمد العتيبي" value="${esc(ans["الاسم"] || saved.name || "")}"></div></div>` +
          `<div class="fx-field"><label for="fxPhone">رقم الجوال</label><div class="w">${ico("phone", 17)}<input id="fxPhone" type="tel" autocomplete="tel" maxlength="20" placeholder="05xxxxxxxx" value="${esc(ans["الجوال"] || saved.phone || "")}"></div></div>` +
          `<div class="fx-field"><label for="fxAddr">العنوان</label><div class="w">${ico("pin", 17)}<input id="fxAddr" type="text" autocomplete="street-address" maxlength="120" placeholder="المدينة - الحي - الشارع" value="${esc(ans["العنوان"] || saved.addr || "")}"></div></div>` +
          '<div class="fx-err" id="fxErr"></div><button class="fx-submit" id="fxSend">متابعة وتجهيز الطلب</button>',
      );
      wireBack();
      const nameI = $("#fxName", panel),
        addrI = $("#fxAddr", panel),
        phoneI = $("#fxPhone", panel),
        err = $("#fxErr", panel);
      const send = () => {
        const n = nameI.value.trim(),
          a = addrI.value.trim();
        if (n.length < 2) {
          err.textContent = "يرجى كتابة اسمك.";
          nameI.focus();
          return;
        }
        const p = phoneI.value.trim();
        if (p.replace(/\D/g, "").length < 7) {
          err.textContent = "يرجى كتابة رقم الجوال.";
          phoneI.focus();
          return;
        }
        if (a.length < 3) {
          err.textContent = "يرجى كتابة العنوان (المدينة والحي).";
          addrI.focus();
          return;
        }
        ans["الاسم"] = n;
        ansIcon["الاسم"] = "user";
        ans["العنوان"] = a;
        ansIcon["العنوان"] = "pin";
        ans["الجوال"] = p;
        ansIcon["الجوال"] = "phone";
        store.set({ name: n, addr: a, phone: p });
        processing();
      };
      $("#fxSend", panel).onclick = send;
      [nameI, phoneI, addrI].forEach((el) =>
        el.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            send();
          }
        }),
      );
    }
    function processing() {
      const run = ++token;
      const steps = [
        "التحقق من بيانات الطلب",
        "تجهيز تفاصيل الخدمة",
        "إنشاء رقم الطلب والفاتورة",
      ];
      render(
        bot("جارٍ تجهيز طلبك… <b>يرجى الانتظار</b>") +
          '<div class="fx-prog2"><i id="fxPg"></i></div>' +
          steps
            .map(
              (t) =>
                `<div class="fx-stat"><span class="d">${ico("tick", 11)}</span>${t}</div>`,
            )
            .join(""),
      );
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const pg = $("#fxPg", panel);
          if (pg) pg.style.width = "100%";
        }),
      );
      const st = $$(".fx-stat", panel);
      [1300, 2600, 3900].forEach((ms, n) =>
        setTimeout(() => {
          if (run === token && st[n]) st[n].classList.add("ok");
        }, ms),
      );
      const id = "FX-" + Math.floor(1000 + Math.random() * 9000);
      const save = window.cmsEnabled
        ? window
            .cmsSubmit({
              source: "assistant",
              name: ans["الاسم"],
              phone: ans["الجوال"],
              city: ans["العنوان"],
              service: ans["الخدمة"],
              place: ans["المكان"],
              priority: ans["الأولوية"],
              details: null,
            })
            .then(
              (code) => code,
              () => false,
            )
        : Promise.resolve(null);
      const wait = new Promise((r) => setTimeout(r, 4000));
      Promise.all([save, wait]).then(([code]) => {
        if (run !== token) return;
        const saved = code === null ? null : code !== false;
        result(code || id, saved);
        if (saved && code)
          window.showTicket(code, [
            ["الاسم", ans["الاسم"]],
            ["الجوال", ans["الجوال"]],
            ["الخدمة", ans["الخدمة"]],
          ]);
      });
    }
    function result(id, saved) {
      const urgent = ans["الأولوية"].startsWith("عاجل");
      const first = ans["الاسم"].split(/\s+/)[0];
      const msg = `السلام عليكم، أرغب في طلب خدمة من ${brand}:\n• الاسم: ${ans["الاسم"]}\n• العنوان: ${ans["العنوان"]}\n• الخدمة: ${ans["الخدمة"]}\n• المكان: ${ans["المكان"]}\n• الأولوية: ${ans["الأولوية"]}\n• رقم الطلب: ${id}`;
      let links = "";
      if (waNum && saved !== true)
        links += `<a class="go" target="_blank" rel="noopener" href="https://wa.me/${waNum}?text=${encodeURIComponent(msg)}">${ico("chat", 14)}إرسال عبر واتساب</a>`;
      if (telHref) links += `<a href="${telHref}">${ico("phone", 14)}اتصال</a>`;
      const row = (k) =>
        `<div class="fx-row"><span class="fx-ic">${ico(ansIcon[k], 16)}</span><span><small>${k}</small>${esc(ans[k])}</span></div>`;
      render(
        bot(
          saved === true
            ? `شكراً <b>${esc(first)}</b>، تم استلام طلبك ✅ وسنتواصل معك قريباً.`
            : saved === false
              ? `تعذر تسجيل الطلب يا <b>${esc(first)}</b>، أرسله عبر واتساب أو اتصل بنا.`
              : `شكراً <b>${esc(first)}</b>، طلبك جاهز! اضغط إرسال عبر واتساب لتأكيده.`,
        ) +
          `<div class="fx-ticket"><h4>${ico("check", 18)}${saved === true ? "رقم المتابعة" : "فاتورة الطلب"} ${id}</h4>${row("الخدمة")}${row("المكان")}${row("الأولوية")}${row("الاسم")}${row("العنوان")}` +
          `<div class="fx-row" style="font-size:.88rem;color:#8be8ff">التصنيف: ${urgent ? "أولوية عالية" : "عادي"}</div></div>` +
          `<div class="fx-act">${links}${saved === true ? '<a href="' + (location.pathname.includes("/services/") ? "../" : "") + 'track.html">تابع حالة طلبك</a>' : ""}<button id="fxAgain">طلب جديد</button></div>`,
      );
      $("#fxAgain", panel).onclick = () => {
        token++;
        ans = {};
        ansIcon = {};
        i = 0;
        ask();
      };
    }
    btn.onclick = () => {
      if (!panel.classList.contains("open")) {
        token++;
        ans = {};
        ansIcon = {};
        i = 0;
        ask();
      }
      panel.classList.toggle("open");
    };
  });
})();
