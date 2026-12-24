/* يقرا محتوى الموقع من قاعدة البيانات ويطبقه، ويبعت الطلبات.
   لو Supabase لسه متظبطش، الموقع بيشتغل بالمحتوى الأصلي والطلبات على الواتساب. */
(function () {
  var S = window.SUPABASE || {};
  var enabled = !!(S.url && S.anonKey);
  var base = (S.url || "").replace(/\/+$/, "");
  var CACHE = "etqan-content";

  function headers(extra) {
    var h = { apikey: S.anonKey, "Content-Type": "application/json" };
    if (/^eyJ/.test(S.anonKey)) h.Authorization = "Bearer " + S.anonKey;
    return Object.assign(h, extra || {});
  }
  function timed(url, opts, ms) {
    var c = new AbortController(),
      t = setTimeout(function () {
        c.abort();
      }, ms);
    return fetch(url, Object.assign({ signal: c.signal }, opts)).finally(
      function () {
        clearTimeout(t);
      },
    );
  }
  function cached() {
    try {
      return JSON.parse(localStorage.getItem(CACHE));
    } catch (e) {
      return null;
    }
  }
  function load() {
    if (!enabled) return Promise.resolve({});
    return timed(
      base + "/rest/v1/site_content?select=key,value",
      { headers: headers(), cache: "no-store" },
      4000,
    )
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then(function (rows) {
        var data = {};
        rows.forEach(function (x) {
          data[x.key] = x.value;
        });
        try {
          localStorage.setItem(CACHE, JSON.stringify(data));
        } catch (e) {
          /* ignore */
        }
        return data;
      })
      .catch(function () {
        return cached() || {};
      });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  // النص بين نجمتين *كده* بيتلون، والأيقونة اللي قبل النص بتفضل
  function setText(node, value) {
    var icons = [].filter.call(node.children, function (c) {
      return c.tagName === "I";
    });
    var mark = node.querySelector(
      ":scope > em, :scope > strong, :scope > span:not([class])",
    );
    var tag = mark ? mark.tagName : "SPAN";
    node.textContent = "";
    icons.forEach(function (i) {
      node.append(i, " ");
    });
    String(value)
      .split("*")
      .forEach(function (part, i) {
        if (part)
          node.append(
            i % 2 ? el(tag, "", part) : document.createTextNode(part),
          );
      });
  }

  function apply(d) {
    var cfg = siteConfig,
      s = d.settings || {};
    ["companyName", "tagline", "logoUrl", "phone", "whatsapp"].forEach(
      function (k) {
        if (s[k]) cfg[k] = s[k];
      },
    );
    if (s.social) cfg.social = Object.assign({}, cfg.social, s.social);
    ["services", "gallery", "galleryCategories", "beforeAfter"].forEach(
      function (k) {
        if (d[k]) cfg[k] = d[k];
      },
    );

    var texts = d.texts || {};
    document.querySelectorAll("[data-t]").forEach(function (n) {
      var v = texts[n.dataset.t];
      if (v != null && v !== "") setText(n, v);
    });
    document.querySelectorAll("[data-tp]").forEach(function (n) {
      var v = texts[n.dataset.tp];
      if (v) n.placeholder = v;
    });
    var page = document.body.dataset.page;
    if (texts["meta." + page + ".title"])
      document.title = texts["meta." + page + ".title"];
    var desc = document.querySelector('meta[name="description"]');
    if (desc && texts["meta." + page + ".desc"])
      desc.content = texts["meta." + page + ".desc"];

    var faq = document.querySelector(".faq-wrap");
    if (faq && d.faq) {
      faq.textContent = "";
      d.faq.forEach(function (f) {
        var item = el("div", "faq-item"),
          q = el("button", "faq-q", f.q),
          a = el("div", "faq-a");
        q.setAttribute("aria-expanded", "false");
        a.append(el("p", "", f.a));
        item.append(q, a);
        faq.append(item);
      });
    }
    var stats = document.querySelector(".stats-section");
    if (stats && d.stats) {
      stats.textContent = "";
      d.stats.forEach(function (x) {
        var item = el("div", "stat-item");
        item.append(
          el("i", x.icon || "fas fa-star"),
          el("h3", "", x.value),
          el("p", "", x.label),
        );
        stats.append(item);
      });
    }
    // الأرقام الظاهرة كنص
    if (s.phone)
      document
        .querySelectorAll("span.phone-link, p.phone-link")
        .forEach(function (n) {
          n.textContent = s.phone;
        });
    if (s.whatsapp)
      document
        .querySelectorAll("span.whatsapp-link, p.whatsapp-link")
        .forEach(function (n) {
          n.textContent = s.whatsapp;
        });

    var hide = s.hide || {};
    var map = {
      stats: ".stats-section",
      beforeAfter: "#before-after",
      steps: "#steps",
      map: ".map-title, .ksa-map",
      assistant: ".fx-ai, .fx-panel",
      floating: ".floating-btns",
    };
    var css = Object.keys(map)
      .filter(function (k) {
        return hide[k];
      })
      .map(function (k) {
        return map[k] + "{display:none!important}";
      })
      .join("");
    if (hide.faq && faq) faq.closest("section").style.display = "none";
    if (css) document.head.append(el("style", "", css));
  }

  var dom = new Promise(function (res) {
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", res);
    else res();
  });
  var ready = Promise.all([load(), dom]).then(function (r) {
    try {
      apply(r[0]);
    } catch (e) {
      console.error(e);
    }
  });

  window.cmsReady = function (fn) {
    ready.then(fn);
  };
  window.cmsEnabled = enabled;
  function newCode() {
    var abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    return [].map
      .call(crypto.getRandomValues(new Uint8Array(6)), function (n) {
        return abc[n % abc.length];
      })
      .join("");
  }
  window.cmsRpc = function (name, args) {
    return timed(
      base + "/rest/v1/rpc/" + name,
      { method: "POST", headers: headers(), body: JSON.stringify(args) },
      12000,
    ).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  };
  // بيرجع رقم المتابعة
  window.cmsSubmit = function (row) {
    row.code = newCode();
    row.page = location.pathname.split("/").pop() || "index.html";
    function post() {
      return timed(
        base + "/rest/v1/requests",
        {
          method: "POST",
          headers: headers({ Prefer: "return=minimal" }),
          body: JSON.stringify(row),
        },
        12000,
      );
    }
    return post()
      .then(function (r) {
        // قاعدة البيانات لسه من غير upgrade.sql: نبعت من غير رقم متابعة
        if (r.status === 400 && row.code) {
          delete row.code;
          return post();
        }
        return r;
      })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        if (row.code) {
          try {
            var mine = JSON.parse(localStorage.getItem("etqan-mine") || "[]");
            mine.unshift({ code: row.code, phone: row.phone });
            localStorage.setItem(
              "etqan-mine",
              JSON.stringify(mine.slice(0, 5)),
            );
          } catch (e) {
            /* ignore */
          }
        }
        return row.code || "";
      });
  };
})();

