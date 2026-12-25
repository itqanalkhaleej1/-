(function () {
  var S = window.SUPABASE || {};
  if (!S.chat || !S.url) return;
  var WA = "966579465223", history = [], busy = false;
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    n.className = cls || "";
    if (text) n.textContent = text;
    return n;
  }
  var btn = el("button", "ch-btn"), box = el("div", "ch-box"),
    log = el("div", "ch-log"), row = el("div", "ch-row"), input = el("input"),
    send = el("button", "", "➤"), wa = el("a", "ch-wa", "واتساب");
  box.hidden = true;
  input.maxLength = 600;
  input.placeholder = "اكتب مشكلتك بأي طريقة…";
btn.innerHTML = `
<svg viewBox="0 0 64 64" width="38" height="38"
fill="none" stroke="currentColor" stroke-width="2.8"
stroke-linecap="round" stroke-linejoin="round"
aria-hidden="true">

<path d="M32 9V4"/>
<circle cx="32" cy="3" r="2" fill="currentColor"/>

<rect x="11" y="16" width="42" height="34" rx="12"/>

<path d="M22 29h.01M42 29h.01" stroke-width="5"/>

<path d="M24 39h16"/>
<path d="M6 28v10M58 28v10"/>

<path d="M23 50v5M41 50v5"/>
</svg>
`;  btn.setAttribute("aria-label", "المساعد الذكي");
  send.setAttribute("aria-label", "إرسال");
  var head = el("div", "ch-head"), close = el("button", "ch-x", "✕"), chips = el("div", "ch-chips");
  close.setAttribute("aria-label", "إغلاق");
var avatar = el("span", "ch-av");

avatar.innerHTML = `
<svg viewBox="0 0 64 64" width="27" height="27"
fill="none" stroke="currentColor" stroke-width="3"
stroke-linecap="round" stroke-linejoin="round"
aria-hidden="true">

<path d="M32 9V4"/>
<circle cx="32" cy="3" r="2" fill="currentColor"/>

<rect x="11" y="16" width="42" height="34" rx="12"/>

<path d="M22 29h.01M42 29h.01" stroke-width="5"/>
<path d="M24 39h16"/>
<path d="M6 28v10M58 28v10"/>
<path d="M23 50v5M41 50v5"/>

</svg>
`;

head.append(avatar, el("b", "", "مستشار إتقان"), close);
  close.onclick = function () { box.hidden = true; };
  wa.target = "_blank";
  wa.rel = "noopener";
  function link(text) {
    wa.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(text);
  }
  function say(who, text) {
    log.append(el("p", "ch-" + who, text));
    log.scrollTop = log.scrollHeight;
  }
  link("السلام عليكم، أحتاج خدمة");
  row.append(input, send);
  var order = el("button", "ch-act", "📝 اطلب خدمة");
  order.type = "button";
  order.onclick = function () { openForm(); };
  var bar = el("div", "ch-bar");
  bar.append(order, wa);
  box.append(head, log, chips, bar, row);
  document.body.append(box, btn);
  
// ضبط نافذة الشات مع لوحة مفاتيح الموبايل
function updateChatViewport() {
    if (!window.visualViewport) return;

    var viewport = window.visualViewport;

    document.documentElement.style.setProperty(
        "--chat-vv-height",
        viewport.height + "px"
    );

    var bottomSpace = Math.max(
        0,
        window.innerHeight - viewport.height - viewport.offsetTop
    );

    document.documentElement.style.setProperty(
        "--chat-vv-bottom",
        bottomSpace + "px"
    );
}

if (window.visualViewport) {
    updateChatViewport();

    window.visualViewport.addEventListener(
        "resize",
        updateChatViewport
    );

    window.visualViewport.addEventListener(
        "scroll",
        updateChatViewport
    );

    window.addEventListener(
        "resize",
        updateChatViewport
    );
}

  
  say("bot", "هلا بك 👋 أنا المساعد الآلي لإتقان الخليج. من فضلك لا تكتب بيانات حساسة. وش المشكلة اللي نقدر نساعدك فيها؟");
  btn.onclick = function () { box.hidden = !box.hidden; if (!box.hidden) { input.focus(); readSite(); } };
  ["عندي تسريب مياه", "أبغى تنظيف للبيت", "أحتاج دهان"].forEach(function (t) {
    var c = el("button", "", t);
    c.onclick = function () { input.value = t; go(); };
    chips.append(c);
  });
  var shown = {}, lastSummary = "", form;
  function services() {
    return typeof siteConfig !== "undefined" ? siteConfig.services : [];
  }
  function offer(id) {
    var svc = services().find(function (x) { return x.id === id; });
    if (!svc || shown[id]) return;
    shown[id] = true;
    var page = el("a", "ch-act", "صفحة خدمة " + svc.name);
    page.href = (location.pathname.indexOf("/services/") > -1 ? "" : "services/") + "service-detail.html?id=" + id;
    page.target = "_blank";
    var ask = el("button", "ch-act", "اطلب الخدمة الآن");
    ask.onclick = function () { openForm(svc.name); };
    log.append(page, ask);
    log.scrollTop = log.scrollHeight;
  }
  function openForm(service) {
    if (form) form.remove();
    form = el("form", "ch-form");
    function field(name, label, min, max, type) {
      var i = el("input");
      i.name = name;
      i.placeholder = label;
      i.setAttribute("aria-label", label);
      i.required = true;
      i.minLength = min;
      i.maxLength = max;
      i.type = type || "text";
      form.append(i);
      return i;
    }
    var name = field("name", "الاسم", 2, 80), phone = field("phone", "رقم الجوال", 7, 25, "tel"),
      city = field("city", "المدينة والحي", 2, 160), ok = el("button", "ch-act", "إرسال الطلب");
    var pick = el("select");
    pick.setAttribute("aria-label", "الخدمة");
    pick.required = true;
    pick.append(new Option("اختر الخدمة", ""));
    services().forEach(function (x) { pick.append(new Option(x.name, x.name)); });
    pick.value = service || "";
    form.append(pick, ok);
    form.onsubmit = function (e) {
      e.preventDefault();
      ok.disabled = true;
      service = pick.value;
      var details = lastSummary || history.filter(function (m) { return m.role === "user"; })
        .map(function (m) { return m.content; }).join(" / ");
      window.cmsSubmit({ source: "assistant", name: name.value.trim(), phone: phone.value.trim(),
        city: city.value.trim(), service: service, details: details.slice(0, 500) })
        .then(function (code) {
          form.remove();
          if (pendingPhoto && code) {
            window.cmsRpc("add_request_photo", { p_code: code, p_phone: phone.value.trim(), p_data: pendingPhoto })
              .then(function (ok) { if (!ok) throw 0; pendingPhoto = ""; })
              .catch(function () { say("bot", "الطلب وصل لكن الصورة ما انحفظت، ابعتها لنا على الواتساب."); });
          }
          setTimeout(rate, 600);
          say("bot", "تم استلام طلبك ✓" + (code ? " رقم المتابعة: " + code : ""));
          link("السلام عليكم، أرسلت طلب " + code + "\nالخدمة: " + service + "\n" + details.slice(0, 500));
        })
        .catch(function () { ok.disabled = false; say("bot", "ما قدرنا نرسل الطلب، جرب مرة ثانية أو راسلنا واتساب."); });
    };
    log.append(form);
    log.scrollTop = log.scrollHeight;
  }
  var rated = false;
  function rate() {
    if (rated) return;
    rated = true;
    var card = el("div", "ch-rate"), stars = el("div");
    card.append(el("b", "", "قيّمنا ⭐ كيف كانت المحادثة؟"), stars);
    [1, 2, 3, 4, 5].forEach(function (n) {
      var s = el("button", "", "★");
      s.type = "button";
      s.setAttribute("aria-label", n + " من 5");
      s.onclick = function () {
        [].forEach.call(stars.children, function (c, i) { c.className = i < n ? "on" : ""; c.disabled = true; });
        fetch(S.url.replace(/\/+$/, "") + "/rest/v1/chat_ratings", {
          method: "POST",
          headers: { apikey: S.anonKey, "Content-Type": "application/json", Prefer: "return=minimal" },
          body: JSON.stringify({ stars: n }),
        })
          .then(function (r) { if (!r.ok) throw 0; card.append(el("small", "", "شكراً لتقييمك 🌟")); })
          .catch(function () {
            card.append(el("small", "", "تعذر حفظ التقييم، جرب مرة ثانية."));
            [].forEach.call(stars.children, function (c) { c.disabled = false; });
          });
      };
      stars.append(s);
    });
    var later = el("a", "", "بعد إتمام الخدمة قيّم شغلنا من صفحة متابعة الطلب");
    later.href = (location.pathname.indexOf("/services/") > -1 ? "../" : "") + "track.html";
    card.append(later);
    log.append(card);
    log.scrollTop = log.scrollHeight;
  }
  var photo = "", file = el("input"), clip = el("button", "", "📷");
  file.type = "file";
  file.accept = "image/*";
  file.hidden = true;
  clip.type = "button";
  clip.setAttribute("aria-label", "أرفق صورة للمشكلة");
  clip.onclick = function () { file.click(); };
  row.prepend(clip, file);
  file.onchange = function () {
    var f = file.files[0];
    if (!f) return;
    var img = new Image(), url = URL.createObjectURL(f);
    img.onload = function () {
      var k = Math.min(1, 1000 / Math.max(img.width, img.height)), c = el("canvas");
      c.width = img.width * k;
      c.height = img.height * k;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      file.value = "";
      var data = c.toDataURL("image/jpeg", 0.7);
      if (data.length > 500000) data = c.toDataURL("image/jpeg", 0.4);
      if (busy) return say("bot", "استنى الرد وبعدين ابعت الصورة.");
      photo = data;
      input.value = input.value.trim() || "هذي صورة المشكلة";
      go();
    };
    img.onerror = function () { say("bot", "ما قدرت أفتح الصورة، جرب صورة ثانية."); };
    img.src = url;
  };
  var pendingPhoto = "";
  var ASK = /واتس|وتس|تيك|انستا|إنستا|انستغرام|سناب|سوشيال|تواصل|اتواصل|اتصل|تليفون|تلفون|رقمكم|رقمك|رقم (بت|التواصل|الشرك|للتواصل)|حسابكم|حساباتكم|صفحتكم|whats|tik|insta|snap|phone|contact/i;
  function contacts() {
    var c = typeof siteConfig !== "undefined" ? siteConfig : {}, so = c.social || {},
      num = String(c.whatsapp || WA).replace(/\D/g, ""), tel = c.phone || "+" + WA,
      wrap = el("div", "ch-links");
    [["📞 اتصال " + tel, "tel:" + tel],
      ["💬 واتساب", "https://wa.me/" + num],
      ["📸 انستقرام", so.instagram],
      ["🎵 تيك توك", so.tiktok],
      ["👻 سناب شات", so.snapchat],
      ["📄 صفحة تواصل معنا", (location.pathname.indexOf("/services/") > -1 ? "../" : "") + "contact.html"],
    ].forEach(function (x) {
      if (!x[1]) return;
      var a = el("a", "", x[0]);
      a.href = x[1];
      a.target = "_blank";
      a.rel = "noopener";
      wrap.append(a);
    });
    log.append(wrap);
    log.scrollTop = log.scrollHeight;
  }
  var siteText;
  function readSite() {
    if (siteText) return siteText;
    var base = location.pathname.indexOf("/services/") > -1 ? "../" : "", seen = {};
    var pages = ["contact", "index", "about", "services", "consultation", "gallery", "track", "verify"];
    siteText = Promise.all(pages.map(function (p) {
      return fetch(base + p + ".html")
        .then(function (r) { return r.ok ? r.text() : ""; })
        .catch(function () { return ""; });
    })).then(function (all) {
      var out = [];
      all.forEach(function (html, i) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        doc.querySelectorAll("h1,h2,h3,h4,p,li,summary,address,td").forEach(function (n) {
          var t = n.textContent.replace(/\s+/g, " ").trim();
          if (t.length > 8 && !seen[t]) { seen[t] = 1; out.push("[" + pages[i] + "] " + t); }
        });
      });
      return out.join("\n").slice(0, 9000);
    });
    return siteText;
  }
  function go() {
    var t = input.value.trim();
    if (!t || busy) return;
    busy = true;
    input.value = "";
    say("me", t);
    var image = photo;
    photo = "";
    if (image) {
      pendingPhoto = image;
      var shot = el("img", "ch-shot");
      shot.src = image;
      shot.alt = "صورتك";
      log.append(shot);
    }
    chips.hidden = true;
    var asked = ASK.test(t);
    // سؤال تواصل قصير: نرد فوراً بالروابط من غير ما ننتظر الذكاء الاصطناعي
    if (asked && !image && t.length <= 60) {
      var answer = "أكيد 👌 هذي كل طرق التواصل معنا:";
      history.push({ role: "assistant", content: answer });
      say("bot", answer);
      contacts();
      busy = false;
      return;
    }
    var typing = el("p", "ch-bot ch-typing");
    typing.append(el("i"), el("i"), el("i"));
    log.append(typing);
    log.scrollTop = log.scrollHeight;
    history.push({ role: "user", content: t });
    link("السلام عليكم، طلبي: " + history.filter(function (m) { return m.role === "user"; })
      .map(function (m) { return m.content; }).join(" / ").slice(0, 700));
    readSite().then(function (site) { return fetch(S.url.replace(/\/+$/, "") + "/functions/v1/chat", {
      method: "POST",
      headers: { apikey: S.anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history, image: image.split(",")[1] || "", site: site }),
    }); })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) {
        history.push({ role: "assistant", content: d.reply });
        say("bot", d.reply);
        if (asked) contacts();
        if (d.summary) lastSummary = d.summary;
        if (d.service) offer(d.service);
        if (d.summary) {
          link("السلام عليكم، ملخص طلبي:\n" + d.summary);
          say("bot", "جهزت ملخص طلبك، اضغط زر الواتساب تحت وأرسله لنا.");
          rate();
        }
      })
      .catch(function () { say("bot", "المساعد غير متاح الآن، تقدر ترسل طلبك على الواتساب."); })
      .finally(function () { busy = false; typing.remove(); });
  }
  send.onclick = go;
  input.onkeydown = function (e) { if (e.key === "Enter") go(); };
})();
