<div dir="rtl">

<h1 align="center">🏠 إتقان الخليج</h1>
<p align="center"><b>خدمات منزلية ومقاولات في جميع مدن المملكة</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML-CSS-JS-0b1d33?style=for-the-badge" alt="HTML CSS JS">
  <img src="https://img.shields.io/badge/Supabase-Database-3ECF8E?style=for-the-badge" alt="Supabase">
  <img src="https://img.shields.io/badge/Gemini-AI_Assistant-e3b341?style=for-the-badge" alt="Gemini">
</p>

---

## ✨ المميزات

| للعميل | لصاحب الموقع |
|---|---|
| 🤖 مساعد ذكي يفهم المشكلة | 📥 إدارة الطلبات وحالاتها |
| 📷 إرسال صورة المشكلة | 🖼️ عرض صورة المشكلة |
| 📝 طلب خدمة من داخل المحادثة | ⭐ نشر التقييمات أو إخفاؤها |
| 🔎 متابعة حالة الطلب | 💬 طلب تقييم عبر واتساب |
| 🌟 تقييم الخدمة والمساعد | 📝 تعديل محتوى الموقع |

## 🚀 التشغيل

1. أنشئ مشروعاً على Supabase.
2. شغّل ملفات `supabase` في **SQL Editor** بالترتيب: `setup` ثم `upgrade` ثم `roles` ثم ملفات `update` حسب أرقامها.
3. أضف أول مستخدم من **Authentication**، ثم اجعله المالك:

```sql
insert into public.admins (user_id, role)
select id, 'owner' from auth.users where email = 'you@example.com';
```

4. أوقف خيار **Allow new users to sign up**.
5. ضع رابط المشروع ومفتاح `publishable` في `js/supabase-config.js`.
6. انشر دالة `chat` وأوقف **Verify JWT**.
7. ارفع ملفات الموقع على الاستضافة.

## 🔐 الأسرار

| الاسم | الاستخدام |
|---|---|
| `GEMINI_API_KEY` | تشغيل المساعد |
| `ALLOWED_ORIGIN` | قصر المساعد على دومين الموقع (اختياري) |

> ⚠️ تُحفظ في **Supabase Secrets** فقط، ولا تُكتب في أي ملف. ولا تضع مفتاح `service_role` في الموقع.

---

<p align="center">صُنع بإتقان 💛</p>

</div>
