/**
 * صفحة الأكواد المخصصة لإدارة محتوى موقع شركة إتقان الخليج
 * ---------------------------------------------------
 * يمكنك من هنا تعديل كل شيء في الموقع بسهولة تامة:
 * 1. اللوجو والاسم
 * 2. أرقام التواصل وروابط السوشيال ميديا
 * 3. الخدمات (الاسم، الوصف، الصور)
 * 4. معرض الأعمال (إضافة صور جديدة)
 */

const siteConfig = {
    // --- [1] إعدادات الهوية البصرية ---
    companyName: "إتقان الخليج",                 // الاسم اللي بيظهر جنب اللوجو وفي الفوتر
     tagline: " ",          // السطر الصغير تحت الاسم في الهيدر

    // اللوجو: حط رابط الصورة هنا (مثلاً من postimg) وهيتغير في كل صفحات الموقع
    // أو اكتب "images/logo.jpg" لو هتستخدم الملف اللي جوه فولدر images
    logoUrl: "https://i.postimg.cc/kVGb0KZv/Picsart-26-04-17-01-09-51-296.jpg",
    
    // --- [2] بيانات التواصل الاجتماعي ---
    phone: "+966579465223",
    whatsapp: "+966579465223",
    location: "المملكة العربية السعودية",
    social: {
        instagram: "https://www.instagram.com/itqan_al_khaleej?igsh=cThldDBnMWo5cDhw", // رابط إنستجرام
        tiktok: "https://www.tiktok.com/@itqan_al_khaleej?_r=1&_d=eh3480hdijfh68&sec_uid=MS4wLjABAAAAjot6C309rnanD3PlIHy1Gr5qzIu87PiedDBl_2mSI93xpNkcbUWgqNxEDGd0o822&share_author_id=7629693277961012242&sharer_language=ar&source=h5_m&u_code=f33d3k996mgj00&ug_btm=b8727,b0&social_share_type=4&utm_source=copy&sec_user_id=MS4wLjABAAAAjot6C309rnanD3PlIHy1Gr5qzIu87PiedDBl_2mSI93xpNkcbUWgqNxEDGd0o822&tt_from=copy&utm_medium=ios&utm_campaign=client_share&enable_checksum=1&user_id=7629693277961012242&share_link_id=A83E7DC2-0F86-4691-882D-5717DCA7CD5C&share_app_id=1233",       // رابط تيك توك
        snapchat: "https://snapchat.com/t/IPXe6DFq" // رابط سناب شات
    },

    // --- [3] قائمة الخدمات (يمكنك تعديل الأسماء والروابط هنا) ---
    services: [
        {
            id: "water-leak",
            name: "كشف وإصلاح تسربات المياه",
            description: "نحدد مصدر التسرب بدقة عبر أجهزة كشف إلكترونية حديثة، ونعالجه دون تكسير عشوائي مع ضمان معتمد على الإصلاح.",
            image1: "https://i.postimg.cc/7LXvx0dV/IMG-20260415-WA0055.jpg",
            image2: "https://i.postimg.cc/cr9VcNQX/IMG-20260415-WA0059.jpg",
            features: ["كشف إلكتروني دقيق دون تكسير", "إصلاح فوري في نفس الزيارة", "ضمان معتمد على الخدمة"]
        },
        {
            id: "insulation",
            name: "العزل المائي والحراري",
            description: "نحمي أسطح منزلك وخزاناته من الرطوبة والتسربات، ونخفف عنه حرارة الصيف بمواد عزل عالمية معتمدة.",
            image1: "https://i.postimg.cc/4n5CmcnZ/IMG-20260415-WA0089.jpg",
            image2: "https://i.postimg.cc/MXDkvBXc/IMG-20260415-WA0083.jpg",
            features: ["عزل مائي وحراري للأسطح", "عزل الخزانات العلوية والأرضية", "خفض ملحوظ في استهلاك الكهرباء"]
        },
        {
            id: "pest-control",
            name: "تمديدات الغاز",
            description: "تأسيس وتمديد شبكات الغاز المركزي للمنازل والمطاعم وفق أعلى معايير السلامة، مع اختبار كامل قبل التسليم.",
            image1: "https://i.postimg.cc/RNsjTzc2/IMG-20260415-WA0051(1).jpg",
            image2: "https://i.postimg.cc/PP3BMkmB/IMG-20260415-WA0050(1).jpg",
            features: ["تنفيذ وفق اشتراطات السلامة", "اختبار ضغط وكشف تسرب قبل التسليم", "صيانة ومتابعة دورية"]
        },
        {
            id: "cleaning",
            name: "تنظيف المنازل والشقق",
            description: "تنظيف عميق وشامل للفلل والشقق والمكاتب بأيدي فريق مدرّب ومعدات احترافية، لتستلم منزلك لامعاً.",
            image1: "https://i.postimg.cc/w7TCJBsw-/IMG-20260415-WA0068.jpg",
            image2: "https://i.postimg.cc/vcHJ9m6X/IMG-20260415-WA0070.jpg",
            features: ["تنظيف الكنب والسجاد والموكيت", "جلي وتلميع البلاط والرخام", "تعقيم شامل للمكان"]
        },
        {
            id: "plumbing",
            name: "أعمال السباكة",
            description: "تأسيس وتشطيب وصيانة شبكات المياه والصرف الصحي، وتركيب الأدوات الصحية بعمل نظيف ومضمون.",
            image1: "https://i.postimg.cc/bsCKRjQT/IMG-20260415-WA0062.jpg",
            image2: "https://i.postimg.cc/ykQwTzFT/IMG-20260415-WA0063.jpg",
            features: ["تركيب الأدوات الصحية", "تسليك المجاري وشبكات الصرف", "استجابة سريعة للأعطال"]
        },
        {
            id: "restoration",
            name: "الترميم والصيانة العامة",
            description: "نعيد للمباني والفلل القديمة متانتها ورونقها، من معالجة الشروخ والتصدعات حتى تجديد الواجهات بالكامل.",
            image1: "https://i.postimg.cc/w7TCJBsk/IMG-20260415-WA0074(1).jpg",
            image2: "https://i.postimg.cc/kBX085tB/IMG-20260415-WA0079.jpg",
            features: ["ترميم إنشائي", "معالجة الشروخ والتصدعات", "تجديد الواجهات"]
        },
        {
            id: "glass-facades",
            name: "الزجاج والواجهات",
            description: "تركيب وصيانة الواجهات الزجاجية وزجاج السيكوريت للمحلات والفلل والمكاتب، بتشطيب أنيق وخامات متينة.",
            image1: "https://i.postimg.cc/4nZkfPfq/IMG-20260415-WA0110(1).jpg",
            image2: "https://i.postimg.cc/5j1d4g4R/IMG-20260415-WA0111.jpg",
            features: ["زجاج سيكوريت", "واجهات استركشر", "صيانة دورية"]
        },
        {
            id: "alumetal",
            name: "نقل العفش",
            description: "نقل أثاث متكامل داخل المدينة وبين جميع مدن المملكة: فك وتغليف وتحميل وتركيب، مع الحفاظ على كل قطعة.",
            image1: "https://i.postimg.cc/vDMFYh8F/IMG-20260415-WA0105.jpg",
            image2: "https://i.postimg.cc/dDBMLC3W/IMG-20260415-WA0104.jpg",
            features: ["فك وتركيب جميع أنواع الأثاث", "تغليف بمواد حماية مخصصة", "تحميل وتنزيل ونقل آمن"]
        },
        {
            id: "painting",
            name: "الدهانات والتشطيبات الداخلية",
            description: "دهانات وديكورات داخلية بأحدث الألوان وأجود الخامات، بتنفيذ دقيق يمنح منزلك مظهراً جديداً.",
            image1: "https://i.postimg.cc/VJ7n6KPY/Screenshot-20260417-022937-Tik-Tok.jpg",
            image2: "https://i.postimg.cc/qNB249SN/Screenshot-20260417-022927-Tik-Tok.jpg",
            features: ["دهانات جوتن", "ديكورات جبسية", "تركيب ورق الحائط"]
        },
        {
            id: "bathrooms",
            name: "تجديد الحمامات والمطابخ",
            description: "تجديد كامل للحمامات والمطابخ يشمل السباكة والكهرباء والسيراميك، لتستلمها جاهزة للاستخدام.",
            image1: "https://i.postimg.cc/jDqytGmn/Screenshot-20260417-024223-Tik-Tok.jpg",
            image2: "https://i.postimg.cc/75PSw-pdC/Screenshot-20260417-024513-Tik-Tok.jpg",
            features: ["تغيير السيراميك والبورسلين", "تأسيس سباكة جديد", "عزل الأرضيات"]
        },
        {
            id: "maintenance",
            name: "الصيانة الشاملة للعقارات",
            description: "صيانة وقائية ودورية لجميع مرافق المنزل والعقار، بعقود سنوية مرنة وفريق جاهز للحالات الطارئة.",
            image1: "https://i.postimg.cc/RNsjTzcL/IMG-20260415-WA0064.jpg",
            image2: "https://i.postimg.cc/56NhvtFY/IMG-20260415-WA0077(1).jpg",
            features: ["عقود صيانة سنوية", "استجابة سريعة للطوارئ", "فريق فني متكامل"]
        }
    ],

    // أسماء الأقسام اللي بتظهر على أزرار فلاتر المعرض
    galleryCategories: {
        gas: "تمديدات الغاز",
        insulation: "العزل",
        video: "فيديوهات"
    },

    // --- [4-ب] قبل وبعد (غيّر الصور بصور شغلكم الحقيقية: before = قبل ، after = بعد) ---
    // الصور الحالية مؤقتة للتجربة فقط
    beforeAfter: [
        {
            title: "تجديد حمام كامل",
            location: "الرياض",
            before: "https://i.postimg.cc/jDqytGmn/Screenshot-20260417-024223-Tik-Tok.jpg",
            after:  "https://i.postimg.cc/75PSw-pdC/Screenshot-20260417-024513-Tik-Tok.jpg"
        },
        {
            title: "دهانات وتشطيب داخلي",
            location: "جدة",
            before: "https://i.postimg.cc/VJ7n6KPY/Screenshot-20260417-022937-Tik-Tok.jpg",
            after:  "https://i.postimg.cc/qNB249SN/Screenshot-20260417-022927-Tik-Tok.jpg"
        },
        {
            title: "ترميم وصيانة",
            location: "الدمام",
            before: "https://i.postimg.cc/w7TCJBsk/IMG-20260415-WA0074(1).jpg",
            after:  "https://i.postimg.cc/kBX085tB/IMG-20260415-WA0079.jpg"
        }
    ],

    // --- [4] معرض الصور (حدد قسم كل صورة في category) ---
    gallery: [
        { category: "gas", image: "https://i.postimg.cc/dLHz9K8x/IMG-20260415-WA0053(1).jpg", title: "تمديدات غاز" },
        { category: "gas", image: "https://i.postimg.cc/PP3BMkmB/IMG-20260415-WA0050(1).jpg", title: "تمديدات غاز" },
        { category: "gas", image: "https://i.postimg.cc/w7fSkdhZ/IMG-20260415-WA0052(1).jpg", title: "تمديدات غاز" },
        { category: "insulation", image: "https://i.postimg.cc/4n5CmcnZ/IMG-20260415-WA0089.jpg", title: "عزل أسطح" },
        { category: "insulation", image: "https://i.postimg.cc/MXDkvBXS/IMG-20260415-WA0092.jpg", title: "عزل أسطح" },
        { category: "insulation", image: "https://i.postimg.cc/hfyH0qLq/IMG-20260415-WA0046(1).jpg", title: "عزل فوم" },

        { category: "video", video: "https://videotourl.net/v/f0e3ab99-61ca-4ebe-acef-8ad88ce5ec51", title: "فيديو من أعمالنا" },
        { category: "video", video: "https://videotourl.net/v/3d08f347-36c8-4ad2-8ab4-3058cd7d83a2", title: "فيديو من أعمالنا" },
        { category: "video", video: "https://videotourl.net/v/f71b1c81-ed25-4240-b83c-198fe6c765ae", title: "فيديو من أعمالنا" },
        { category: "video", video: "https://videotourl.net/v/d9114eb1-57c4-41d1-994c-68385a473d33", title: "فيديو من أعمالنا" }
    ]
};