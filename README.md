<div dir="rtl">

# مسبحتي 📿

مسبحة إلكترونية مجانية للأندرويد، تشتغل بدون إنترنت.

## شنو بيها

- تختار الأذكار وعدد كل ذكر، وتسبّح بضغطة على المسبحة.
- مشهد هادئ خلف المسبحة يتغيّر وانت تسبّح.
- مسبحة صغيرة تبقى فوق باقي التطبيقات، تسبّح منها وانت بأي تطبيق.
- تسبّح من شاشة القفل بدون ما تفتح التطبيق.
- تسبيح تلقائي بالسرعة اللي تختارها.
- أوقات الصلاة والأذان، والتقويم الهجري والمناسبات.
- الأدعية والزيارات وأسماء الله الحسنى.
- سجل يحفظ تسبيحك كل يوم.

النصوص الدينية من القرآن الكريم ومن «مفاتيح الجنان».

كل بياناتك تبقى على تلفونك، وموقعك (لأوقات الصلاة) ما ينرسل لأي مكان.

## نزّل التطبيق

[آخر نسخة](https://github.com/laethiq/masbahati/releases/latest): نزّل ملف الـAPK وافتحه بتلفونك.

إذا شفتوا أي خطأ، خصوصاً بنص ذكر أو دعاء، أتمنى [تكتبولي هنا](https://github.com/laethiq/masbahati/issues/new) حتى أصلّحه.

لا تنسونا من صالح دعائكم 🤲

## للمبرمجين

يحتاج Node.js، وللأندرويد Android SDK و JDK 21:

</div>

```bash
npm install
npm run dev          # http://localhost:5173
npx vitest run
npx vite build
npx cap sync android
cd android && ./gradlew assembleDebug
```

---

**Masbahati**: a free, offline tasbih app for Android. [Download the latest version](https://github.com/laethiq/masbahati/releases/latest).
