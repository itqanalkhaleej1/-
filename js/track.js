/* صفحة تتبع الطلب */
cmsReady(() => {
    const STATUS = {
        new: '⏳ طلبك قيد المراجعة', accepted: '✅ تم قبول طلبك', contacted: '📞 تم التواصل معك',
        in_progress: '🔧 جاري تنفيذ طلبك', done: '🎉 تم تنفيذ طلبك',
        rejected: '❌ نعتذر، لم يتم قبول الطلب', cancelled: 'تم إلغاء الطلب'
    };
    const form = document.getElementById('trackForm');
    const code = document.getElementById('code');
    const phone = document.getElementById('tphone');
    const out = document.getElementById('trackResult');
    const when = d => new Date(d).toLocaleString('ar-SA-u-ca-gregory', { dateStyle: 'full', timeStyle: 'short' });
    const line = (text, strong) => {
        const p = document.createElement(strong ? 'h3' : 'p');
        p.textContent = text;
        out.append(p);
    };
    function search() {
        if (!cmsEnabled) return;
        out.textContent = 'جارٍ البحث…';
        cmsRpc('track_request', { p_code: code.value, p_phone: phone.value }).then(rows => {
            out.textContent = '';
            const r = rows[0];
            if (!r) return line('لم نجد طلباً بهذه البيانات. تأكد من رقم المتابعة والجوال.');
            line(STATUS[r.status] || r.status, true);
            if (r.service) line('الخدمة: ' + r.service);
            if (r.appointment && !['rejected', 'cancelled'].includes(r.status)) line('موعد الزيارة: ' + when(r.appointment));
            if (r.reply) line(r.reply);
            line('تاريخ الطلب: ' + when(r.created_at));
        }).catch(() => { out.textContent = 'تعذر الاتصال، حاول بعد قليل.'; });
    }
    form.addEventListener('submit', e => { e.preventDefault(); search(); });
    // آخر طلب اتبعت من نفس الجهاز بيظهر على طول
    try {
        const last = JSON.parse(localStorage.getItem('etqan-mine') || '[]')[0];
        if (last) { code.value = last.code; phone.value = last.phone; search(); }
    } catch (e) { /* ignore */ }
});
