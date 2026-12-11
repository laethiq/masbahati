/**
 * Occasions of the Hijri year (Shia calendar), by month and day. `d: 'last'` = the last day of the month
 * (29 or 30). Where the reports differ, the day kept is the one commemorated in Iraq, and the text says
 * «على رواية» when both are kept (Fatimiyya).
 */
export const OCCASIONS = [
  // 1 محرم الحرام
  { m: 1, d: 1, ar: 'بداية السنة الهجرية وشهر محرم الحرام', en: 'Islamic New Year, start of Muharram' },
  { m: 1, d: 2, ar: 'وصول الإمام الحسين (ع) إلى كربلاء سنة 61هـ', en: 'Imam Husayn (a) arrives at Karbala, 61 AH' },
  { m: 1, d: 7, ar: 'منع الماء عن الإمام الحسين (ع) وأهل بيته وأصحابه', en: 'Water cut off from Imam Husayn (a) and his companions' },
  { m: 1, d: 10, ar: 'عاشوراء: استشهاد الإمام الحسين (ع) وأهل بيته وأصحابه سنة 61هـ', en: 'Ashura: martyrdom of Imam Husayn (a), his family and companions, 61 AH', grief: true },
  { m: 1, d: 25, ar: 'استشهاد الإمام علي بن الحسين زين العابدين (ع) سنة 95هـ', en: 'Martyrdom of Imam Zayn al-Abidin (a), 95 AH', grief: true },
  // 2 صفر
  { m: 2, d: 1, ar: 'دخول رأس الإمام الحسين (ع) وسبايا آل محمد (ص) إلى الشام', en: 'The head of Imam Husayn (a) and the captives brought into Damascus' },
  { m: 2, d: 20, ar: 'زيارة الأربعين: أربعينية الإمام الحسين (ع)', en: 'Arbaeen of Imam Husayn (a)', grief: true },
  { m: 2, d: 28, ar: 'وفاة النبي محمد (ص) سنة 11هـ، واستشهاد الإمام الحسن المجتبى (ع) سنة 50هـ', en: 'Passing of the Prophet (s), 11 AH, and martyrdom of Imam Hasan (a), 50 AH', grief: true },
  { m: 2, d: 'last', ar: 'استشهاد الإمام علي بن موسى الرضا (ع) سنة 203هـ', en: 'Martyrdom of Imam al-Ridha (a), 203 AH', grief: true },
  // 3 ربيع الأول
  { m: 3, d: 1, ar: 'هجرة النبي (ص) من مكة، ومبيت الإمام علي (ع) على فراشه', en: 'Hijra of the Prophet (s); Imam Ali (a) sleeps in his bed' },
  { m: 3, d: 8, ar: 'استشهاد الإمام الحسن العسكري (ع) سنة 260هـ', en: 'Martyrdom of Imam al-Askari (a), 260 AH', grief: true },
  { m: 3, d: 9, ar: 'بداية إمامة الإمام المهدي المنتظر (عج)', en: 'Start of the Imamate of Imam al-Mahdi (aj)' },
  { m: 3, d: 17, ar: 'ولادة النبي محمد (ص)، وولادة الإمام جعفر الصادق (ع) سنة 83هـ', en: 'Birth of the Prophet (s) and of Imam al-Sadiq (a), 83 AH', joy: true },
  // 4 ربيع الآخر
  { m: 4, d: 8, ar: 'ولادة الإمام الحسن العسكري (ع) سنة 232هـ', en: 'Birth of Imam al-Askari (a), 232 AH', joy: true },
  { m: 4, d: 10, ar: 'وفاة السيدة فاطمة المعصومة (ع) سنة 201هـ', en: 'Passing of Lady Fatima al-Masuma (a), 201 AH', grief: true },
  // 5 جمادى الأولى
  { m: 5, d: 5, ar: 'ولادة السيدة زينب الكبرى (ع)', en: 'Birth of Lady Zaynab (a)', joy: true },
  { m: 5, d: 13, ar: 'استشهاد السيدة فاطمة الزهراء (ع) على رواية الخمسة والسبعين يوماً', en: 'Martyrdom of Lady Fatima al-Zahra (a) (75-day report)', grief: true },
  // 6 جمادى الآخرة
  { m: 6, d: 3, ar: 'استشهاد السيدة فاطمة الزهراء (ع) على رواية الخمسة والتسعين يوماً', en: 'Martyrdom of Lady Fatima al-Zahra (a) (95-day report)', grief: true },
  { m: 6, d: 13, ar: 'وفاة السيدة أم البنين (ع)', en: 'Passing of Lady Umm al-Banin (a)', grief: true },
  { m: 6, d: 20, ar: 'ولادة السيدة فاطمة الزهراء (ع)', en: 'Birth of Lady Fatima al-Zahra (a)', joy: true },
  // 7 رجب
  { m: 7, d: 1, ar: 'ولادة الإمام محمد الباقر (ع) سنة 57هـ', en: 'Birth of Imam al-Baqir (a), 57 AH', joy: true },
  { m: 7, d: 3, ar: 'استشهاد الإمام علي الهادي (ع) سنة 254هـ', en: 'Martyrdom of Imam al-Hadi (a), 254 AH', grief: true },
  { m: 7, d: 10, ar: 'ولادة الإمام محمد الجواد (ع) سنة 195هـ', en: 'Birth of Imam al-Jawad (a), 195 AH', joy: true },
  { m: 7, d: 13, ar: 'ولادة أمير المؤمنين الإمام علي (ع) في الكعبة', en: 'Birth of Imam Ali (a) in the Kaaba', joy: true },
  { m: 7, d: 15, ar: 'وفاة السيدة زينب الكبرى (ع) سنة 62هـ', en: 'Passing of Lady Zaynab (a), 62 AH', grief: true },
  { m: 7, d: 25, ar: 'استشهاد الإمام موسى الكاظم (ع) سنة 183هـ', en: 'Martyrdom of Imam al-Kadhim (a), 183 AH', grief: true },
  { m: 7, d: 27, ar: 'المبعث النبوي الشريف', en: 'The Prophet’s (s) mission (Mabath)', joy: true },
  // 8 شعبان
  { m: 8, d: 3, ar: 'ولادة الإمام الحسين (ع) سنة 4هـ', en: 'Birth of Imam Husayn (a), 4 AH', joy: true },
  { m: 8, d: 4, ar: 'ولادة أبي الفضل العباس (ع) سنة 26هـ', en: 'Birth of Abu al-Fadl al-Abbas (a), 26 AH', joy: true },
  { m: 8, d: 5, ar: 'ولادة الإمام علي بن الحسين زين العابدين (ع) سنة 38هـ', en: 'Birth of Imam Zayn al-Abidin (a), 38 AH', joy: true },
  { m: 8, d: 11, ar: 'ولادة علي الأكبر بن الإمام الحسين (ع)', en: 'Birth of Ali al-Akbar (a)', joy: true },
  { m: 8, d: 15, ar: 'ولادة الإمام المهدي المنتظر (عج) سنة 255هـ', en: 'Birth of Imam al-Mahdi (aj), 255 AH', joy: true },
  // 9 شهر رمضان
  { m: 9, d: 1, ar: 'بداية شهر رمضان المبارك', en: 'Start of the month of Ramadan' },
  { m: 9, d: 10, ar: 'وفاة السيدة خديجة الكبرى (ع)', en: 'Passing of Lady Khadija (a)', grief: true },
  { m: 9, d: 15, ar: 'ولادة الإمام الحسن المجتبى (ع) سنة 3هـ', en: 'Birth of Imam Hasan (a), 3 AH', joy: true },
  { m: 9, d: 18, ar: 'الليلة: ليلة التاسع عشر، أولى ليالي القدر', en: 'Tonight: the 19th night, first of the Nights of Qadr' },
  { m: 9, d: 19, ar: 'ضربة أمير المؤمنين الإمام علي (ع) في محراب مسجد الكوفة سنة 40هـ', en: 'Imam Ali (a) struck in the mihrab of Kufa mosque, 40 AH', grief: true },
  { m: 9, d: 20, ar: 'الليلة: ليلة الحادي والعشرين من ليالي القدر', en: 'Tonight: the 21st night, a Night of Qadr' },
  { m: 9, d: 21, ar: 'استشهاد أمير المؤمنين الإمام علي (ع) سنة 40هـ', en: 'Martyrdom of Imam Ali (a), 40 AH', grief: true },
  { m: 9, d: 22, ar: 'الليلة: ليلة الثالث والعشرين من ليالي القدر', en: 'Tonight: the 23rd night, a Night of Qadr' },
  // 10 شوال
  { m: 10, d: 1, ar: 'عيد الفطر المبارك', en: 'Eid al-Fitr', joy: true },
  { m: 10, d: 8, ar: 'ذكرى هدم قبور أئمة البقيع (ع) سنة 1344هـ', en: 'Demolition of the shrines of al-Baqi, 1344 AH', grief: true },
  { m: 10, d: 25, ar: 'استشهاد الإمام جعفر الصادق (ع) سنة 148هـ', en: 'Martyrdom of Imam al-Sadiq (a), 148 AH', grief: true },
  // 11 ذو القعدة
  { m: 11, d: 1, ar: 'ولادة السيدة فاطمة المعصومة (ع) سنة 173هـ', en: 'Birth of Lady Fatima al-Masuma (a), 173 AH', joy: true },
  { m: 11, d: 11, ar: 'ولادة الإمام علي بن موسى الرضا (ع) سنة 148هـ', en: 'Birth of Imam al-Ridha (a), 148 AH', joy: true },
  { m: 11, d: 25, ar: 'يوم دحو الأرض', en: 'Day of Dahw al-Ardh (spreading of the earth)' },
  { m: 11, d: 'last', ar: 'استشهاد الإمام محمد الجواد (ع) سنة 220هـ', en: 'Martyrdom of Imam al-Jawad (a), 220 AH', grief: true },
  // 12 ذو الحجة
  { m: 12, d: 1, ar: 'زواج الإمام علي والسيدة فاطمة الزهراء (ع)', en: 'Marriage of Imam Ali and Lady Fatima (a)', joy: true },
  { m: 12, d: 7, ar: 'استشهاد الإمام محمد الباقر (ع) سنة 114هـ', en: 'Martyrdom of Imam al-Baqir (a), 114 AH', grief: true },
  { m: 12, d: 8, ar: 'يوم التروية، وخروج الإمام الحسين (ع) من مكة إلى العراق سنة 60هـ', en: 'Day of Tarwiya; Imam Husayn (a) leaves Mecca for Iraq, 60 AH' },
  { m: 12, d: 9, ar: 'يوم عرفة، واستشهاد مسلم بن عقيل (ع) سنة 60هـ', en: 'Day of Arafa; martyrdom of Muslim ibn Aqil (a), 60 AH', grief: true },
  { m: 12, d: 10, ar: 'عيد الأضحى المبارك', en: 'Eid al-Adha', joy: true },
  { m: 12, d: 15, ar: 'ولادة الإمام علي الهادي (ع) سنة 212هـ', en: 'Birth of Imam al-Hadi (a), 212 AH', joy: true },
  { m: 12, d: 18, ar: 'عيد الغدير الأغر', en: 'Eid al-Ghadir', joy: true },
  { m: 12, d: 24, ar: 'يوم المباهلة', en: 'Day of Mubahala' },
];
