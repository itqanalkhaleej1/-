(function () {
  var S = window.SUPABASE || {}, box = document.getElementById("reviews-list");
  if (!box || !S.url || !S.anonKey) return;
  var limit = +box.dataset.limit || 100, wrap = document.getElementById("reviews");
  function add(p, tag, text) {
    var n = document.createElement(tag);
    n.textContent = text;
    p.append(n);
    return n;
  }
  fetch(S.url.replace(/\/+$/, "") + "/rest/v1/rpc/public_reviews", {
    method: "POST",
    headers: { apikey: S.anonKey, "Content-Type": "application/json" },
    body: JSON.stringify({ p_limit: limit }),
  })
    .then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(function (rows) {
      if (!rows.length) {
        if (limit > 3) box.textContent = "لسه مفيش تقييمات منشورة.";
        return;
      }
      rows.forEach(function (x) {
        var c = add(box, "figure", "");
        c.className = "rv";
        add(c, "div", "★".repeat(x.stars) + "☆".repeat(5 - x.stars)).setAttribute("aria-label", x.stars + " من 5");
        if (x.comment) add(c, "blockquote", x.comment);
        add(c, "figcaption", x.service || "عميل إتقان الخليج");
      });
      wrap.hidden = false;
    })
    .catch(function () { if (limit > 3) box.textContent = "تعذر تحميل التقييمات، حاول مرة تانية."; });
})();
