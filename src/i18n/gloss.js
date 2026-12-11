/**
 * How each known dhikr is said (Latin letters) and what it means, for people who do not read Arabic.
 * The dhikr itself always stays in Arabic. Persian and Urdu readers read the Arabic, so they get the meaning only.
 */
import { lang, t } from './index.js';
import { plain } from '../data/adhkar.js';

// [plain words (… = starts with), transliteration, en, fr, tr, fa, ur]
const ADHKAR = [
  ['سبحان الله وبحمده، سبحان الله العظيم…', 'Subḥāna llāhi wa bi-ḥamdih, subḥāna llāhi l-ʿaẓīm',
    'Glory and praise be to Allah; glory be to Allah, the Almighty', 'Gloire et louange à Allah ; gloire à Allah, l’Immense',
    'Allah’ı hamd ile tesbih ederim; yüce Allah’ı tesbih ederim', 'پاک و ستوده است خدا؛ پاک است خدای بزرگ', 'اللہ پاک ہے اپنی حمد کے ساتھ؛ پاک ہے اللہ عظمت والا'],
  ['سبحان الله وبحمده عدد خلقه…', 'Subḥāna llāhi wa bi-ḥamdihi ʿadada khalqih, wa riḍā nafsih, wa zinata ʿarshih, wa midāda kalimātih',
    'Glory and praise be to Allah, as many as His creatures, as much as pleases Him, as heavy as His Throne, as endless as His words',
    'Gloire et louange à Allah, autant que Ses créatures, autant qu’il Lui plaît, du poids de Son Trône et de l’encre de Ses paroles',
    'Allah’ı hamd ile tesbih ederim: yarattıkları sayısınca, rızası kadar, Arşı ağırlığınca ve sözlerinin mürekkebi kadar',
    'پاک و ستوده است خدا، به شمار آفریده‌هایش، به اندازه خشنودی‌اش، به سنگینی عرشش و به امتداد کلماتش',
    'اللہ پاک ہے اپنی حمد کے ساتھ، اپنی مخلوق کی تعداد کے برابر، اپنی رضا کے برابر، اپنے عرش کے وزن اور اپنے کلمات کی سیاہی کے برابر'],
  ['سبحان الله والحمد لله ولا اله الا الله والله اكبر', 'Subḥāna llāh, wa l-ḥamdu lillāh, wa lā ilāha illā llāh, wa llāhu akbar',
    'Glory be to Allah, praise be to Allah, there is no god but Allah, and Allah is the Greatest',
    'Gloire à Allah, louange à Allah, il n’y a de dieu qu’Allah, et Allah est le plus Grand',
    'Allah’ı tesbih ederim, hamd Allah’a mahsustur, Allah’tan başka ilah yoktur, Allah en büyüktür',
    'پاک است خدا، ستایش از آنِ خداست، معبودی جز خدا نیست، و خدا بزرگ‌تر است',
    'اللہ پاک ہے، سب تعریف اللہ کے لیے ہے، اللہ کے سوا کوئی معبود نہیں، اور اللہ سب سے بڑا ہے'],
  ['حسبنا الله ونعم الوكيل', 'Ḥasbunā llāhu wa niʿma l-wakīl', 'Allah is enough for us, and He is the best One to rely on',
    'Allah nous suffit, et quel excellent garant !', 'Allah bize yeter, O ne güzel vekildir', 'خدا ما را بس است و او بهترین کارساز است',
    'ہمیں اللہ کافی ہے اور وہ بہترین کارساز ہے'],
  ['لا اله الا انت سبحانك اني كنت من الظالمين', 'Lā ilāha illā anta subḥānaka innī kuntu mina ẓ-ẓālimīn',
    'There is no god but You, glory be to You; I have been one of the wrongdoers',
    'Il n’y a de dieu que Toi, gloire à Toi ; j’ai été du nombre des injustes', 'Senden başka ilah yoktur, Seni tesbih ederim; ben zalimlerden oldum',
    'معبودی جز تو نیست، پاکی تو را؛ من از ستمکاران بودم', 'تیرے سوا کوئی معبود نہیں، تو پاک ہے؛ بے شک میں ہی ظالموں میں سے تھا'],
  ['ما شاء الله لا قوه الا بالله', 'Mā shāʾa llāh, lā quwwata illā billāh', 'What Allah wills comes to be; there is no strength except with Allah',
    'Ce qu’Allah veut advient ; nulle force si ce n’est par Allah', 'Allah ne dilerse o olur; kuvvet ancak Allah’ladır',
    'آنچه خدا بخواهد همان می‌شود؛ هیچ نیرویی جز به خدا نیست', 'جو اللہ چاہے وہی ہوتا ہے؛ اللہ کے سوا کوئی طاقت نہیں'],
  ['بسم الله الرحمن الرحيم', 'Bismi llāhi r-raḥmāni r-raḥīm', 'In the name of Allah, the Most Compassionate, the Most Merciful',
    'Au nom d’Allah, le Tout Miséricordieux, le Très Miséricordieux', 'Rahman ve Rahim olan Allah’ın adıyla', 'به نام خداوند بخشنده مهربان',
    'اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے'],
  ['سبحان الله وبحمده', 'Subḥāna llāhi wa bi-ḥamdih', 'Glory and praise be to Allah', 'Gloire et louange à Allah',
    'Allah’ı hamd ile tesbih ederim', 'پاک و ستوده است خدا', 'اللہ پاک ہے اپنی حمد کے ساتھ'],
  ['سبحان الله', 'Subḥāna llāh', 'Glory be to Allah', 'Gloire à Allah', 'Allah her eksiklikten münezzehtir', 'پاک و منزه است خدا', 'اللہ پاک ہے'],
  ['الحمد لله', 'Al-ḥamdu lillāh', 'All praise is for Allah', 'Louange à Allah', 'Hamd Allah’a mahsustur', 'ستایش از آنِ خداست', 'سب تعریف اللہ کے لیے ہے'],
  ['الله اكبر', 'Allāhu akbar', 'Allah is the Greatest', 'Allah est le plus Grand', 'Allah en büyüktür', 'خدا بزرگ‌تر است', 'اللہ سب سے بڑا ہے'],
  ['لا اله الا الله وحده لا شريك له…', 'Lā ilāha illā llāhu waḥdahu lā sharīka lah, lahu l-mulku wa lahu l-ḥamd, wa huwa ʿalā kulli shayʾin qadīr',
    'There is no god but Allah, alone, without partner; His is the dominion and His the praise, and He has power over all things',
    'Il n’y a de dieu qu’Allah, seul, sans associé ; à Lui la royauté et la louange, et Il est capable de toute chose',
    'Allah’tan başka ilah yoktur, O tektir, ortağı yoktur; mülk O’nundur, hamd O’nadır ve O her şeye gücü yetendir',
    'معبودی جز خدا نیست، یگانه است و شریکی ندارد؛ فرمانروایی و ستایش از آنِ اوست و او بر هر چیزی تواناست',
    'اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں؛ اسی کی بادشاہی اور اسی کی حمد ہے، اور وہ ہر چیز پر قادر ہے'],
  ['لا اله الا الله', 'Lā ilāha illā llāh', 'There is no god but Allah', 'Il n’y a de dieu qu’Allah', 'Allah’tan başka ilah yoktur', 'معبودی جز خدا نیست', 'اللہ کے سوا کوئی معبود نہیں'],
  ['استغفر الله واتوب اليه', 'Astaghfiru llāha wa atūbu ilayh', 'I seek Allah’s forgiveness and turn to Him in repentance',
    'Je demande pardon à Allah et je me repens à Lui', 'Allah’tan bağışlanma diler, O’na tövbe ederim', 'از خدا آمرزش می‌خواهم و به سوی او بازمی‌گردم', 'میں اللہ سے مغفرت مانگتا ہوں اور اسی کی طرف توبہ کرتا ہوں'],
  ['استغفر الله', 'Astaghfiru llāh', 'I seek Allah’s forgiveness', 'Je demande pardon à Allah', 'Allah’tan bağışlanma dilerim', 'از خدا آمرزش می‌خواهم', 'میں اللہ سے مغفرت مانگتا ہوں'],
  ['اللهم صل علي محمد وال محمد', 'Allāhumma ṣalli ʿalā Muḥammadin wa āli Muḥammad', 'O Allah, send blessings upon Muhammad and the family of Muhammad',
    'Ô Allah, prie sur Muhammad et la famille de Muhammad', 'Allah’ım, Muhammed’e ve Muhammed’in Ehl-i Beyti’ne salât eyle', 'خدایا بر محمد و آل محمد درود فرست', 'اے اللہ! محمد اور آلِ محمد پر درود بھیج'],
  ['اللهم صل وسلم علي نبينا محمد', 'Allāhumma ṣalli wa sallim ʿalā nabiyyinā Muḥammad', 'O Allah, send blessings and peace upon our Prophet Muhammad',
    'Ô Allah, prie sur notre Prophète Muhammad et salue-le', 'Allah’ım, Peygamberimiz Muhammed’e salât ve selam eyle', 'خدایا بر پیامبرمان محمد درود و سلام فرست', 'اے اللہ! ہمارے نبی محمد پر درود و سلام بھیج'],
  ['اللهم صل علي محمد', 'Allāhumma ṣalli ʿalā Muḥammad', 'O Allah, send blessings upon Muhammad', 'Ô Allah, prie sur Muhammad',
    'Allah’ım, Muhammed’e salât eyle', 'خدایا بر محمد درود فرست', 'اے اللہ! محمد پر درود بھیج'],
  ['لا حول ولا قوه الا بالله', 'Lā ḥawla wa lā quwwata illā billāh', 'There is no power and no strength except through Allah',
    'Il n’y a de force ni de puissance qu’en Allah', 'Güç ve kuvvet ancak Allah’ladır', 'هیچ نیرو و توانی جز به [یاری] خدا نیست', 'کوئی طاقت اور قوت نہیں مگر اللہ کی مدد سے'],
  ['الله لا اله الا هو الحي القيوم…', 'Āyat al-Kursī', 'The Throne Verse: Allah, the Ever-Living, the Sustainer of all; nothing on earth or in heaven is beyond His knowledge',
    'Le verset du Trône : Allah, le Vivant, Celui qui subsiste par Lui-même ; rien au ciel ni sur terre n’échappe à Sa science',
    'Âyetü’l-Kürsî: Allah, diri ve her şeyi ayakta tutandır; gökte ve yerde hiçbir şey O’nun ilminin dışında değildir',
    'آیت‌الکرسی: خدا زنده و پاینده است؛ هیچ چیز در آسمان و زمین از دانش او بیرون نیست',
    'آیت الکرسی: اللہ زندہ اور سب کو قائم رکھنے والا ہے؛ آسمان و زمین کی کوئی چیز اس کے علم سے باہر نہیں'],
  ['بسم الله الرحمن الرحيم قل هو الله احد…', 'Sūrat al-Ikhlāṣ', 'Say: He is Allah, the One; Allah, the Eternal Refuge; He neither begets nor is born, and none is equal to Him',
    'Dis : Il est Allah, l’Unique ; Allah, l’Absolu ; Il n’engendre pas et n’est pas engendré, et nul ne Lui est égal',
    'De ki: O Allah birdir; Allah Samed’dir; doğurmamış ve doğurulmamıştır; hiçbir şey O’na denk değildir',
    'بگو: او خدای یگانه است؛ خدای بی‌نیاز؛ نه زاده و نه زاده شده، و هیچ کس همتای او نیست',
    'کہو: وہ اللہ ایک ہے؛ اللہ بے نیاز ہے؛ نہ اس کی اولاد ہے نہ وہ کسی کی اولاد، اور کوئی اس کا ہمسر نہیں'],
  ['بسم الله الرحمن الرحيم قل اعوذ برب الفلق…', 'Sūrat al-Falaq', 'Say: I seek refuge in the Lord of daybreak from the evil of what He created, of the dark night, of witchcraft and of the envier',
    'Dis : je cherche refuge auprès du Seigneur de l’aube contre le mal de ce qu’Il a créé, de la nuit obscure, de la sorcellerie et de l’envieux',
    'De ki: Yarattıklarının şerrinden, karanlığın, büyünün ve hasedin şerrinden sabahın Rabbine sığınırım',
    'بگو: از شرّ آفریده‌ها، شب تاریک، جادوگران و حسود به پروردگار سپیده‌دم پناه می‌برم',
    'کہو: میں صبح کے رب کی پناہ مانگتا ہوں مخلوق کے شر سے، اندھیری رات، جادو اور حسد کرنے والے کے شر سے'],
  ['بسم الله الرحمن الرحيم قل اعوذ برب الناس…', 'Sūrat an-Nās', 'Say: I seek refuge in the Lord, King and God of mankind from the whisperer who withdraws',
    'Dis : je cherche refuge auprès du Seigneur, Roi et Dieu des hommes contre le tentateur sournois',
    'De ki: Sinsi vesvesecinin şerrinden insanların Rabbine, Melik’ine ve İlah’ına sığınırım',
    'بگو: از شرّ وسوسه‌گر پنهان‌شونده به پروردگار و فرمانروا و معبود مردم پناه می‌برم',
    'کہو: میں لوگوں کے رب، بادشاہ اور معبود کی پناہ مانگتا ہوں چھپ کر وسوسہ ڈالنے والے کے شر سے'],
  ['اللهم انت ربي لا اله الا انت…', 'Sayyid al-Istighfār', 'O Allah, You are my Lord; there is no god but You. You created me and I am Your servant… forgive me, for none forgives sins but You',
    'Ô Allah, Tu es mon Seigneur, il n’y a de dieu que Toi. Tu m’as créé et je suis Ton serviteur… pardonne-moi, car nul ne pardonne les péchés que Toi',
    'Allah’ım, sen benim Rabbimsin, senden başka ilah yoktur. Beni sen yarattın, ben senin kulunum… beni bağışla, çünkü günahları ancak sen bağışlarsın',
    'خدایا تو پروردگار منی، معبودی جز تو نیست. مرا آفریدی و من بنده توام… مرا بیامرز که جز تو کسی گناهان را نمی‌آمرزد',
    'اے اللہ! تو میرا رب ہے، تیرے سوا کوئی معبود نہیں۔ تو نے مجھے پیدا کیا اور میں تیرا بندہ ہوں… مجھے بخش دے، کیونکہ تیرے سوا کوئی گناہ نہیں بخشتا'],
  ['بسم الله الذي لا يضر مع اسمه شيء…', 'Bismi llāhi lladhī lā yaḍurru maʿa smihi shayʾun fi l-arḍi wa lā fi s-samāʾ, wa huwa s-samīʿu l-ʿalīm',
    'In the name of Allah, with whose name nothing on earth or in heaven can harm; He is the All-Hearing, the All-Knowing',
    'Au nom d’Allah, avec le nom duquel rien sur terre ni au ciel ne peut nuire ; Il est Celui qui entend et sait tout',
    'Adıyla yerde ve gökte hiçbir şeyin zarar veremediği Allah’ın adıyla; O işitendir, bilendir',
    'به نام خدایی که با نامش هیچ چیز در زمین و آسمان زیان نمی‌رساند، و او شنوا و داناست',
    'اللہ کے نام سے، جس کے نام کے ساتھ زمین و آسمان کی کوئی چیز نقصان نہیں دیتی، اور وہ سننے والا جاننے والا ہے'],
  ['رضيت بالله ربا…', 'Raḍītu billāhi rabbā, wa bil-islāmi dīnā, wa bi-Muḥammadin nabiyyā',
    'I am pleased with Allah as my Lord, Islam as my religion and Muhammad ﷺ as my Prophet',
    'Je suis satisfait d’Allah comme Seigneur, de l’islam comme religion et de Muhammad ﷺ comme Prophète',
    'Rab olarak Allah’tan, din olarak İslam’dan, peygamber olarak Muhammed ﷺ’den razıyım',
    'خشنودم که خدا پروردگارم، اسلام دینم و محمد ﷺ پیامبرم است', 'میں راضی ہوں اللہ کے رب ہونے پر، اسلام کے دین ہونے پر اور محمد ﷺ کے نبی ہونے پر'],
  ['حسبي الله لا اله الا هو…', 'Ḥasbiya llāhu lā ilāha illā huwa, ʿalayhi tawakkaltu wa huwa rabbu l-ʿarshi l-ʿaẓīm',
    'Allah is enough for me; there is no god but Him. In Him I trust, and He is the Lord of the Mighty Throne',
    'Allah me suffit ; il n’y a de dieu que Lui. En Lui je place ma confiance, et Il est le Seigneur du Trône immense',
    'Allah bana yeter; O’ndan başka ilah yoktur. O’na tevekkül ettim; O büyük Arşın Rabbidir',
    'خدا مرا بس است؛ معبودی جز او نیست. بر او توکل کردم و او پروردگار عرش بزرگ است',
    'اللہ مجھے کافی ہے؛ اس کے سوا کوئی معبود نہیں۔ اسی پر میں نے بھروسا کیا اور وہ عرشِ عظیم کا رب ہے'],
  ['اسماء الله الحسني', 'Asmāʾ Allāh al-Ḥusnā', 'The Most Beautiful Names of Allah', 'Les plus beaux Noms d’Allah',
    'Allah’ın en güzel isimleri', 'نام‌های نیکوی خدا', 'اللہ کے خوبصورت نام'],
  ['اعوذ بكلمات الله التامات…', 'Aʿūdhu bi-kalimāti llāhi t-tāmmāti min sharri mā khalaq',
    'I seek refuge in Allah’s perfect words from the evil of what He created', 'Je cherche refuge dans les paroles parfaites d’Allah contre le mal de ce qu’Il a créé',
    'Yarattıklarının şerrinden Allah’ın eksiksiz kelimelerine sığınırım', 'از شرّ آفریده‌ها به کلمات کامل خدا پناه می‌برم', 'میں اللہ کے کامل کلمات کی پناہ مانگتا ہوں اس کی مخلوق کے شر سے'],
];
const COLS = { en: 2, fr: 3, tr: 4, fa: 5, ur: 6 };
const LATIN = new Set(['en', 'fr', 'tr']);

