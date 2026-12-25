import { normalizeDhikr } from '../core/text.js';
/**
 * The only place Quran and dhikr text is written. Sources shown: Quran references, and Shia books for hadith.
 * Item: { text, target, verse?: {text, ref}, note?, ref? }
 */

const V = {
  hamd: { text: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ', ref: 'سورة إبراهيم ٧' },
  istighfar: { text: 'وَاسْتَغْفِرُوا اللَّهَ إِنَّ اللَّهَ غَفُورٌ رَّحِيمٌ', ref: 'سورة المزمل ٢٠' },
  tasbih: { text: 'فَسَبِّحْ بِحَمْدِ رَبِّكَ وَكُن مِّنَ السَّاجِدِينَ', ref: 'سورة الحجر ٩٨' },
  takbir: { text: 'وَلِتُكَبِّرُوا اللَّهَ عَلَىٰ مَا هَدَاكُمْ', ref: 'سورة البقرة ١٨٥' },
  tahlil: { text: 'فَاعْلَمْ أَنَّهُ لَا إِلَٰهَ إِلَّا اللَّهُ', ref: 'سورة محمد ١٩' },
  salawat: { text: 'إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ', ref: 'سورة الأحزاب ٥٦' },
  hawqala: { text: 'مَا شَاءَ اللَّهُ لَا قُوَّةَ إِلَّا بِاللَّهِ', ref: 'سورة الكهف ٣٩' },
};

/** Shown above any dhikr that has no verse or source of its own. */
export const GENERIC_VERSE = { text: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', ref: 'سورة الرعد ٢٨' };

/** Said aloud when a whole session is finished («ذكّرني بالذكر الجاي»): the words of the end card. */
export const DONE_SAY = 'تَقَبَّلَ اللَّهُ';

const TAHLIL_FULL = 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ';

/** Short adhkar offered in the session editor. */
export const CATALOG = [
  { text: 'سُبْحَانَ اللَّهِ', verse: V.tasbih },
  { text: 'الْحَمْدُ لِلَّهِ', verse: V.hamd, note: 'الشكر يزيد النعمة' },
  { text: 'اللَّهُ أَكْبَرُ', verse: V.takbir },
  { text: 'لَا إِلَٰهَ إِلَّا اللَّهُ', verse: V.tahlil },
  { text: 'أَسْتَغْفِرُ اللَّهَ', verse: V.istighfar, note: 'الاستغفار يصفّي القلب' },
  { text: 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَآلِ مُحَمَّدٍ', verse: V.salawat },
  { text: 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ', verse: V.salawat },
  { text: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', verse: V.hawqala, note: 'كنز من كنوز الجنة' },
  { text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', verse: V.tasbih },
  { text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', verse: V.tasbih },
  { text: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', verse: V.istighfar, note: 'الاستغفار يصفّي القلب' },
  { text: 'سُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ وَلَا إِلَٰهَ إِلَّا اللَّهُ وَاللَّهُ أَكْبَرُ', verse: V.tasbih },
  { text: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ' },
  { text: 'لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ' },
  { text: 'مَا شَاءَ اللَّهُ لَا قُوَّةَ إِلَّا بِاللَّهِ' },
  { text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ' },
];

const AYAT_AL_KURSI =
  'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ ' +
  'مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ ' +
  'وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ';

const BASMALA = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';

const IKHLAS = `${BASMALA} ۝ قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ`;

const FALAQ = `${BASMALA} ۝ قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ`;

const NAS = `${BASMALA} ۝ قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ`;

const SAYYID_ISTIGHFAR =
  'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، ' +
  'أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ';

function morningEvening(kind) {
  const middle = kind === 'morning'
    ? { text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ', target: 3 }
    : { text: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ', target: 3 };
  return [
    { text: AYAT_AL_KURSI, target: 1, ref: 'آية الكرسي — سورة البقرة ٢٥٥' },
    { text: IKHLAS, target: 3, ref: 'سورة الإخلاص' },
    { text: FALAQ, target: 3, ref: 'سورة الفلق' },
    { text: NAS, target: 3, ref: 'سورة الناس' },
    { text: SAYYID_ISTIGHFAR, target: 1, ref: 'سيد الاستغفار' },
    { text: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ', target: 3 },
    { text: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا', target: 3 },
    { text: 'حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ', target: 7 },
    middle,
    { text: TAHLIL_FULL, target: 10 },
    { text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', target: 100, verse: V.tasbih },
    { text: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', target: 100, verse: V.istighfar, note: 'الاستغفار يصفّي القلب' },
    { text: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَىٰ نَبِيِّنَا مُحَمَّدٍ', target: 10, verse: V.salawat },
  ];
}

export const DEFAULT_SESSIONS = [
  {
    id: 'after-prayer',
    name: 'تسبيح بعد الصلاة',
    scene: 'garden',
    items: [
      { text: 'سُبْحَانَ اللَّهِ', target: 33, verse: V.tasbih },
      { text: 'الْحَمْدُ لِلَّهِ', target: 33, verse: V.hamd, note: 'الشكر يزيد النعمة' },
      { text: 'اللَّهُ أَكْبَرُ', target: 33, verse: V.takbir },
      { text: TAHLIL_FULL, target: 1 },
    ],
  },
  {
    id: 'zahra',
    name: 'تسبيح الزهراء عليها السلام',
    scene: 'zahra',
    items: [
      { text: 'اللَّهُ أَكْبَرُ', target: 34, verse: V.takbir },
      { text: 'الْحَمْدُ لِلَّهِ', target: 33, verse: V.hamd },
      { text: 'سُبْحَانَ اللَّهِ', target: 33, verse: V.tasbih },
    ],
  },
  { id: 'morning', name: 'أذكار الصباح', scene: 'garden', items: morningEvening('morning') },
  { id: 'evening', name: 'أذكار المساء', scene: 'garden', items: morningEvening('evening') },
  {
    id: 'free',
    name: 'تسبيح حر',
    scene: 'garden',
    items: [{ text: 'سُبْحَانَ اللَّهِ', target: null, verse: V.tasbih }],
  },
];

/** Verse block for an item: its own verse, else its source line only, else the generic verse. */
// A dhikr typed by hand gets the verse of the dhikr it is, found by its words (first match wins).
const WORDS = [
  ['استغفر', 'istighfar'],
  ['صل علي محمد', 'salawat'],
  ['لا حول ولا قوه', 'hawqala'],
  ['لا اله الا الله', 'tahlil'],
  ['سبحان', 'tasbih'],
  ['الحمد لله', 'hamd'],
  ['الله اكبر', 'takbir'],
];

/** Plain letters for matching: no tashkeel, one form of alef, ة as ه, ى as ي. */
export const plain = (t) => normalizeDhikr(t).replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');

export function verseFor(item) {
  if (item.verse) return { text: item.verse.text, ref: item.verse.ref, note: item.note || '' };
  if (item.ref) return { text: '', ref: item.ref, note: item.note || '' };
  const t = plain(item.text || '');
  const hit = WORDS.find(([w]) => t.includes(w));
  const v = hit ? V[hit[1]] : GENERIC_VERSE;
  return { text: v.text, ref: v.ref, note: item.note || '' };
}
