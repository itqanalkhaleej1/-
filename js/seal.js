// ختم مرسوم على canvas عشان العربي يظهر كامل على الموبايل وفي PDF
window.sealImage = function (code, company, no, amount) {
  var c = document.createElement("canvas"), x = c.getContext("2d"), navy = "#0b1d33", gold = "#b8860b";
  c.width = c.height = 600;
  x.translate(300, 300);
  function ring(r, w, color, dash) {
    x.beginPath();
    x.setLineDash(dash || []);
    x.arc(0, 0, r, 0, Math.PI * 2);
    x.lineWidth = w;
    x.strokeStyle = color;
    x.stroke();
  }
  ring(288, 12, navy);
  ring(272, 3, gold);
  ring(258, 6, gold, [3, 12]);
  ring(196, 4, navy);
  function arc(text, r, bottom) {
    x.font = "bold 30px Arial";
    x.fillStyle = navy;
    var step = 0.092, a = (-(text.length - 1) * step) / 2;
    for (var i = 0; i < text.length; i++, a += step) {
      x.save();
      x.rotate(bottom ? -a : a);
      x.fillText(text[i], 0, bottom ? r : -r);
      x.restore();
    }
  }
  x.textAlign = "center";
  x.textBaseline = "middle";
  arc("ITQAN AL KHALEEJ", 227);
  arc(code + " \u2022 " + no, 227, true);
  x.fillStyle = gold;
  x.font = "40px Arial";
  x.fillText("\u2605", -228, 0);
  x.fillText("\u2605", 228, 0);
  x.direction = "rtl";
  function line(t, y, size, color) {
    x.font = "bold " + size + "px Cairo, Tahoma, Arial";
    x.fillStyle = color;
    x.fillText(t, 0, y, 330);
  }
  line(company, -75, 46, navy);
  line("✔ فاتورة معتمدة", 0, 40, gold);
  line(amount, 65, 38, navy);
  return c.toDataURL("image/png");
};
