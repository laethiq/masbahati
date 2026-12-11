# مسبحتي — Masbahati

مسبحة إلكترونية عربية للأندرويد، هادئة وتشتغل بدون إنترنت.

## شنو بيها

- **جلسات تسبيح**: تختار الأذكار وعدد كل ذكر (أو بلا حد)، وكل ما يخلص ذكر ينتقل للي بعده.
- **مشاهد** خلف العداد تتغير مع تسبيحك: الأرض والأشجار، الرجل وحمل الذنوب، زبد البحر، ليلة النجوم، جلاء القلب، طريق الجنة، على الصراط، وغيرها.
- **المسبحة العائمة**: فقاعة فوق باقي التطبيقات تسبّح منها، مع الصوت والاهتزاز والتسبيح التلقائي.
- **شاشة القفل**: تسبّح من شاشة القفل مثل مشغّل الأغاني، أو بأزرار الصوت.
- **التسبيح التلقائي**: بسرعة تختارها أو يتعلّم سرعة قراءتك، وتحفظ سرعاتك بأسماء.
- **صوتي**: يعدّ الذكر لما تقوله بصوتك.
- **التقويم الهجري والمناسبات**، **أوقات الصلاة والأذان**، **الأدعية والزيارات**، **أسماء الله الحسنى**، و**سجل** تسبيحك.
- ست لغات: العربية، English، فارسی، اردو، Türkçe، Français — من اليمين لليسار.

النصوص الدينية من القرآن الكريم ومن «مفاتيح الجنان» والمصادر الشيعية.

**الخصوصية**: كل بياناتك تبقى على تلفونك. موقعك (لأوقات الصلاة) ما ينرسل لأي خدمة.

**نزّل التطبيق**: [آخر نسخة](https://github.com/laethiq/masbahati/releases/latest)

إذا شفتوا أي خطأ، خصوصاً بنص ذكر أو دعاء، أتمنى [تكتبولي هنا](https://github.com/laethiq/masbahati/issues/new) حتى أصلّحه.

## التشغيل والبناء

يحتاج Node.js، و(للأندرويد) Android SDK و JDK 21.

```bash
npm install
npm run dev          # على الحاسبة: http://localhost:5173
npx vitest run       # الفحوصات
npx vite build
npx cap sync android
cd android && ./gradlew assembleDebug
```

الـAPK يطلع بـ`android/app/build/outputs/apk/debug/app-debug.apk`.

مجلد `portable/` فيه ملف يشغّل التطبيق على أي حاسبة ويندوز من الفلاش (بعد `npx vite build`، انسخ `dist` إلى `portable/files/app`).

---

## English

**Masbahati** is a calm, offline Arabic tasbih (prayer-bead counter) app for Android, built with Vite and Capacitor.
It has tasbih sessions with targets, animated scenes, a floating bubble over other apps, lock-screen counting,
auto and voice counting, the Hijri calendar and occasions, prayer times and adhan, duas and ziyarat, the Names of Allah,
and a history of your tasbih, in six languages. All data stays on the phone.