function rowFor(text) {
  const p = plain(text || '');
  return ADHKAR.find(([k]) => (k.endsWith('…') ? p.startsWith(k.slice(0, -1)) : p === k));
}

/** { lat, mean } for a known dhikr in the current language (lat only for Latin-letter languages), or null. */
export function glossFor(text, id = lang()) {
  if (id === 'ar') return null;
  const row = rowFor(text);
  if (!row) return null;
  return { lat: LATIN.has(id) ? row[1] : '', mean: row[COLS[id]] };
}

// The verses shown above the adhkar, in meaning (the verse itself stays in Arabic).
const VERSES = {
  'سورة إبراهيم ٧': ['If you are grateful, I will surely give you more', 'Si vous êtes reconnaissants, J’augmenterai certes Mes bienfaits pour vous',
    'Şükrederseniz, elbette size nimetimi artırırım', 'اگر سپاس گزارید، بی‌گمان [نعمت] شما را افزون می‌کنم', 'اگر تم شکر کرو گے تو میں تمہیں ضرور زیادہ دوں گا'],
  'سورة المزمل ٢٠': ['And seek Allah’s forgiveness; Allah is Forgiving, Merciful', 'Et demandez pardon à Allah ; Allah est Pardonneur et Miséricordieux',
    'Allah’tan bağışlanma dileyin; Allah çok bağışlayan, çok merhametlidir', 'و از خدا آمرزش بخواهید که خدا آمرزنده و مهربان است', 'اور اللہ سے مغفرت مانگو، بے شک اللہ بخشنے والا مہربان ہے'],
  'سورة الحجر ٩٨': ['So glorify your Lord with praise and be among those who prostrate', 'Célèbre la gloire de ton Seigneur et sois de ceux qui se prosternent',
    'Rabbini hamd ile tesbih et ve secde edenlerden ol', 'پس پروردگارت را با ستایش تسبیح گوی و از سجده‌کنندگان باش', 'پس اپنے رب کی حمد کے ساتھ تسبیح کرو اور سجدہ کرنے والوں میں رہو'],
  'سورة البقرة ١٨٥': ['And proclaim Allah’s greatness for having guided you', 'Et proclamez la grandeur d’Allah pour vous avoir guidés',
    'Sizi doğru yola ilettiği için Allah’ı yüceltin', 'و خدا را به پاس آنکه هدایتتان کرد به بزرگی یاد کنید', 'اور اللہ کی بڑائی بیان کرو کہ اس نے تمہیں ہدایت دی'],
  'سورة محمد ١٩': ['So know that there is no god but Allah', 'Sache donc qu’il n’y a de dieu qu’Allah', 'Bil ki Allah’tan başka ilah yoktur',
    'پس بدان که معبودی جز خدا نیست', 'پس جان لو کہ اللہ کے سوا کوئی معبود نہیں'],
  'سورة الأحزاب ٥٦': ['Allah and His angels send blessings upon the Prophet', 'Allah et Ses anges prient sur le Prophète', 'Allah ve melekleri Peygamber’e salât eder',
    'خدا و فرشتگانش بر پیامبر درود می‌فرستند', 'بے شک اللہ اور اس کے فرشتے نبی پر درود بھیجتے ہیں'],
  'سورة الكهف ٣٩': ['What Allah wills; there is no power except through Allah', 'Ce qu’Allah veut ; il n’y a de force qu’en Allah', 'Allah ne dilerse o olur; kuvvet ancak Allah’ındır',
    'آنچه خدا بخواهد؛ هیچ نیرویی جز به [یاری] خدا نیست', 'جو اللہ چاہے؛ کوئی طاقت نہیں مگر اللہ کی'],
  'سورة الرعد ٢٨': ['Truly, in the remembrance of Allah hearts find rest', 'C’est par l’évocation d’Allah que les cœurs se tranquillisent', 'Kalpler ancak Allah’ı anmakla huzur bulur',
    'آگاه باشید که تنها با یاد خدا دل‌ها آرام می‌گیرد', 'سن لو! اللہ کے ذکر ہی سے دلوں کو سکون ملتا ہے'],
};

