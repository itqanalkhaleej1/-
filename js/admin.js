(() => {
  "use strict";
  const S = window.SUPABASE || {};
  const base = (S.url || "").replace(/\/+$/, "");
  const $ = (id) => document.getElementById(id);
  const clone = (v) => JSON.parse(JSON.stringify(v));

  // بناء العناصر: النصوص دايماً textContent عشان بيانات الزوار ماتتنفذش ككود
  function h(tag, props, ...kids) {
    const n = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else if (k in n && k !== "list") n[k] = v;
      else n.setAttribute(k, v);
    });
    n.append(...kids.flat().filter((x) => x != null && x !== false));
    return n;
  }
  let toastTimer;
  function toast(text) {
    $("toast").textContent = text;
    $("toast").hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      $("toast").hidden = true;
    }, 4000);
  }

  /* ---------- الاتصال بـ Supabase ---------- */
  let session = null,
    owner = false,
    perms = [];
  const full = () => owner || perms.includes("work");
  const can = (k) =>
    owner || k === "account" || perms.includes(k === "invoices" ? "work" : k);
  try {
    session = JSON.parse(localStorage.getItem("etqan-admin"));
  } catch (e) {
    /* ignore */
  }
  function setSession(s) {
    session = s;
    try {
      s
        ? localStorage.setItem("etqan-admin", JSON.stringify(s))
        : localStorage.removeItem("etqan-admin");
    } catch (e) {
      /* ignore */
    }
    if (s && bio.get()) bio.set({ ...bio.get(), rt: s.refresh_token }); // التوكن بيتجدد كل مرة
  }

  /* ---------- الدخول بالوجه / البصمة (قفل على الجهاز) ---------- */
  const bio = {
    get() {
      try {
        return JSON.parse(localStorage.getItem("etqan-bio"));
      } catch (e) {
        return null;
      }
    },
    set(v) {
      try {
        v
          ? localStorage.setItem("etqan-bio", JSON.stringify(v))
          : localStorage.removeItem("etqan-bio");
      } catch (e) {
        /* ignore */
      }
    },
    supported: () =>
      !!(
        window.PublicKeyCredential &&
        navigator.credentials &&
        window.isSecureContext
      ),
    b64: (b) => btoa(String.fromCharCode(...new Uint8Array(b))),
    unb64: (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0)),
    async enable() {
      const cred = await navigator.credentials.create({
        publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(32)),
          rp: { name: "Etqan Admin" },
          user: {
            id: crypto.getRandomValues(new Uint8Array(16)),
            name: "admin",
            displayName: "مدير الموقع",
          },
          pubKeyCredParams: [
            { type: "public-key", alg: -7 },
            { type: "public-key", alg: -257 },
          ],
          authenticatorSelection: {
            authenticatorAttachment: "platform",
            userVerification: "required",
          },
          timeout: 60000,
        },
      });
      bio.set({ id: bio.b64(cred.rawId), rt: session.refresh_token });
    },
    async verify() {
      await navigator.credentials.get({
        publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(32)),
          allowCredentials: [
            { type: "public-key", id: bio.unb64(bio.get().id) },
          ],
          userVerification: "required",
          timeout: 60000,
        },
      });
    },
  };
  async function auth(grant, body) {
    const r = await fetch(`${base}/auth/v1/token?grant_type=${grant}`, {
      method: "POST",
      headers: { apikey: S.anonKey, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error("auth");
    setSession(await r.json());
  }
  async function api(path, opts = {}, retry = true) {
    const r = await fetch(base + path, {
      ...opts,
      headers: {
        apikey: S.anonKey,
        Authorization: "Bearer " + session.access_token,
        "Content-Type": "application/json",
        ...opts.headers,
      },
    });
    if (r.status === 401 && retry) {
      try {
        await auth("refresh_token", { refresh_token: session.refresh_token });
      } catch (e) {
        logout();
        throw e;
      }
      return api(path, opts, false);
    }
    if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    const t = await r.text();
    return t ? JSON.parse(t) : null;
  }

  /* ---------- المحتوى ---------- */
  let content = {},
    dirty = false;
  const pages = {
    index: "الرئيسية",
    about: "من نحن",
    services: "خدماتنا",
    gallery: "معرض الأعمال",
    consultation: "حجز استشارة",
    contact: "تواصل معنا",
    "services/service-detail": "تفاصيل الخدمة",
  };
  async function save(key, value) {
    await api("/rest/v1/site_content?on_conflict=key", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({
        key,
        value,
        updated_at: new Date().toISOString(),
      }),
    });
    content[key] = clone(value);
    dirty = false;
    toast("تم الحفظ ✅");
  }
  function saveBar(fn, extra) {
    const b = h(
      "button",
      {
        className: "primary",
        type: "button",
        onclick: async () => {
          b.disabled = true;
          try {
            await fn();
          } catch (e) {
            console.error(e);
            toast("فشل الحفظ، حاول تاني");
          }
          b.disabled = false;
        },
      },
      "حفظ التغييرات",
    );
    return h("div", { className: "savebar" }, b, extra);
  }
  addEventListener("beforeunload", (e) => {
    if (dirty) e.preventDefault();
  });

  async function upload(file) {
    if (file.size > 50 * 1024 * 1024) throw new Error("الملف أكبر من 50 ميجا");
    const ext = (file.name.split(".").pop() || "bin")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    await api("/storage/v1/object/media/" + name, {
      method: "POST",
      headers: { "Content-Type": file.type },
      body: file,
    });
    return `${base}/storage/v1/object/public/media/${name}`;
  }

  /* ---------- حقول ---------- */
  function field(obj, [key, label, type, options]) {
    const change = (v) => {
      obj[key] = v;
      dirty = true;
    };
    if (type === "select") {
      const sel = h(
        "select",
        { onchange: () => change(sel.value) },
        options().map(([v, t]) => h("option", { value: v }, t)),
      );
      if (obj[key] == null) obj[key] = sel.value;
      sel.value = obj[key];
      return h("label", {}, label, sel);
    }
    if (type === "area" || type === "lines") {
      const t = h("textarea", {
        value: type === "lines" ? (obj[key] || []).join("\n") : obj[key] || "",
      });
      t.oninput = () =>
        change(
          type === "lines"
            ? t.value
                .split("\n")
                .map((x) => x.trim())
                .filter(Boolean)
            : t.value,
        );
      return h("label", {}, label, t);
    }
    const input = h("input", {
      value: obj[key] || "",
      oninput: () => change(input.value.trim()),
    });
    if (type !== "image" && type !== "video")
      return h("label", {}, label, input);
    input.dir = "ltr";
    input.placeholder = "رابط، أو ارفع ملف";
    const thumb =
      type === "image"
        ? h("img", {
            className: "thumb",
            src: obj[key] || "",
            alt: "",
            hidden: !obj[key],
          })
        : null;
    input.addEventListener("input", () => {
      if (thumb) {
        thumb.src = input.value;
        thumb.hidden = !input.value;
      }
    });
    const file = h("input", {
      type: "file",
      accept: type + "/*",
      onchange: async () => {
        if (!file.files[0]) return;
        toast("جارٍ الرفع…");
        try {
          input.value = await upload(file.files[0]);
          input.dispatchEvent(new Event("input"));
          toast("تم الرفع، دوس حفظ");
        } catch (e) {
          console.error(e);
          toast("فشل رفع الملف");
        }
      },
    });
    return h(
      "label",
      {},
      label,
      h(
        "div",
        { className: "row" },
        thumb,
        h("div", { className: "grow" }, input),
      ),
      file,
    );
  }

  /* ---------- محرر القوائم ---------- */
  function listEditor(items, fields, makeNew, addLabel) {
    const box = h("div", { style: "display:grid;gap:.8rem" });
    const move = (i, d) => {
      const [x] = items.splice(i, 1);
      items.splice(i + d, 0, x);
      dirty = true;
      draw();
    };
    function draw() {
      box.replaceChildren(
        ...items.map((item, i) =>
          h(
            "div",
            { className: "card" },
            h(
              "div",
              { className: "row" },
              h(
                "b",
                { className: "grow" },
                `${i + 1}. ${item.name || item.title || item.q || item.label || ""}`,
              ),
              h(
                "button",
                {
                  type: "button",
                  disabled: i === 0,
                  onclick: () => move(i, -1),
                  title: "لفوق",
                },
                "↑",
              ),
              h(
                "button",
                {
                  type: "button",
                  disabled: i === items.length - 1,
                  onclick: () => move(i, 1),
                  title: "لتحت",
                },
                "↓",
              ),
              h(
                "button",
                {
                  type: "button",
                  className: "danger",
                  onclick: () => {
                    if (confirm("تمسح العنصر ده؟")) {
                      items.splice(i, 1);
                      dirty = true;
                      draw();
                    }
                  },
                },
                "مسح",
              ),
            ),
            fields.map((f) => field(item, f)),
          ),
        ),
        h(
          "button",
          {
            type: "button",
            onclick: () => {
              items.push(makeNew());
              dirty = true;
              draw();
              box.lastChild.previousSibling.scrollIntoView();
            },
          },
          "+ " + addLabel,
        ),
      );
    }
    draw();
    return box;
  }

  /* ---------- الطلبات ---------- */
  const STATUS = {
    new: "جديد",
    accepted: "مقبول",
    contacted: "تم التواصل",
    in_progress: "جاري التنفيذ",
    done: "خلص",
    rejected: "مرفوض",
    cancelled: "ملغي",
  };
  let requests = [],
    period = "",
    statsBox = null,
    filter = "",
    query = "",
    lastId = null,
    reqList = null;
  const when = (d) =>
    new Date(d).toLocaleString("ar-EG", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  function beep() {
    try {
      const a = new AudioContext(),
        o = a.createOscillator(),
        g = a.createGain();
      o.connect(g);
      g.connect(a.destination);
      g.gain.value = 0.15;
      o.frequency.value = 880;
      o.start();
      o.stop(a.currentTime + 0.35);
    } catch (e) {
      /* ignore */
    }
  }
  async function loadRequests() {
    requests = await api(
      "/rest/v1/requests?select=*&order=created_at.desc&limit=1000",
    );
    const max = requests.reduce((m, r) => Math.max(m, r.id), 0);
    if (lastId !== null && max > lastId) {
      beep();
      toast("وصل طلب جديد 🔔");
      try {
        if (window.Notification && Notification.permission === "granted")
          new Notification("طلب جديد على الموقع");
      } catch (e) {
        /* أندرويد */
      }
    }
    lastId = max;
    const n = requests.filter((r) => r.status === "new").length;
    document.title = (n ? `(${n}) ` : "") + "لوحة التحكم | إتقان الخليج";
  }
  function requestCard(r) {
    const patch = async (body) => {
      try {
        await api("/rest/v1/requests?id=eq." + r.id, {
          method: "PATCH",
          body: JSON.stringify(body),
        });
        Object.assign(r, body);
        toast("تم الحفظ ✅");
      } catch (e) {
        toast("فشل الحفظ");
      }
    };
    const status = h(
      "select",
      {
        onchange: async () => {
          await patch({ status: status.value });
          drawRequests();
        },
      },
      Object.entries(STATUS).map(([v, t]) => h("option", { value: v }, t)),
    );
    status.value = r.status;
    const notes = h("input", {
      value: r.notes || "",
      placeholder: "ملاحظاتك على الطلب",
      onchange: () => patch({ notes: notes.value }),
    });
    const appt = h("input", {
      type: "datetime-local",
      value: toLocal(r.appointment),
      onchange: async () => {
        await patch({
          appointment: appt.value ? new Date(appt.value).toISOString() : null,
        });
        drawRequests();
      },
    });
    const price = h("input", {
      type: "number",
      min: 0,
      step: "any",
      value: r.price ?? "",
      placeholder: "ريال",
      onchange: async () => {
        await patch({ price: price.value === "" ? null : Number(price.value) });
        drawStats();
      },
    });
    const before = requests.filter(
      (x) => x !== r && phoneKey(x.phone) === phoneKey(r.phone),
    ).length;
    const reply = h("input", {
      value: r.reply || "",
      maxLength: 500,
      placeholder: "رسالة يشوفها العميل في صفحة التتبع",
      onchange: () => patch({ reply: reply.value }),
    });
    const decide = async (st) => {
      await patch({ status: st });
      drawRequests();
    };
    const message = () =>
      [
        `أهلاً ${r.name}، بخصوص طلبك من ${content.settings?.companyName || siteConfig.companyName}:`,
        r.status === "accepted"
          ? "تم قبول طلبك ✅"
          : r.status === "rejected"
            ? "نعتذر، لا يمكننا تنفيذ الطلب حالياً."
            : "حالة الطلب: " + STATUS[r.status],
        r.appointment ? "موعد الزيارة: " + when(r.appointment) : "",
        r.reply || "",
        r.code ? "رقم المتابعة: " + r.code : "",
      ]
        .filter(Boolean)
        .join("\n");
    const info = [
      ["رقم المتابعة", r.code],
      ["المدينة / العنوان", r.city],
      ["الخدمة", r.service],
      ["المكان", r.place],
      ["الأولوية", r.priority],
      ["التفاصيل", r.details],
    ];
    if (!full())
      return h(
        "article",
        { className: "card" },
        h(
          "div",
          { className: "row" },
          h("b", { className: "grow" }, r.name),
          h("span", { className: "badge" }, STATUS[r.status]),
          h("span", { className: "muted" }, when(r.created_at)),
        ),
        [
          ...info,
          ["الميعاد", r.appointment && when(r.appointment)],
          ["رد الإدارة", r.reply],
        ]
          .filter((x) => x[1])
          .map(([k, v]) =>
            h(
              "div",
              { className: "pre" },
              h("span", { className: "muted" }, k + ": "),
              v,
            ),
          ),
        h(
          "a",
          {
            className: "btn",
            href: "tel:" + r.phone.replace(/[^\d+]/g, ""),
            dir: "ltr",
          },
          "📞 " + r.phone,
        ),
        can("decide") &&
          r.status === "new" &&
          h(
            "div",
            { className: "row" },
            ...[
              ["accepted", "✓ قبول الطلب", "primary grow"],
              ["rejected", "✕ رفض", "danger grow"],
            ].map(([st, text, cls]) =>
              h(
                "button",
                {
                  type: "button",
                  className: cls,
                  onclick: async () => {
                    if (st === "rejected" && !confirm("ترفض الطلب؟")) return;
                    try {
                      const ok = await api("/rest/v1/rpc/decide_request", {
                        method: "POST",
                        body: JSON.stringify({ p_id: r.id, p_status: st }),
                      });
                      await loadRequests();
                      drawRequests();
                      toast(ok ? "تم ✅" : "حد تاني سبقك على الطلب ده");
                    } catch (e) {
                      console.error(e);
                      toast("فشل الحفظ");
                    }
                  },
                },
                text,
              ),
            ),
          ),
      );
    return h(
      "article",
      { className: "card" + (r.status === "new" ? " new" : "") },
      h(
        "div",
        { className: "row" },
        h("b", { className: "grow" }, r.name),
        h("span", { className: "badge" }, SOURCE[r.source] || r.source),
        before
          ? h("span", { className: "badge" }, `له ${before} طلب تاني`)
          : null,
        h("span", { className: "muted" }, when(r.created_at)),
      ),
      info
        .filter((x) => x[1])
        .map(([k, v]) =>
          h(
            "div",
            { className: "pre" },
            h("span", { className: "muted" }, k + ": "),
            v,
          ),
        ),
      h(
        "div",
        { className: "row" },
        h(
          "a",
          {
            className: "btn primary",
            href: "tel:" + r.phone.replace(/[^\d+]/g, ""),
            dir: "ltr",
          },
          "📞 " + r.phone,
        ),
        h(
          "button",
          { type: "button", onclick: () => openWa(r.phone, message()) },
          "أبلغه بالواتساب",
        ),
        r.location_url &&
          r.location_url.startsWith("https://www.google.com/maps")
          ? h(
              "a",
              {
                className: "btn",
                href: r.location_url,
                target: "_blank",
                rel: "noopener",
              },
              "📍 الموقع",
            )
          : null,
      ),
      r.status === "new"
        ? h(
            "div",
            { className: "row" },
            h(
              "button",
              { className: "primary grow", onclick: () => decide("accepted") },
              "✓ قبول الطلب",
            ),
            h(
              "button",
              {
                className: "danger grow",
                onclick: () => {
                  if (confirm("ترفض الطلب؟")) decide("rejected");
                },
              },
              "✕ رفض",
            ),
          )
        : null,
      h("label", {}, "رد للعميل", reply),
      h(
        "div",
        { className: "row" },
        h("label", { className: "grow" }, "ميعاد الزيارة", appt),
        h("label", { className: "grow" }, "السعر المتفق عليه", price),
      ),
      h(
        "div",
        { className: "row" },
        h("div", { className: "grow" }, status),
        h("div", { className: "grow" }, notes),
        h("button", { type: "button", onclick: () => editRequest(r) }, "✏️ تعديل"),
        h("button", { onclick: () => printList([r]) }, "طباعة"),
        r.status === "done" && r.code
          ? h("button", { type: "button", onclick: () => openWa(r.phone,
              `أهلاً ${r.name}، نتمنى خدمتنا عجبتك. قيّمنا من هنا:\n${new URL("track.html?code=" + r.code, location.href)}\nاكتب رقم جوالك ${r.phone} واضغط متابعة.`) }, "⭐ اطلب تقييم")
          : null,
        r.source === "assistant" && r.code
          ? h("button", { type: "button", onclick: async (e) => {
              const b = e.currentTarget;
              let rows = await api("/rest/v1/request_photos?select=data&code=eq." + encodeURIComponent(r.code));
              if (rows.json) rows = await rows.json();
              if (!rows.length) return toast("مفيش صورة لهذا الطلب");
              b.replaceWith(h("img", { src: rows[0].data, alt: "صورة المشكلة", style: "max-width:100%" }));
            } }, "📷 صورة المشكلة")
          : null,
        h(
          "button",
          { type: "button", className: "primary", onclick: () => invoice(r) },
          "🧾 فاتورة PDF",
        ),
        h(
          "button",
          {
            className: "danger",
            onclick: async () => {
              if (!confirm("تمسح الطلب نهائياً؟")) return;
              try {
                await api("/rest/v1/requests?id=eq." + r.id, {
                  method: "DELETE",
                });
                requests = requests.filter((x) => x !== r);
                drawRequests();
              } catch (e) {
                toast("فشل المسح");
              }
            },
          },
          "مسح",
        ),
      ),
    );
  }
  const SOURCE = { form: "نموذج", assistant: "المساعد الذكي", manual: "يدوي" };
  // رقم العميل بالصيغة الدولية عشان الشات يفتح على طول
  const waNumber = (p) => {
    let n = String(p ?? "")
      .replace(/[٠-٩۰-۹]/g, (c) =>
        "٠١٢٣٤٥٦٧٨٩".indexOf(c) >= 0
          ? "٠١٢٣٤٥٦٧٨٩".indexOf(c)
          : "۰۱۲۳۴۵۶۷۸۹".indexOf(c),
      )
      .replace(/\D/g, "")
      .replace(/^00/, "");
    n = n.replace(/^(966|971|965|974|973|968)0/, "$1").replace(/^200/, "20");
    if (/^0?5\d{8}$/.test(n)) return "966" + n.slice(-9);
    if (/^01[0125]\d{8}$/.test(n)) return "20" + n.slice(1);
    return n;
  };
  const openWa = (phone, text) => {
    const n = waNumber(phone);
    if (n.length < 11) return toast("رقم العميل ناقص أو غلط، راجعه");
    window.open(
      "https://wa.me/" + n + "?text=" + encodeURIComponent(text),
      "_blank",
      "noopener",
    );
  };
  const phoneKey = (p) => p.replace(/\D/g, "").slice(-9);
  const day = (d) => new Date(d).toDateString();
  const toLocal = (d) => {
    if (!d) return "";
    const x = new Date(d);
    return new Date(x - x.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  };
  const PERIODS = {
    "": ["كل الوقت", () => true],
    today: ["طلبات النهارده", (r) => day(r.created_at) === day(Date.now())],
    week: [
      "آخر 7 أيام",
      (r) => Date.now() - new Date(r.created_at) < 7 * 864e5,
    ],
    month: [
      "آخر 30 يوم",
      (r) => Date.now() - new Date(r.created_at) < 30 * 864e5,
    ],
    visits: [
      "زيارات النهارده وبكرة",
      (r) =>
        r.appointment &&
        [day(Date.now()), day(Date.now() + 864e5)].includes(day(r.appointment)),
    ],
  };
  function visible() {
    const q = query.trim().toLowerCase();
    const list = requests.filter(
      (r) =>
        (!filter || r.status === filter) &&
        PERIODS[period][1](r) &&
        (!q ||
          [r.name, r.phone, r.city, r.service, r.details, r.notes]
            .join(" ")
            .toLowerCase()
            .includes(q)),
    );
    if (period === "visits")
      list.sort((a, b) => new Date(a.appointment) - new Date(b.appointment));
    return list;
  }
  function drawStats() {
    if (!statsBox) return;
    const count = (f) => requests.filter(f).length;
    const total = requests
      .filter((r) => r.status === "done" && PERIODS.month[1](r))
      .reduce((t, r) => t + Number(r.price || 0), 0);
    const tile = (label, value, st, pr) =>
      h(
        "button",
        {
          className: "tile",
          onclick: () => {
            filter = st;
            period = pr;
            show("requests");
          },
        },
        h("b", {}, String(value)),
        h("span", {}, label),
      );
    statsBox.replaceChildren(
      tile(
        "جديد",
        count((r) => r.status === "new"),
        "new",
        "",
      ),
      tile("النهارده", count(PERIODS.today[1]), "", "today"),
      tile("زيارات قريبة", count(PERIODS.visits[1]), "", "visits"),
      tile(
        "جاري التنفيذ",
        count((r) => r.status === "in_progress"),
        "in_progress",
        "",
      ),
      ...(full()
        ? [
            tile(
              "ريال من طلبات 30 يوم خلصت",
              total.toLocaleString("en"),
              "done",
              "month",
            ),
          ]
        : []),
      weekChart(),
    );
  }
  function weekChart() {
    const days = [6, 5, 4, 3, 2, 1, 0].map((n) => {
      const d = new Date(Date.now() - n * 864e5);
      return [
        d.toLocaleDateString("ar-EG", { weekday: "short" }),
        requests.filter((r) => day(r.created_at) === day(d)).length,
      ];
    });
    const max = Math.max(1, ...days.map((d) => d[1]));
    return h(
      "div",
      { className: "card chart" },
      h("b", {}, "طلبات آخر 7 أيام"),
      h(
        "div",
        { className: "bars" },
        days.map(([name, n]) =>
          h(
            "div",
            {},
            h("b", {}, String(n)),
            h("i", { style: `height:${(n / max) * 80 + 3}px` }),
            h("small", {}, name),
          ),
        ),
      ),
    );
  }
  function drawRequests() {
    drawStats();
    if (!reqList) return;
    const list = visible();
    reqList.replaceChildren(
      ...(list.length
        ? list.map(requestCard)
        : [h("p", { className: "card muted" }, "مفيش طلبات هنا.")]),
    );
  }
  function printList(list) {
    const rows = list.map((r) =>
      h(
        "tr",
        {},
        [
          when(r.created_at),
          r.name,
          r.phone,
          r.city,
          r.service,
          r.details,
          STATUS[r.status],
          r.appointment ? when(r.appointment) : "",
          r.price ?? "",
        ].map((v) => h("td", {}, String(v ?? ""))),
      ),
    );
    $("print").replaceChildren(
      h("h2", {}, siteConfig.companyName + " - الطلبات"),
      h(
        "table",
        {},
        h(
          "tr",
          {},
          [
            "التاريخ",
            "الاسم",
            "الجوال",
            "المدينة",
            "الخدمة",
            "التفاصيل",
            "الحالة",
            "الميعاد",
            "السعر",
          ].map((t) => h("th", {}, t)),
        ),
        rows,
      ),
    );
    window.print();
  }
  const money = (n) =>
    n.toLocaleString("en", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + " ريال";
  const sum = (d) =>
    d.items.reduce(
      (t, i) => t + (Number(i.qty) || 0) * (Number(i.price) || 0),
      0,
    );
  async function invoice(r) {
    let saved;
    try {
      saved = (await api("/rest/v1/invoices?request_id=eq." + r.id))[0];
    } catch (e) {
      return toast("شغّل ملف features.sql الأول");
    }
    const d = saved
      ? saved.data
      : {
          name: r.name,
          phone: r.phone,
          city: r.city || "",
          items: [
            {
              name: r.service || "خدمة",
              qty: "1",
              price: String(r.price ?? ""),
            },
          ],
          discount: "",
        };
    tab = "invoice";
    run++;
    reqList = null;
    statsBox = null;
    $("title").textContent = "فاتورة " + r.name;
    const save = h(
      "button",
      {
        type: "button",
        className: "primary",
        onclick: async () => {
          const net = sum(d) - (Number(d.discount) || 0);
          if (!d.items.length || net < 0) return toast("راجع البنود والخصم");
          save.disabled = true;
          try {
            const [row] = await api(
              "/rest/v1/invoices?on_conflict=request_id",
              {
                method: "POST",
                headers: {
                  Prefer: "resolution=merge-duplicates,return=representation",
                },
                body: JSON.stringify({ request_id: r.id, data: d }),
              },
            );
            dirty = false;
            await printInvoice(row);
          } catch (e) {
            console.error(e);
            toast("فشل حفظ الفاتورة");
          }
          save.disabled = false;
        },
      },
      "حفظ وتحميل PDF",
    );
    $("view").replaceChildren(
      h(
        "div",
        { className: "card" },
        field(d, ["tech", "اسم الفني اللي نفّذ الشغل"]),
      ),
      listEditor(
        d.items,
        [
          ["name", "البند"],
          ["qty", "الكمية"],
          ["price", "سعر الوحدة"],
          ["warranty", "الضمان بالشهور (سيبه فاضي لو مفيش)"],
        ],
        () => ({ name: "", qty: "1", price: "", warranty: "" }),
        "بند جديد",
      ),
      h("div", { className: "card" }, field(d, ["discount", "الخصم (ريال)"])),
      h(
        "div",
        { className: "row" },
        save,
        h(
          "button",
          {
            type: "button",
            onclick: () => {
              dirty = false;
              show("requests");
            },
          },
          "رجوع للطلبات",
        ),
      ),
    );
    dirty = false;
  }
  function warrantyEnd(start, months) {
    var n = parseInt(String(months || "").replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }), 10);
    if (!(n > 0)) return null;
    var d = new Date(start), day = d.getDate();
    d.setMonth(d.getMonth() + n);
    if (d.getDate() !== day) d.setDate(0);
    d.setHours(23, 59, 59);
    return d;
  }
  function editRequest(r) {
    const box = h("div", { className: "sheet", style: "overflow:auto" });
    const inputs = {};
    const rows = [
      ["name", "الاسم"],
      ["phone", "رقم الجوال"],
      ["city", "المدينة / العنوان"],
      ["service", "الخدمة"],
      ["details", "التفاصيل"],
    ].map(([key, label]) => {
      const el = h(key === "details" ? "textarea" : "input", {});
      el.value = r[key] || "";
      inputs[key] = el;
      return h("label", {}, label, el);
    });
    const save = h("button", { type: "button", className: "primary grow" }, "حفظ التعديل");
    save.onclick = async () => {
      const next = {};
      for (const k in inputs) next[k] = inputs[k].value.trim();
      if (next.name.length < 2 || next.phone.replace(/\D/g, "").length < 7)
        return toast("راجع الاسم ورقم الجوال");
      save.disabled = true;
      try {
        const done = await api("/rest/v1/requests?id=eq." + r.id, {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify(next),
        });
        if (!done.length) throw new Error("no rows");
      } catch (e) {
        console.error(e);
        save.disabled = false;
        return toast("تعذر حفظ التعديل");
      }
      // لو له فاتورة محفوظة، حدّث بياناتها كمان
      try {
        const [inv] = await api("/rest/v1/invoices?request_id=eq." + r.id);
        if (inv) {
          const data = { ...inv.data, name: next.name, phone: next.phone, city: next.city };
          data.items = data.items.map((i) =>
            i.name === r.service && next.service ? { ...i, name: next.service } : i,
          );
          await api("/rest/v1/invoices?id=eq." + inv.id, {
            method: "PATCH",
            body: JSON.stringify({ data }),
          });
        }
        toast("اتحفظ التعديل");
      } catch (e) {
        console.error(e);
        toast("الطلب اتعدل، بس الفاتورة ما اتحدثتش. افتحها واحفظها");
      }
      Object.assign(r, next);
      box.remove();
      show("requests");
    };
    box.append(
      h(
        "div",
        { className: "card", style: "max-height:92vh;overflow:auto" },
        h("b", {}, "تعديل بيانات الطلب"),
        rows,
        h("div", { className: "row" }, save,
          h("button", { type: "button", onclick: () => box.remove() }, "إلغاء")),
      ),
    );
    document.body.append(box);
  }
  const invNo = (id) => "INV-" + String(id).padStart(5, "0");
  async function printInvoice(row) {
    const d = row.data,
      co = content.settings || {},
      no = invNo(row.id);
    const logo = h("img", { src: co.logoUrl || siteConfig.logoUrl, alt: "" });
    const tr = (tag, cells) =>
      h(
        "tr",
        {},
        cells.map((t) => h(tag, {}, String(t))),
      );
    const total = sum(d),
      off = Number(d.discount) || 0;
    // ختم خاص بكل فاتورة: زخرفته مولدة من كود التحقق، ورمزه يظهر في صفحة التحقق
    const sealCode = String(row.token || "")
      .replace(/-/g, "")
      .slice(0, 8)
      .toUpperCase();
    const seal = sealCode
      ? h("img", {
          src: sealImage(
            sealCode,
            co.companyName || siteConfig.companyName,
            no,
            money(total - off),
          ),
          alt: "ختم",
          style: "width:200px;height:200px",
        })
      : null;
    if (seal) await seal.decode().catch(() => {});
    const sign = h("img", { src: window.SIGNATURE, alt: "توقيع المحاسب", style: "width:100px" });
    await sign.decode().catch(() => {});
    let qr = null;
    if (row.token && window.qrcode) {
      const q = window.qrcode(0, "Q");
      q.addData(new URL("verify.html?t=" + row.token, location.href).href);
      q.make();
      qr = h("img", {
        src: q.createDataURL(10, 20),
        alt: "QR",
        style: "width:170px;height:170px;image-rendering:pixelated",
      });
    }
    const line = (k, v, cls) =>
      h("div", { className: cls || "" }, h("span", {}, k), h("b", {}, v));
    $("print").replaceChildren(
      h(
        "div",
        { className: "inv", dir: "rtl" },
        h(
          "div",
          { className: "inv-head" },
          h(
            "div",
            {},
            h("h1", {}, co.companyName || siteConfig.companyName),
            h("p", {}, co.tagline || siteConfig.tagline),
          ),
          logo,
        ),
        h(
          "div",
          { className: "inv-meta" },
          h(
            "div",
            {},
            h("small", {}, "فاتورة إلى"),
            h("b", {}, d.name),
            h("p", { dir: "ltr" }, d.phone),
            h("p", {}, d.city || ""),
          ),
          h(
            "div",
            {},
            h("small", {}, "رقم الفاتورة"),
            h("b", { dir: "ltr" }, no),
            h(
              "p",
              {},
              new Date(row.created_at).toLocaleDateString("ar-EG", {
                dateStyle: "long",
              }),
            ),
            d.tech ? h("p", {}, "الفني: " + d.tech) : null,
          ),
        ),
        h(
          "table",
          {},
          tr("th", ["البند", "الكمية", "سعر الوحدة", "المبلغ", "الضمان حتى"]),
          d.items.map((i) =>
            tr("td", [
              i.name,
              i.qty,
              money(Number(i.price) || 0),
              money((Number(i.qty) || 0) * (Number(i.price) || 0)),
              warrantyEnd(row.created_at, i.warranty)?.toLocaleDateString("ar-EG") || "بدون",
            ]),
          ),
        ),
        h(
          "div",
          { className: "inv-sum" },
          line("المجموع", money(total)),
          off ? line("الخصم", money(off)) : null,
          line("الإجمالي", money(total - off), "inv-total"),
        ),
        h(
          "div",
          { className: "inv-foot" },
          h(
            "div",
            { style: "display:flex;justify-content:space-around;align-items:center;border:2px solid #e3b341;border-radius:16px;padding:14px;margin-bottom:10px" },
            seal,
            qr && h("div", {}, qr, h("p", {}, "امسح الكود للتحقق من الفاتورة")),
          ),
          h("div", { style: "width:220px;margin-inline-start:auto;text-align:center" },
            h("b", {}, "توقيع المحاسب"), h("br"), sign),
          h("p", {}, "شكراً لثقتكم بنا"),
          h("p", { dir: "ltr" }, co.phone || siteConfig.phone),
        ),
      ),
    );
    try {
      await logo.decode();
    } catch (e) {
      logo.remove();
    }
    if (qr) await qr.decode().catch(() => {});
    const box = $("print");
    toast("جارٍ تجهيز الفاتورة…");
    box.className = "shot";
    let pdf;
    try {
      await document.fonts.ready;
      const canvas = await window.html2canvas(box, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        windowWidth: 794,
      });
      const tall = (210 * canvas.height) / canvas.width;
      pdf = new window.jspdf.jsPDF("p", "mm", [210, tall]);
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, 210, tall);
    } catch (e) {
      return toast("تعذر عمل ملف PDF، تأكد من النت وحاول تاني");
    } finally {
      box.className = "";
    }
    const file = new File([pdf.output("blob")], no + ".pdf", {
      type: "application/pdf",
    });
    const text =
      `أهلاً ${d.name}، دي فاتورتك رقم ${no} من ${co.companyName || siteConfig.companyName} بإجمالي ${money(total - off)}.` +
      (row.token
        ? "\nللتحقق: " +
          new URL("verify.html?t=" + row.token, location.href).href
        : "");
    const sheet = h("div", { className: "sheet" });
    const can = navigator.canShare && navigator.canShare({ files: [file] });
    sheet.append(
      h(
        "div",
        { className: "card" },
        h("b", {}, "الفاتورة " + no + " جاهزة"),
        h(
          "button",
          {
            type: "button",
            className: "primary",
            onclick: () => pdf.save(file.name),
          },
          "تحميل PDF",
        ),
        can
          ? h(
              "button",
              {
                type: "button",
                onclick: () =>
                  navigator.share({ files: [file], text }).catch(() => {}),
              },
              "إرسال ملف PDF (اختار واتساب ثم العميل)",
            )
          : null,
        h(
          "button",
          {
            type: "button",
            onclick: () => {
              if (!can) pdf.save(file.name);
              openWa(d.phone, text);
            },
          },
          can ? "فتح شات العميل برسالة" : "تحميل وفتح شات العميل (ارفق الملف)",
        ),
        h("button", { type: "button", onclick: () => sheet.remove() }, "إغلاق"),
      ),
    );
    document.body.append(sheet);
  }
  function addRequestForm() {
    const row = {};
    const fields = [
      ["name", "اسم العميل"],
      ["phone", "رقم الجوال"],
      ["city", "المدينة"],
      [
        "service",
        "الخدمة",
        "select",
        () => [
          ...(content.services || siteConfig.services).map((s) => [
            s.name,
            s.name,
          ]),
          ["أخرى", "أخرى"],
        ],
      ],
      ["details", "التفاصيل", "area"],
    ];
    const inputs = fields.map((f) => field(row, f));
    dirty = false;
    const add = h(
      "button",
      {
        className: "primary",
        type: "button",
        onclick: async () => {
          if (
            (row.name || "").length < 2 ||
            (row.phone || "").replace(/\D/g, "").length < 7
          )
            return toast("اكتب الاسم ورقم الجوال");
          add.disabled = true;
          try {
            await api("/rest/v1/requests", {
              method: "POST",
              body: JSON.stringify({
                ...row,
                source: "manual",
                code: Math.random()
                  .toString(36)
                  .slice(2, 8)
                  .toUpperCase()
                  .padEnd(6, "X"),
              }),
            });
            dirty = false;
            await show("requests");
            toast("تم إضافة الطلب ✅");
          } catch (e) {
            console.error(e);
            toast("فشل الإضافة، اتأكد إنك شغلت upgrade.sql");
            add.disabled = false;
          }
        },
      },
      "إضافة الطلب",
    );
    return h(
      "details",
      { className: "card" },
      h("summary", {}, "+ طلب جديد (عميل اتصل بالتليفون)"),
      inputs,
      add,
    );
  }
  async function accountView(view) {
    if (bio.supported()) {
      const on = !!bio.get();
      const btn = h(
        "button",
        {
          className: on ? "" : "primary",
          type: "button",
          onclick: async () => {
            try {
              if (on) {
                bio.set(null);
                toast("اتلغى الدخول بالوجه");
              } else {
                await bio.enable();
                toast("اتفعّل ✅ المرة الجاية ادخل بالوجه");
              }
              show("account");
            } catch (e) {
              console.error(e);
              toast("ماتفعّلش. اتأكد إن الموبايل عليه قفل بالوجه أو البصمة.");
            }
          },
        },
        on ? "إلغاء الدخول بالوجه" : "تفعيل الدخول بالوجه / البصمة",
      );
      view.append(
        h(
          "div",
          { className: "card" },
          h("b", {}, "الدخول بالوجه / البصمة"),
          h(
            "p",
            { className: "muted" },
            on
              ? "مفعّل على الجهاز ده. لو دخلت من جهاز تاني فعّله هناك كمان."
              : "بتدخل بالإيميل وكلمة السر المرة دي، وبعدها بتدخل بالوجه أو البصمة على الجهاز ده.",
          ),
          btn,
        ),
      );
    }
    const pass = h("input", { type: "password", autocomplete: "new-password" });
    view.append(
      h(
        "div",
        { className: "card" },
        h("label", {}, "كلمة سر جديدة (8 حروف على الأقل)", pass),
        h(
          "button",
          {
            className: "primary",
            type: "button",
            onclick: async () => {
              if (pass.value.length < 8) return toast("كلمة السر قصيرة");
              try {
                await api("/auth/v1/user", {
                  method: "PUT",
                  body: JSON.stringify({ password: pass.value }),
                });
                pass.value = "";
                toast("اتغيرت ✅");
              } catch (e) {
                console.error(e);
                toast("فشل تغيير كلمة السر");
              }
            },
          },
          "تغيير كلمة السر",
        ),
      ),
    );
    if (!owner) return;
    let tg = {};
    try {
      tg =
        (await api("/rest/v1/private_settings?select=value&key=eq.telegram"))[0]
          ?.value || {};
    } catch (e) {
      return view.append(
        h(
          "p",
          { className: "card danger" },
          "تنبيه تليجرام محتاج تشغل ملف upgrade.sql الأول.",
        ),
      );
    }
    const inputs = [
      ["token", "Bot Token (من BotFather)"],
      ["chat", "Chat ID"],
    ].map((f) => field(tg, f));
    dirty = false;
    view.append(
      h(
        "div",
        { className: "card" },
        h("b", {}, "تنبيه تليجرام بكل طلب جديد"),
        inputs,
        h(
          "button",
          {
            className: "primary",
            type: "button",
            onclick: async () => {
              try {
                await api("/rest/v1/private_settings?on_conflict=key", {
                  method: "POST",
                  headers: { Prefer: "resolution=merge-duplicates" },
                  body: JSON.stringify({ key: "telegram", value: tg }),
                });
                dirty = false;
                const ok = await api("/rest/v1/rpc/test_telegram", {
                  method: "POST",
                  body: "{}",
                });
                toast(
                  ok
                    ? "اتحفظ، وبعتنا رسالة تجربة"
                    : "راجع الـ Token والـ Chat ID",
                );
              } catch (e) {
                console.error(e);
                toast("فشل الحفظ");
              }
            },
          },
          "حفظ وإرسال تجربة",
        ),
      ),
    );
  }

  function exportCsv() {
    const cols = [
      "code",
      "reply",
      "created_at",
      "name",
      "phone",
      "city",
      "service",
      "place",
      "priority",
      "details",
      "status",
      "appointment",
      "price",
      "notes",
      "location_url",
    ];
    const cell = (v) => {
      let s = String(v == null ? "" : v);
      if (/^[=+\-@]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const csv =
      "\ufeff" +
      [
        cols.join(","),
        ...visible().map((r) => cols.map((c) => cell(r[c])).join(",")),
      ].join("\r\n");
    const a = h("a", {
      href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })),
      download: "requests.csv",
    });
    a.click();
  }

  /* ---------- النصوص ---------- */
  const docs = {};
  async function pageDoc(p) {
    if (!docs[p])
      docs[p] = new DOMParser().parseFromString(
        await (await fetch(p + ".html", { cache: "no-store" })).text(),
        "text/html",
      );
    return docs[p];
  }
  function plain(node) {
    let out = "";
    node.childNodes.forEach((c) => {
      if (c.nodeType === 3) out += c.textContent;
      else if (c.nodeType === 1 && c.tagName !== "I")
        out += c.tagName === "BR" ? " " : `*${c.textContent}*`;
    });
    return out.replace(/\s+/g, " ").trim();
  }
  let textPage = "index";
  async function textsView(view) {
    const doc = await pageDoc(textPage);
    const draft = clone(content.texts || {});
    const items = new Map();
    const slug = textPage.split("/").pop();
    items.set(`meta.${slug}.title`, [
      "عنوان الصفحة (في المتصفح وجوجل)",
      doc.title,
    ]);
    const desc = doc.querySelector('meta[name="description"]');
    if (desc)
      items.set(`meta.${slug}.desc`, ["وصف الصفحة في جوجل", desc.content]);
    doc.querySelectorAll("[data-t],[data-tp]").forEach((n) => {
      if (n.dataset.t) items.set(n.dataset.t, ["", plain(n)]);
      if (n.dataset.tp)
        items.set(n.dataset.tp, ["مثال داخل الخانة", n.placeholder]);
    });
    const pick = h(
      "select",
      {
        onchange: () => {
          textPage = pick.value;
          show("texts");
        },
      },
      Object.entries(pages).map(([v, t]) => h("option", { value: v }, t)),
    );
    pick.value = textPage;
    const inputs = [...items].map(([key, [label, def]]) => {
      const t = h("textarea", {
        value: draft[key] || def,
        rows: def.length > 70 ? 3 : 1,
        style: "min-height:0",
        oninput: () => {
          dirty = true;
          if (!t.value.trim() || t.value === def) delete draft[key];
          else draft[key] = t.value;
        },
      });
      return h("label", {}, label, t);
    });
    view.append(
      h("label", {}, "اختار الصفحة", pick),
      h(
        "p",
        { className: "muted" },
        "الكلام اللي بين نجمتين *كده* بيظهر ملون. لو فضّيت خانة بترجع للنص الأصلي. النصوص المتكررة (القائمة والفوتر) بتتغير في كل الصفحات.",
      ),
      h("div", { className: "card" }, inputs),
      saveBar(() => save("texts", draft)),
    );
  }

  /* ---------- باقي التبويبات ---------- */
  const current = (key) => clone(content[key] || siteConfig[key]);
  function listView(view, key, items, fields, makeNew, addLabel) {
    view.append(
      listEditor(items, fields, makeNew, addLabel),
      saveBar(() => save(key, items)),
    );
  }
  const ICONS = [
    ["gear", "ترس"],
    ["drop", "مياه"],
    ["shield", "عزل"],
    ["flame", "غاز"],
    ["sparkle", "تنظيف"],
    ["wrench", "سباكة"],
    ["brick", "ترميم"],
    ["window", "زجاج"],
    ["truck", "نقل"],
    ["roller", "دهان"],
    ["bath", "حمام"],
    ["bolt", "كهرباء"],
    ["home", "بيت"],
  ];
  const OLD_ICONS = {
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

  const views = {
    requests: [
      "الطلبات",
      async (view) => {
        await loadRequests();
        const sel = h(
          "select",
          {
            onchange: () => {
              filter = sel.value;
              drawRequests();
            },
          },
          h("option", { value: "" }, "كل الحالات"),
          Object.entries(STATUS).map(([v, t]) => h("option", { value: v }, t)),
        );
        sel.value = filter;
        const search = h("input", {
          type: "search",
          value: query,
          placeholder: "بحث بالاسم أو الرقم…",
          oninput: () => {
            query = search.value;
            drawRequests();
          },
        });
        const range = h(
          "select",
          {
            onchange: () => {
              period = range.value;
              drawRequests();
            },
          },
          Object.entries(PERIODS).map(([v, [t]]) =>
            h("option", { value: v }, t),
          ),
        );
        range.value = period;
        reqList = h("div", { style: "display:grid;gap:.8rem" });
        statsBox = h("div", { className: "tiles" });
        view.append(statsBox, ...(full() ? [addRequestForm()] : []));
        view.append(
          h(
            "div",
            { className: "row" },
            h("div", { className: "grow" }, search),
            h("div", {}, sel),
            h("div", {}, range),
            full() && h("button", { onclick: exportCsv }, "تصدير Excel (CSV)"),
            full() &&
              h("button", { onclick: () => printList(visible()) }, "طباعة"),
            window.Notification && Notification.permission === "default"
              ? h(
                  "button",
                  {
                    onclick: (e) => {
                      Notification.requestPermission();
                      e.target.remove();
                    },
                  },
                  "🔔 فعّل الإشعارات",
                )
              : null,
          ),
          reqList,
        );
        drawRequests();
      },
    ],
    texts: ["النصوص", textsView],
    services: [
      "الخدمات",
      (view) => {
        const items = current("services");
        items.forEach((s) => {
          s.icon = s.icon || OLD_ICONS[s.id] || "gear";
        });
        listView(
          view,
          "services",
          items,
          [
            ["name", "اسم الخدمة"],
            ["description", "الوصف", "area"],
            ["features", "المميزات (كل ميزة في سطر)", "lines"],
            ["image1", "الصورة الأولى", "image"],
            ["image2", "الصورة التانية", "image"],
            ["icon", "الأيقونة في المساعد", "select", () => ICONS],
          ],
          () => ({
            id: "s" + Date.now().toString(36),
            name: "",
            description: "",
            features: [],
            image1: "",
            image2: "",
            icon: "gear",
          }),
          "خدمة جديدة",
        );
      },
    ],
    gallery: [
      "المعرض",
      (view) => {
        const cats = current("galleryCategories"),
          items = current("gallery");
        const catRows = Object.entries(cats).map(([id, name]) => ({
          id,
          name,
        }));
        const catBox = h(
          "div",
          { className: "card" },
          h("b", {}, "أقسام المعرض"),
          listEditor(
            catRows,
            [["name", "اسم القسم"]],
            () => ({ id: "c" + Date.now().toString(36), name: "" }),
            "قسم جديد",
          ),
          saveBar(async () => {
            await save(
              "galleryCategories",
              Object.fromEntries(
                catRows.filter((c) => c.name).map((c) => [c.id, c.name]),
              ),
            );
            show("gallery");
          }),
        );
        view.append(catBox, h("h3", {}, "الصور والفيديوهات"));
        listView(
          view,
          "gallery",
          items,
          [
            ["title", "العنوان"],
            ["category", "القسم", "select", () => Object.entries(cats)],
            ["image", "صورة", "image"],
            ["video", "أو فيديو (سيب الصورة فاضية)", "video"],
          ],
          () => ({
            category: Object.keys(cats)[0] || "",
            title: "",
            image: "",
          }),
          "صورة / فيديو",
        );
      },
    ],
    beforeAfter: [
      "قبل وبعد",
      (view) =>
        listView(
          view,
          "beforeAfter",
          current("beforeAfter"),
          [
            ["title", "العنوان"],
            ["location", "المدينة"],
            ["before", "صورة قبل", "image"],
            ["after", "صورة بعد", "image"],
          ],
          () => ({ title: "", location: "", before: "", after: "" }),
          "مشروع جديد",
        ),
    ],
    faq: [
      "الأسئلة الشائعة",
      async (view) => {
        const doc = await pageDoc("index");
        const items = content.faq
          ? clone(content.faq)
          : [...doc.querySelectorAll(".faq-item")].map((n) => ({
              q: n.querySelector(".faq-q").textContent.trim(),
              a: n.querySelector(".faq-a").textContent.trim(),
            }));
        listView(
          view,
          "faq",
          items,
          [
            ["q", "السؤال"],
            ["a", "الإجابة", "area"],
          ],
          () => ({ q: "", a: "" }),
          "سؤال جديد",
        );
      },
    ],
    stats: [
      "الأرقام",
      async (view) => {
        const doc = await pageDoc("index");
        const items = content.stats
          ? clone(content.stats)
          : [...doc.querySelectorAll(".stat-item")].map((n) => ({
              value: n.querySelector("h3").textContent.trim(),
              label: n.querySelector("p").textContent.trim(),
              icon: n.querySelector("i").className,
            }));
        listView(
          view,
          "stats",
          items,
          [
            ["value", "الرقم (مثال: +215)"],
            ["label", "الوصف"],
          ],
          () => ({ value: "", label: "", icon: "fas fa-star" }),
          "رقم جديد",
        );
      },
    ],
    team: [
      "الفريق والصلاحيات",
      async (view) => {
        const rpc = (n, b) =>
          api("/rest/v1/rpc/" + n, {
            method: "POST",
            body: JSON.stringify(b || {}),
          });
        const NAMES = {
          work: "كل شغل الطلبات والفواتير (من غير الموقع)",
          requests: "يشوف الطلبات",
          decide: "يقبل ويرفض الطلبات",
          ...Object.fromEntries(
            [
              "texts",
              "services",
              "gallery",
              "beforeAfter",
              "faq",
              "stats",
              "settings",
            ].map((k) => [k, "يعدّل: " + views[k][0]]),
          ),
        };
        const list = await rpc("list_team");
        const email = h("input", { type: "email", dir: "ltr" });
        const pass = h("input", {
          type: "text",
          dir: "ltr",
          autocomplete: "off",
        });
        const checks = Object.entries(NAMES).map(([k, t]) => [
          k,
          h("input", { type: "checkbox", checked: k === "requests" }),
          t,
        ]);
        const save = h(
          "button",
          {
            className: "primary",
            type: "button",
            onclick: async () => {
              const chosen = checks
                .filter((c) => c[1].checked)
                .map((c) => c[0]);
              if (chosen.includes("work"))
                ["requests", "decide"].forEach((k) => {
                  if (!chosen.includes(k)) chosen.push(k);
                });
              if (chosen.includes("decide") && !chosen.includes("requests"))
                chosen.push("requests");
              if (!email.value || !chosen.length)
                return toast("اكتب الإيميل واختار صلاحية");
              save.disabled = true;
              try {
                if (
                  !(await rpc("set_perms", {
                    p_email: email.value,
                    p_perms: chosen,
                  }))
                ) {
                  if (pass.value.length < 8) {
                    save.disabled = false;
                    return toast("حساب جديد: اكتب كلمة سر 8 حروف على الأقل");
                  }
                  await api("/functions/v1/team", {
                    method: "POST",
                    body: JSON.stringify({
                      email: email.value.trim(),
                      password: pass.value,
                      perms: chosen,
                    }),
                  });
                  await rpc("set_perms", {
                    p_email: email.value,
                    p_perms: chosen,
                  });
                }
                await show("team");
                toast("تم الحفظ ✅");
              } catch (e) {
                console.error(e);
                toast("فشل الحفظ: " + e.message.slice(0, 120));
                save.disabled = false;
              }
            },
          },
          "حفظ",
        );
        view.append(
          h(
            "div",
            { className: "card" },
            h("b", {}, "إضافة شخص أو تعديل صلاحياته"),
            h("label", {}, "الإيميل", email),
            h("label", {}, "كلمة السر (للحساب الجديد بس)", pass),
            checks.map(([, c, t]) => h("label", { className: "check" }, c, t)),
            save,
          ),
          ...list.map((m) =>
            h(
              "div",
              { className: "card" },
              h("b", { className: "pre" }, m.email),
              h(
                "span",
                { className: "muted" },
                m.role === "owner"
                  ? "أدمن أساسي: كل الصلاحيات"
                  : m.perms.map((p) => NAMES[p]).join("، "),
              ),
              m.role !== "owner" &&
                h(
                  "div",
                  { className: "row" },
                  h(
                    "button",
                    {
                      type: "button",
                      onclick: () => {
                        email.value = m.email;
                        checks.forEach(([k, c]) => {
                          c.checked = m.perms.includes(k);
                        });
                        email.scrollIntoView({ block: "center" });
                      },
                    },
                    "تعديل",
                  ),
                  h(
                    "button",
                    {
                      type: "button",
                      className: "danger",
                      onclick: async () => {
                        if (!confirm("تشيل صلاحيات الحساب ده؟")) return;
                        try {
                          await rpc("remove_viewer", { p_id: m.user_id });
                          show("team");
                        } catch (e) {
                          toast("فشل الحذف");
                        }
                      },
                    },
                    "إزالة",
                  ),
                ),
            ),
          ),
        );
      },
    ],
    invoices: [
      "الفواتير",
      async (view) => {
        await loadRequests();
        const rows = await api(
          "/rest/v1/invoices?select=*&order=id.desc&limit=1000",
        );
        const list = h("div", { style: "display:grid;gap:.8rem" });
        const search = h("input", {
          type: "search",
          placeholder: "ابحث برقم الفاتورة أو اسم العميل أو الجوال",
          oninput: () => draw(),
        });
        function draw() {
          const q = search.value
            .trim()
            .toLowerCase()
            .replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 1632);
          const num = q.match(/^(?:inv-?)?0*(\d{1,5})$/);
          const found = rows.filter(
            (x) =>
              !q ||
              (num && x.id === Number(num[1])) ||
              (!q.startsWith("inv") &&
                `${x.data.name} ${x.data.phone}`.toLowerCase().includes(q)),
          );
          list.replaceChildren(
            ...(found.length
              ? found.map((x) => {
                  const r = requests.find((y) => y.id === x.request_id);
                  return h(
                    "div",
                    { className: "card" },
                    h(
                      "div",
                      { className: "row" },
                      h(
                        "b",
                        {
                          className: "grow",
                          dir: "ltr",
                          style: "text-align:right",
                        },
                        invNo(x.id),
                      ),
                      h(
                        "span",
                        { className: "badge" },
                        money(sum(x.data) - (Number(x.data.discount) || 0)),
                      ),
                    ),
                    h("div", {}, x.data.name),
                    h(
                      "span",
                      { className: "muted" },
                      `${x.data.phone} ، ${when(x.created_at)}`,
                    ),
                    h(
                      "div",
                      { className: "row" },
                      h(
                        "button",
                        {
                          type: "button",
                          className: "primary",
                          onclick: () => printInvoice(x),
                        },
                        "تحميل PDF",
                      ),
                      h(
                        "button",
                        { type: "button", onclick: () => printInvoice(x) },
                        "إرسال واتساب PDF",
                      ),
                      r &&
                        h(
                          "button",
                          { type: "button", onclick: () => invoice(r) },
                          "تعديل",
                        ),
                      h(
                        "button",
                        {
                          type: "button",
                          className: "danger",
                          onclick: async () => {
                            if (
                              !confirm(
                                "تمسح الفاتورة " + invNo(x.id) + " نهائياً؟",
                              )
                            )
                              return;
                            try {
                              await api("/rest/v1/invoices?id=eq." + x.id, {
                                method: "DELETE",
                              });
                              rows.splice(rows.indexOf(x), 1);
                              draw();
                              toast("اتمسحت ✅");
                            } catch (e) {
                              console.error(e);
                              toast("فشل المسح، شغّل update5.sql");
                            }
                          },
                        },
                        "مسح",
                      ),
                    ),
                  );
                })
              : [
                  h(
                    "p",
                    { className: "card muted" },
                    rows.length
                      ? "مفيش فاتورة بالبحث ده."
                      : "لسه مفيش فواتير. اعمل أول فاتورة من كارت الطلب.",
                  ),
                ]),
          );
        }
        view.append(search, list);
        draw();
      },
    ],
    reviews: [
      "تقييمات العملاء",
      async (view) => {
        let rows;
        try {
          rows = await await api(
            "/rest/v1/reviews?select=*&order=created_at.desc&limit=200",
          );
        } catch (e) {
          return view.append(
            h(
              "p",
              { className: "card danger" },
              "شغّل ملف update13-reviews.sql الأول.",
            ),
          );
        }
        if (rows.json) rows = await rows.json();
        if (!rows.length)
          return view.append(
            h("p", { className: "card muted" }, "لسه مفيش تقييمات."),
          );
        const found = await api(
          "/rest/v1/requests?select=*&code=in.(" +
            rows.map((x) => '"' + encodeURIComponent(x.code) + '"').join(",") +
            ")",
        );
        const list = found.json ? await found.json() : found;
        view.append(
          ...rows.map((x) => {
            const q = list.find((i) => String(i.code).toUpperCase() === x.code);
            const info =
              q &&
              h(
                "div",
                { className: "pre", hidden: true },
                [
                  ["الخدمة", q.service],
                  ["المدينة", q.city],
                  ["التفاصيل", q.details],
                  ["الحالة", STATUS[q.status]],
                  ["السعر", q.price],
                  ["تاريخ الطلب", when(q.created_at)],
                ]
                  .filter((i) => i[1] != null && i[1] !== "")
                  .map((i) => i.join(": "))
                  .join("\n"),
              );
            return h(
              "div",
              { className: "card" },
              h(
                "b",
                { className: "stars" },
                "★".repeat(x.stars) + "☆".repeat(5 - x.stars),
              ),
              q ? h("b", {}, q.name) : null,
              q ? h("span", { dir: "ltr", className: "muted" }, q.phone) : null,
              x.comment ? h("p", { className: "pre" }, x.comment) : null,
              h(
                "span",
                { className: "muted" },
                x.code + " ، " + when(x.created_at),
              ),
              h(
                "button",
                {
                  type: "button",
                  onclick: async (e) => {
                    const b = e.currentTarget;
                    try {
                      await api("/rest/v1/reviews?code=eq." + encodeURIComponent(x.code), {
                        method: "PATCH",
                        body: JSON.stringify({ approved: !x.approved }),
                      });
                      x.approved = !x.approved;
                      b.textContent = x.approved ? "إخفاء من الموقع" : "نشر في الموقع";
                    } catch (err) {
                      toast("تعذر الحفظ، شغّل update17-reviews-chat.sql");
                    }
                  },
                },
                x.approved ? "إخفاء من الموقع" : "نشر في الموقع",
              ),
              q
                ? h(
                    "div",
                    { className: "row" },
                    h(
                      "button",
                      {
                        type: "button",
                        onclick: () => {
                          info.hidden = !info.hidden;
                        },
                      },
                      "عرض الطلب",
                    ),
                    h(
                      "button",
                      {
                        type: "button",
                        onclick: () =>
                          openWa(q.phone, `أهلاً ${q.name}، شكراً لتقييمك.`),
                      },
                      "واتساب",
                    ),
                  )
                : null,
              info,
            );
          }),
        );
      },
    ],
    chatrate: [
      "تقييم المساعد",
      async (view) => {
        let rows = await api("/rest/v1/chat_ratings?select=*&order=created_at.desc&limit=200");
        if (rows.json) rows = await rows.json();
        if (!Array.isArray(rows) || !rows.length)
          return view.append(h("p", { className: "card muted" }, "لسه مفيش تقييمات للمساعد."));
        const avg = rows.reduce((s, x) => s + x.stars, 0) / rows.length;
        view.append(
          h("p", { className: "card" }, "المتوسط " + avg.toFixed(1) + " من 5، عدد التقييمات " + rows.length),
          ...rows.map((x) => h("div", { className: "card" }, "★".repeat(x.stars) + "  " + when(x.created_at))),
        );
      },
    ],
    log: [
      "سجل العمليات",
      async (view) => {
        const rows = await api(
          "/rest/v1/audit_log?select=*&order=id.desc&limit=200",
        );
        const DO = { INSERT: "أضاف", UPDATE: "عدّل", DELETE: "مسح" },
          WHAT = {
            requests: "طلب",
            site_content: "محتوى",
            admins: "عضو فريق",
            invoices: "فاتورة",
          };
        view.append(
          ...(rows.length
            ? rows.map((x) =>
                h(
                  "div",
                  { className: "card" },
                  h(
                    "b",
                    {},
                    `${DO[x.action]} ${WHAT[x.tbl]} ${x.target || ""}`,
                  ),
                  h(
                    "span",
                    { className: "muted pre" },
                    `${x.email} ، ${when(x.at)}`,
                  ),
                ),
              )
            : [h("p", { className: "card muted" }, "لسه مفيش عمليات.")]),
        );
      },
    ],
    account: ["حسابي والتنبيهات", accountView],
    settings: [
      "الإعدادات",
      (view) => {
        const s = clone(content.settings || {});
        ["companyName", "tagline", "logoUrl", "phone", "whatsapp"].forEach(
          (k) => {
            if (s[k] == null) s[k] = siteConfig[k].trim();
          },
        );
        s.social = { ...siteConfig.social, ...s.social };
        s.hide = s.hide || {};
        const toggles = [
          ["stats", "الأرقام"],
          ["beforeAfter", "قبل وبعد"],
          ["steps", "خطوات العمل"],
          ["map", "خريطة المدن"],
          ["faq", "الأسئلة الشائعة"],
          ["assistant", "المساعد الذكي"],
          ["floating", "أزرار الواتساب والاتصال العائمة"],
        ];
        view.append(
          h(
            "div",
            { className: "card" },
            [
              ["companyName", "اسم الشركة"],
              ["tagline", "السطر تحت الاسم"],
              ["logoUrl", "اللوجو", "image"],
              ["phone", "رقم الاتصال"],
              ["whatsapp", "رقم الواتساب (بكود الدولة)"],
            ].map((f) => field(s, f)),
          ),
          h(
            "div",
            { className: "card" },
            [
              ["instagram", "إنستجرام"],
              ["tiktok", "تيك توك"],
              ["snapchat", "سناب شات"],
            ].map((f) => field(s.social, f)),
          ),
          h(
            "div",
            { className: "card" },
            h("b", {}, "إظهار أقسام الموقع"),
            toggles.map(([k, t]) => {
              const c = h("input", {
                type: "checkbox",
                checked: !s.hide[k],
                onchange: () => {
                  s.hide[k] = !c.checked;
                  dirty = true;
                },
              });
              return h("label", { className: "check" }, c, t);
            }),
          ),
          saveBar(() => save("settings", s)),
        );
        if (!owner) return;
        const picks = [
          ["p_requests", "الطلبات"],
          ["p_invoices", "الفواتير (الترقيم يبدأ من 1)"],
          ["p_log", "سجل العمليات"],
          ["reviews", "تقييمات العملاء"],
        ].map(([k, t]) => [k, h("input", { type: "checkbox" }), t]);
        const word = h("input", { placeholder: "اكتب: مسح" });
        view.append(
          h(
            "div",
            { className: "card" },
            h("b", { className: "danger" }, "تصفير البيانات"),
            h(
              "p",
              { className: "muted" },
              "بيمسح البيانات المختارة نهائياً. محتوى الموقع والصور والفريق مش بيتمسحوا.",
            ),
            picks.map(([, c, t]) => h("label", { className: "check" }, c, t)),
            word,
            h(
              "button",
              {
                type: "button",
                className: "danger",
                onclick: async () => {
                  if (
                    word.value.trim() !== "مسح" ||
                    !picks.some((p) => p[1].checked)
                  )
                    return toast("اختار البيانات واكتب كلمة: مسح");
                  if (!confirm("متأكد؟ مش هينفع ترجعها.")) return;
                  try {
                    const args = picks.filter(([k]) => k !== "reviews");
                    if (picks.some(([k, c]) => k === "reviews" && c.checked)) {
                      const res = await api(
                        "/rest/v1/reviews?code=not.is.null",
                        {
                          method: "DELETE",
                          headers: { Prefer: "return=representation" },
                        },
                      );
                      const gone = res && res.json ? await res.json() : res;
                      const left = await api(
                        "/rest/v1/reviews?select=code&limit=1",
                      );
                      if ((left && left.json ? await left.json() : left).length)
                        throw new Error(
                          "reviews not deleted " + JSON.stringify(gone),
                        );
                    }
                    if (args.some(([, c]) => c.checked))
                      await api("/rest/v1/rpc/reset_data", {
                        method: "POST",
                        body: JSON.stringify(
                          Object.fromEntries(
                            args.map(([k, c]) => [k, c.checked]),
                          ),
                        ),
                      });
                    lastId = null;
                    requests = [];
                    word.value = "";
                    picks.forEach((p) => {
                      p[1].checked = false;
                    });
                    toast("تم المسح ✅");
                  } catch (e) {
                    console.error(e);
                    toast(
                      "فشل المسح، شغّل update5.sql و update16-reviews-delete.sql",
                    );
                  }
                },
              },
              "مسح البيانات المختارة",
            ),
          ),
        );
      },
    ],
  };

  let tab = "requests",
    run = 0;
  async function show(name) {
    tab = name;
    dirty = false;
    reqList = null;
    statsBox = null;
    const mine = ++run;
    $("title").textContent = views[name][0];
    document.body.classList.remove("menu");
    $("tabs")
      .querySelectorAll("button")
      .forEach((b) => b.classList.toggle("on", b.dataset.tab === name));
    if (SITE.includes(name)) $("tabs").querySelector("details").open = true;
    $("view").replaceChildren(h("p", { className: "muted" }, "جارٍ التحميل…"));
    const box = h("div", { style: "display:grid;gap:.8rem" });
    try {
      await views[name][1](box);
    } catch (e) {
      console.error(e);
      box.append(
        h(
          "p",
          { className: "card danger" },
          "حصل خطأ في التحميل. اتأكد من الإنترنت ومن إنك شغلت ملف SQL.",
        ),
      );
    }
    if (mine === run) $("view").replaceChildren(box);
  }

  const ICON = {
    reviews: "⭐",
    chatrate: "💬",
    requests: "📥",
    invoices: "🧾",
    texts: "📝",
    services: "🛠️",
    gallery: "🖼️",
    beforeAfter: "🔁",
    faq: "❓",
    stats: "📊",
    team: "👥",
    log: "🕘",
    account: "👤",
    settings: "⚙️",
  };
  const SITE = ["texts", "services", "gallery", "beforeAfter", "faq", "stats"];
  async function start() {
    const call = (n) =>
      api("/rest/v1/rpc/" + n, { method: "POST", body: "{}" });
    let role;
    try {
      role = await call("my_role");
    } catch (e) {
      if (!e.message.startsWith("404")) throw e;
      role = (await call("is_admin")) ? "owner" : null;
    } // قبل تشغيل roles.sql
    if (!role) {
      setSession(null);
      throw new Error("not-admin");
    }
    owner = role === "owner";
    perms = owner ? [] : await call("my_perms");
    tab = Object.keys(views).find(can);
    $("role").textContent = owner
      ? "أدمن أساسي · نسخة 10"
      : "عضو فريق · نسخة 10";
    const rows = await api("/rest/v1/site_content?select=key,value");
    content = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    $("login").hidden = true;
    $("app").hidden = false;
    $("tabs").replaceChildren(
      ...Object.entries(views)
        .filter(([k]) => can(k))
        .map(([k, [label]]) =>
          h(
            "button",
            {
              "data-tab": k,
              onclick: () => {
                if (!dirty || confirm("فيه تغييرات مش محفوظة، تسيبها؟"))
                  show(k);
              },
            },
            ICON[k] + " " + label,
          ),
        ),
    );
    const inside = [...$("tabs").children].filter((b) =>
      SITE.includes(b.dataset.tab),
    );
    if (inside.length) {
      const group = h("details", {}, h("summary", {}, "🌐 قسم الموقع"));
      inside[0].before(group);
      group.append(...inside);
    }
    show(tab);
  }
  function logout() {
    setSession(null);
    location.reload();
  } // الدخول بالوجه بيفضل متفعّل

  $("logout").onclick = logout;
  $("menu").onclick = () => document.body.classList.toggle("menu");
  $("shade").onclick = () => document.body.classList.remove("menu");
  $("login").onsubmit = async (e) => {
    e.preventDefault();
    $("loginMsg").textContent = "";
    try {
      await auth("password", {
        email: $("email").value.trim(),
        password: $("password").value,
      });
      await start();
    } catch (err) {
      $("loginMsg").textContent =
        err.message === "not-admin"
          ? "الحساب ده مش متضاف كمدير."
          : "تعذر الدخول. راجع الإيميل وكلمة السر.";
    }
  };
  if (!base || !S.anonKey)
    $("loginMsg").textContent =
      "لسه ماحطيتش بيانات Supabase في js/supabase-config.js";
  else if (bio.get() && bio.supported()) {
    // القفل مفعّل: مانفتحش اللوحة غير بعد الوجه/البصمة
    setSession(null);
    const b = $("bioLogin");
    b.hidden = false;
    b.onclick = async () => {
      $("loginMsg").textContent = "";
      try {
        await bio.verify();
        await auth("refresh_token", { refresh_token: bio.get().rt });
        await start();
      } catch (err) {
        console.error(err);
        $("loginMsg").textContent =
          err.message === "auth"
            ? "انتهت الجلسة، ادخل بالإيميل وكلمة السر وفعّل الوجه تاني."
            : "ماتمش التحقق، جرّب تاني أو ادخل بالإيميل.";
        if (err.message === "auth") bio.set(null);
      }
    };
  } else if (session)
    start().catch(() => {
      setSession(null);
    });

  setInterval(async () => {
    if (!session || $("app").hidden) return;
    try {
      await loadRequests();
      // مانعيدش رسم القائمة وإنت بتكتب ملاحظة
      if (tab === "requests" && !reqList?.contains(document.activeElement))
        drawRequests();
      else drawStats();
    } catch (e) {
      /* ignore */
    }
  }, 20000);
})();