/* نافذة رقم المتابعة: نسخ وتحميل */
window.showTicket = function (code, rows) {
  var make = function (tag, text, css) {
    var n = document.createElement(tag);
    if (text) n.textContent = text;
    if (css) n.style.cssText = css;
    return n;
  };
  var d = make(
    "dialog",
    "",
    "margin:auto;width:min(92vw,420px);max-height:90vh;border:0;border-radius:18px;padding:1.4rem;text-align:center;direction:rtl;color:#1c2a3a;background:#fff",
  );
  var btn = function (text, fn) {
    var b = make(
      "button",
      text,
      "width:100%;margin-top:.6rem;padding:.8rem;border-radius:12px;border:1px solid #e3b341;background:#e3b341;color:#0b1d33;font:inherit;font-weight:700;cursor:pointer",
    );
    b.type = "button";
    b.onclick = function () {
      fn(b);
    };
    d.append(b);
    return b;
  };
  var info = rows.filter(function (r) {
    return r[1];
  });
  btn("⬇️ تحميل رقم المتابعة", function () {
    var c = document.createElement("canvas");
    c.width = 800;
    c.height = 380 + info.length * 60;
    var x = c.getContext("2d");
    x.direction = "rtl";
    x.textAlign = "center";
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    var put = function (t, y, size) {
      x.font = "bold " + size + "px Cairo, Tahoma, sans-serif";
      x.fillText(t, 400, y, 740);
    };
    x.fillStyle = "#0b1d33";
    put(siteConfig.companyName, 80, 40);
    put("رقم المتابعة", 160, 30);
    put(code, 260, 90);
    info.forEach(function (r, i) {
      put(r[0] + ": " + r[1], 340 + i * 60, 28);
    });
    var a = make("a");
    a.download = "etqan-" + code + ".png";
    a.href = c.toDataURL("image/png");
    a.click();
  });
  d.append(
    make("h3", "✅ تم استلام طلبك", "margin:1rem 0 .3rem"),
    make("p", "رقم المتابعة (احتفظ به)"),
    make(
      "div",
      code,
      "font-size:2.3rem;font-weight:800;letter-spacing:.2em;direction:ltr;user-select:all;background:#f3efe6;border-radius:12px;padding:.6rem;margin:.5rem 0",
    ),
  );
  info.forEach(function (r) {
    d.append(make("p", r[0] + ": " + r[1], "overflow-wrap:anywhere"));
  });
  btn("📋 نسخ الرقم", function (b) {
    var fail = function () {
      b.textContent = "اضغط مطولاً على الرقم لنسخه";
    };
    if (!navigator.clipboard) return fail();
    navigator.clipboard.writeText(code).then(function () {
      b.textContent = "تم النسخ ✅";
    }, fail);
  });
  var t = make(
    "a",
    "تابع حالة طلبك",
    "display:block;margin-top:.8rem;text-decoration:underline",
  );
  t.href =
    (location.pathname.indexOf("/services/") > -1 ? "../" : "") + "track.html";
  d.append(t);
  btn("إغلاق", function () {
    d.close();
  }).style.background = "#fff";
  d.onclose = function () {
    d.remove();
  };
  document.body.append(d);
  d.showModal();
};
