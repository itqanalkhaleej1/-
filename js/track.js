/* صفحة تتبع الطلب */
cmsReady(() => {
  const STATUS = {
    new: "⏳ طلبك قيد المراجعة",
    accepted: "✅ تم قبول طلبك",
    contacted: "📞 تم التواصل معك",
    in_progress: "🔧 جاري تنفيذ طلبك",
    done: "🎉 تم تنفيذ طلبك",
    rejected: "❌ نعتذر، لم يتم قبول الطلب",
    cancelled: "تم إلغاء الطلب",
  };
  const form = document.getElementById("trackForm");
  const code = document.getElementById("code");
  const phone = document.getElementById("tphone");
  const out = document.getElementById("trackResult");
  const when = (d) =>
    new Date(d).toLocaleString("ar-SA-u-ca-gregory", {
      dateStyle: "full",
      timeStyle: "short",
    });
  const line = (text, strong) => {
    const p = document.createElement(strong ? "h3" : "p");
    p.textContent = text;
    out.append(p);
  };
  function search() {
    if (!cmsEnabled) return;
    out.textContent = "جارٍ البحث…";
    cmsRpc("track_request", { p_code: code.value, p_phone: phone.value })
      .then((rows) => {
        out.textContent = "";
        const r = rows[0];
        if (!r)
          return line(
            "لم نجد طلباً بهذه البيانات. تأكد من رقم المتابعة والجوال.",
          );
        const el = (cls, parent) => {
          const n = document.createElement("div");
          n.className = cls;
          parent.append(n);
          return n;
        };
        const card = el("tk-card", out);
        const top = el(
          "tk-top" +
            (["rejected", "cancelled"].includes(r.status) ? " no" : ""),
          card,
        );
        top.append(document.createElement("h3"));
        top.firstChild.textContent = STATUS[r.status] || r.status;
        const step = {
          new: 0,
          accepted: 1,
          contacted: 1,
          in_progress: 2,
          done: 3,
        }[r.status];
        if (step !== undefined)
          [
            ["استلمنا الطلب", "clipboard-list"],
            ["تم القبول", "thumbs-up"],
            ["جاري التنفيذ", "tools"],
            ["تم التنفيذ", "check"],
          ].forEach(([t, icon], i) => {
            const s = el(
              "tk-step" +
                (i <= step ? " done" : "") +
                (i === step && step < 3 ? " now" : ""),
              card,
            );
            const ic = document.createElement("i");
            ic.className = "fas fa-" + icon;
            const label = document.createElement("span");
            label.textContent = t;
            s.append(ic, label);
          });
        const info = (title, value) => {
          const box = el("tk-info", card),
            k = document.createElement("small"),
            v = document.createElement("strong");
          k.textContent = title;
          v.textContent = value;
          box.append(k, v);
        };
        if (r.service) info("الخدمة", r.service);
        if (r.appointment && !["rejected", "cancelled"].includes(r.status))
          info("موعد الزيارة", when(r.appointment));
        if (r.reply) info("رسالة من الفريق", r.reply);
        info("تاريخ الطلب", when(r.created_at));
        if (r.status === "done") {
          const box = el("tk-info", card),
            title = document.createElement("strong"),
            stars = document.createElement("select"),
            note = document.createElement("textarea"),
            send = document.createElement("button");
          title.textContent = "قيّم خدمتنا";
          [5, 4, 3, 2, 1].forEach((n) =>
            stars.add(new Option("★".repeat(n), n)),
          );
          note.maxLength = 500;
          note.placeholder = "رأيك (اختياري)";
          send.type = "button";
          send.className = "btn";
          send.textContent = "إرسال التقييم";
          send.onclick = () => {
            send.disabled = true;
            cmsRpc("submit_review", {
              p_code: code.value,
              p_phone: phone.value,
              p_stars: Number(stars.value),
              p_comment: note.value,
            })
              .then((ok) => {
                send.textContent = ok
                  ? "شكراً لتقييمك ✓"
                  : "تعذر إرسال التقييم";
              })
              .catch(() => {
                send.disabled = false;
                send.textContent = "حاول مرة تانية";
              });
          };
          box.append(title, stars, note, send);
        }
        if (r.status === "done")
          cmsRpc("track_invoice", { p_code: code.value, p_phone: phone.value })
            .then((token) => {
              if (!token) return;
              const a = document.createElement("a");
              a.className = "btn";
              a.href = "verify.html?t=" + encodeURIComponent(token);
              a.textContent = "🧾 عرض وتحميل الفاتورة";
              const view = document.createElement("iframe");
              view.src = a.href;
              view.title = "الفاتورة";
              view.style.cssText =
                "width:100%;height:720px;border:0;border-radius:14px;margin-top:1rem";
              a.textContent = "فتح الفاتورة في صفحة كاملة";
              out.append(view, a);
            })
            .catch(() => {});
      })
      .catch(() => {
        out.textContent = "تعذر الاتصال، حاول بعد قليل.";
      });
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    search();
  });
  const fromLink = new URLSearchParams(location.search).get("code");
  if (fromLink) {
    code.value = fromLink;
    phone.focus();
    return;
  }
  // بيانات جاية من مربع التتبع في الرئيسية
  try {
    const q = JSON.parse(sessionStorage.getItem("etqan-q"));
    if (q) {
      sessionStorage.removeItem("etqan-q");
      code.value = q.code;
      phone.value = q.phone;
      search();
      return;
    }
  } catch (e) {
    /* ignore */
  }
  // آخر طلب اتبعت من نفس الجهاز بيظهر على طول
  try {
    const last = JSON.parse(localStorage.getItem("etqan-mine") || "[]")[0];
    if (last) {
      code.value = last.code;
      phone.value = last.phone;
      search();
    }
  } catch (e) {
    /* ignore */
  }
});