/** The meaning of a verse shown above a dhikr (by its reference), or ''. */
export function verseMeaning(ref, id = lang()) {
  const row = VERSES[ref];
  return row && id !== 'ar' ? row[COLS[id] - 2] : '';
}

const SURAHS = {
  'البقرة': ['al-Baqara', 2], 'إبراهيم': ['Ibrāhīm', 14], 'الحجر': ['al-Ḥijr', 15], 'الكهف': ['al-Kahf', 18], 'الرعد': ['al-Raʿd', 13],
  'الأحزاب': ['al-Aḥzāb', 33], 'محمد': ['Muḥammad', 47], 'المزمل': ['al-Muzzammil', 73], 'نوح': ['Nūḥ', 71], 'التحريم': ['al-Taḥrīm', 66],
  'الإخلاص': ['al-Ikhlāṣ', 112], 'الفلق': ['al-Falaq', 113], 'الناس': ['al-Nās', 114],
};
const QURAN = { en: 'Quran', fr: 'Coran', tr: 'Kur’an' };
const NAMED = { 'آية الكرسي': 'Āyat al-Kursī', 'سيد الاستغفار': 'Sayyid al-Istighfār' };
const latinDigits = (s) => s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

/** A Quran reference in Latin letters («سورة إبراهيم ٧» → «Quran 14:7 · Ibrāhīm»); Arabic-script languages keep it. */
export function refFor(ref, id = lang()) {
  if (!ref || !LATIN.has(id)) return ref || '';
  return ref.split(' — ').map((part) => {
    if (NAMED[part]) return NAMED[part];
    const m = part.match(/^سورة (\S+)(?: (.+))?$/);
    const s = m && SURAHS[m[1]];
    if (!s) return part;
    const ayah = m[2] ? `:${latinDigits(m[2])}` : '';
    return `${QURAN[id]} ${s[1]}${ayah} · ${s[0]}`;
  }).join(' — ');
}

const DEFAULT_NAMES = {
  'after-prayer': 'تسبيح بعد الصلاة', zahra: 'تسبيح الزهراء عليها السلام', morning: 'أذكار الصباح', evening: 'أذكار المساء', free: 'تسبيح حر',
};

/** A built-in session keeps its name in every language until the person renames it. */
export function sessionName(s) {
  if (!s) return '';
  if (DEFAULT_NAMES[s.id] === s.name) return t(`sess.${s.id}`);
  if (s.id === 'quick' && s.name === 'تسبيح سريع') return t('c.quickName');
  return s.name;
}
