<div dir="rtl" align="center">

<img src="banner.svg" width="100%" alt="إتقان الخليج">

<img src="https://img.shields.io/badge/HTML_CSS_JS-e3b341?style=for-the-badge&labelColor=07111f"> <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&labelColor=07111f"> <img src="https://img.shields.io/badge/Gemini_AI-4285F4?style=for-the-badge&labelColor=07111f">

## ✨ المميزات

<table>
<tr><td align="center" width="33%"><h1>🤖</h1><b>مساعد ذكي</b><br><sub>يفهم المشكلة ويرشد العميل</sub></td><td align="center" width="33%"><h1>📷</h1><b>صورة المشكلة</b><br><sub>العميل يصورها ويرسلها</sub></td><td align="center" width="33%"><h1>📝</h1><b>طلب من المحادثة</b><br><sub>يصل لوحة التحكم</sub></td></tr>
<tr><td align="center" width="33%"><h1>⭐</h1><b>تقييمات العملاء</b><br><sub>تُنشر بعد موافقتك</sub></td><td align="center" width="33%"><h1>🔎</h1><b>متابعة الطلب</b><br><sub>برقم متابعة خاص</sub></td><td align="center" width="33%"><h1>⚙️</h1><b>لوحة تحكم</b><br><sub>طلبات ومحتوى وتقييمات</sub></td></tr>
</table>

## 🧭 رحلة العميل

```mermaid
flowchart LR
  A[💬 يحكي المشكلة] --> B[🤖 المساعد يفهمها] --> C[📝 يرسل الطلب] --> D[🛠️ التنفيذ] --> E[⭐ التقييم]
  classDef g fill:#0b1d33,stroke:#e3b341,color:#ffe7a3,stroke-width:2px
  class A,B,C,D,E g
```

<details>
<summary><b>🚀 طريقة التشغيل</b></summary>
<div align="right">

1. أنشئ مشروعاً على Supabase.
2. شغّل `setup` ثم `upgrade` ثم `roles` ثم ملفات `update` حسب أرقامها.
3. أضف مستخدماً واجعله المالك في جدول `admins`، وأوقف التسجيل العام.
4. ضع الرابط ومفتاح `publishable` في `js/supabase-config.js`.
5. أضف `GEMINI_API_KEY` في Secrets، وانشر دالة `chat` بدون Verify JWT.
6. ارفع ملفات الموقع.

</div>
</details>

> 🔐 لا تكتب أي مفتاح سري في ملفات المشروع.

**صُنع بإتقان 💛**

</div>
