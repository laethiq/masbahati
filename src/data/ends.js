/**
 * The card at the end of a session: a hadith of the Ahl al-Bayt (peace be upon them) about the dhikr that was said.
 * Each one checked in its book (al-Kāfī, ʿUyūn Akhbār al-Riḍā) on thaqalayn.com.
 * tr = meaning in [en, fr, tr, fa, ur]; by = who said it and the book, in the same languages.
 */
import { plain } from './adhkar.js';

const SADIQ = ['Imam al-Ṣādiq (peace be upon him) — al-Kāfī', 'L’Imam al-Sâdiq (paix sur lui) — al-Kâfî', 'İmam Cafer Sadık (a.s.) — el-Kâfî',
  'امام صادق علیه‌السلام — الکافی', 'امام جعفر صادق علیہ السلام — الکافی'];

const KHISAL = ['Imam al-Ṣādiq (peace be upon him) — al-Khiṣāl', 'L’Imam al-Sâdiq (paix sur lui) — al-Khisâl', 'İmam Cafer Sadık (a.s.) — el-Hisâl',
  'امام صادق علیه‌السلام — الخصال', 'امام جعفر صادق علیہ السلام — الخصال'];
const RIDA = ['Imam al-Riḍā (peace be upon him) — ʿUyūn Akhbār al-Riḍā', 'L’Imam al-Ridâ (paix sur lui) — ʿUyûn Akhbâr al-Ridâ', 'İmam Rıza (a.s.) — Uyûnu Ahbâri’r-Rıza',
  'امام رضا علیه‌السلام — عیون اخبار الرضا', 'امام رضا علیہ السلام — عیون اخبار الرضا'];
const PROPHET = ['The Messenger of Allah ﷺ — al-Kāfī', 'Le Messager d’Allah ﷺ — al-Kâfî', 'Resulullah ﷺ — el-Kâfî', 'رسول خدا ﷺ — الکافی', 'رسول اللہ ﷺ — الکافی'];

export const ENDS = {
  // al-Kāfī 2/2/29/4 (from Imam al-Bāqir): the Prophet ﷺ and the man planting saplings
  baqiyat: {
    text: 'إِذَا أَصْبَحْتَ وَأَمْسَيْتَ فَقُلْ: سُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ وَلَا إِلَهَ إِلَّا اللَّهُ وَاللَّهُ أَكْبَرُ، فَإِنَّ لَكَ إِنْ قُلْتَهُ بِكُلِّ تَسْبِيحَةٍ عَشْرَ شَجَرَاتٍ فِي الْجَنَّةِ مِنْ أَنْوَاعِ الْفَاكِهَةِ',
    ref: 'رسول الله ﷺ — الكافي',
    tr: ['Morning and evening, say: Glory be to Allah, praise be to Allah, there is no god but Allah, Allah is the Greatest — for each tasbīḥ you will have ten trees in Paradise, of every kind of fruit.',
      'Le matin et le soir, dis : Gloire à Allah, louange à Allah, il n’y a de dieu qu’Allah, Allah est le plus Grand — pour chaque tasbih tu auras dix arbres au Paradis, de toutes sortes de fruits.',
      'Sabah ve akşam: Sübhanallah, elhamdülillah, lâ ilâhe illallah, Allahu ekber de; her tesbih için cennette her çeşit meyveden on ağacın olur.',
      'هرگاه صبح و شام کردی بگو: سبحان الله و الحمد لله و لا اله الا الله و الله اکبر؛ که برای هر تسبیح ده درخت در بهشت از انواع میوه‌ها داری.',
      'صبح و شام کہو: سبحان اللہ، الحمد للہ، لا الٰہ الا اللہ، اللہ اکبر؛ ہر تسبیح کے بدلے جنت میں تمہارے لیے ہر قسم کے پھلوں کے دس درخت ہوں گے۔'],
    by: PROPHET,
  },
  // al-Khiṣāl 10/5/32: «عجبت لمن فزع من أربع كيف لا يفزع إلى أربع»
  hasbala: {
    text: 'عَجِبْتُ لِمَنْ خَافَ كَيْفَ لَا يَفْزَعُ إِلَى قَوْلِهِ عَزَّ وَجَلَّ: حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ، فَإِنِّي سَمِعْتُ اللَّهَ جَلَّ جَلَالُهُ يَقُولُ بِعَقِبِهَا: فَانْقَلَبُوا بِنِعْمَةٍ مِنَ اللَّهِ وَفَضْلٍ لَمْ يَمْسَسْهُمْ سُوءٌ',
    ref: 'الإمام الصادق عليه السلام — الخصال',
    tr: ['I wonder at one who is afraid: why does he not turn to His words “Allah is enough for us, and He is the best One to rely on”? For I heard Allah say right after it: “So they returned with blessing and favour from Allah; no harm touched them.”',
      'Je m’étonne de celui qui a peur : pourquoi ne se réfugie-t-il pas dans Sa parole « Allah nous suffit, et quel excellent garant » ? Car j’ai entendu Allah dire juste après : « Ils revinrent avec un bienfait et une grâce d’Allah ; aucun mal ne les toucha. »',
      'Korkan kimseye şaşarım: “Allah bize yeter, O ne güzel vekildir” sözüne neden sığınmaz? Çünkü Allah’ın hemen ardından şöyle buyurduğunu işittim: “Allah’tan bir nimet ve lütufla döndüler, onlara hiçbir kötülük dokunmadı.”',
      'در شگفتم از کسی که می‌ترسد، چرا به این سخن خدا پناه نمی‌برد: «حسبنا الله و نعم الوکیل»؟ زیرا شنیدم خدا پس از آن می‌فرماید: «پس با نعمت و فضلی از خدا بازگشتند و هیچ بدی به آنان نرسید.»',
      'مجھے تعجب ہے اس پر جو ڈرتا ہے، وہ اللہ کے اس قول کی پناہ کیوں نہیں لیتا: «حسبنا اللہ ونعم الوکیل»؟ کیونکہ میں نے سنا اللہ اس کے فوراً بعد فرماتا ہے: «پس وہ اللہ کی نعمت اور فضل کے ساتھ لوٹے، انہیں کوئی برائی نہ پہنچی۔»'],
    by: KHISAL,
  },
  yunus: {
    text: 'عَجِبْتُ لِمَنِ اغْتَمَّ كَيْفَ لَا يَفْزَعُ إِلَى قَوْلِهِ عَزَّ وَجَلَّ: لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ، فَإِنِّي سَمِعْتُ اللَّهَ عَزَّ وَجَلَّ يَقُولُ بِعَقِبِهَا: فَاسْتَجَبْنَا لَهُ وَنَجَّيْنَاهُ مِنَ الْغَمِّ وَكَذَلِكَ نُنْجِي الْمُؤْمِنِينَ',
    ref: 'الإمام الصادق عليه السلام — الخصال',
    tr: ['I wonder at one who is grieved: why does he not turn to His words “There is no god but You, glory be to You; I have been one of the wrongdoers”? For I heard Allah say right after it: “So We answered him and saved him from grief; thus do We save the believers.”',
      'Je m’étonne de celui qui est affligé : pourquoi ne se réfugie-t-il pas dans Sa parole « Il n’y a de dieu que Toi, gloire à Toi ; j’ai été du nombre des injustes » ? Car j’ai entendu Allah dire juste après : « Nous l’exauçâmes et le sauvâmes de l’angoisse ; ainsi sauvons-Nous les croyants. »',
      'Kederlenen kimseye şaşarım: “Senden başka ilah yoktur, Seni tesbih ederim; ben zalimlerden oldum” sözüne neden sığınmaz? Çünkü Allah’ın hemen ardından şöyle buyurduğunu işittim: “Biz de duasını kabul ettik ve onu kederden kurtardık; müminleri işte böyle kurtarırız.”',
      'در شگفتم از کسی که اندوهگین است، چرا به این سخن خدا پناه نمی‌برد: «لا اله الا انت سبحانک انی کنت من الظالمین»؟ زیرا شنیدم خدا پس از آن می‌فرماید: «پس دعایش را پذیرفتیم و او را از اندوه رهاندیم، و مؤمنان را این‌گونه نجات می‌دهیم.»',
      'مجھے تعجب ہے اس پر جو غمگین ہے، وہ اللہ کے اس قول کی پناہ کیوں نہیں لیتا: «لا الٰہ الا انت سبحانک انی کنت من الظالمین»؟ کیونکہ میں نے سنا اللہ اس کے فوراً بعد فرماتا ہے: «تو ہم نے اس کی دعا قبول کی اور اسے غم سے نجات دی، اور ہم مومنوں کو اسی طرح نجات دیتے ہیں۔»'],
    by: KHISAL,
  },
  mashallah: {
    text: 'عَجِبْتُ لِمَنْ أَرَادَ الدُّنْيَا وَزِينَتَهَا كَيْفَ لَا يَفْزَعُ إِلَى قَوْلِهِ تَبَارَكَ وَتَعَالَى: مَا شَاءَ اللَّهُ لَا قُوَّةَ إِلَّا بِاللَّهِ، فَإِنِّي سَمِعْتُ اللَّهَ عَزَّ اسْمُهُ يَقُولُ بِعَقِبِهَا: إِنْ تَرَنِ أَنَا أَقَلَّ مِنْكَ مَالًا وَوَلَدًا فَعَسَى رَبِّي أَنْ يُؤْتِيَنِي خَيْرًا مِنْ جَنَّتِكَ',
    ref: 'الإمام الصادق عليه السلام — الخصال',
    tr: ['I wonder at one who wants this world and its adornment: why does he not turn to His words “What Allah wills; there is no strength except with Allah”? For I heard Allah say right after it: “If you see me less than you in wealth and children, perhaps my Lord will give me better than your garden.”',
      'Je m’étonne de celui qui désire ce monde et sa parure : pourquoi ne se réfugie-t-il pas dans Sa parole « Ce qu’Allah veut ; nulle force si ce n’est par Allah » ? Car j’ai entendu Allah dire juste après : « Si tu me vois moins pourvu que toi en biens et en enfants, il se peut que mon Seigneur me donne mieux que ton jardin. »',
      'Dünyayı ve süsünü isteyen kimseye şaşarım: “Mâşâallah, kuvvet ancak Allah’ladır” sözüne neden sığınmaz? Çünkü Allah’ın hemen ardından şöyle buyurduğunu işittim: “Beni mal ve evlat bakımından senden az görüyorsan, umulur ki Rabbim bana senin bahçenden daha hayırlısını verir.”',
      'در شگفتم از کسی که دنیا و زیورش را می‌خواهد، چرا به این سخن خدا پناه نمی‌برد: «ما شاء الله لا قوة الا بالله»؟ زیرا شنیدم خدا پس از آن می‌فرماید: «اگر مرا در مال و فرزند کمتر از خود می‌بینی، امید است پروردگارم بهتر از باغ تو به من بدهد.»',
      'مجھے تعجب ہے اس پر جو دنیا اور اس کی زینت چاہتا ہے، وہ اللہ کے اس قول کی پناہ کیوں نہیں لیتا: «ما شاء اللہ لا قوۃ الا باللہ»؟ کیونکہ میں نے سنا اللہ اس کے فوراً بعد فرماتا ہے: «اگر تو مجھے مال اور اولاد میں اپنے سے کم دیکھتا ہے تو امید ہے میرا رب مجھے تیرے باغ سے بہتر عطا کرے۔»'],
    by: KHISAL,
  },
  // ʿUyūn Akhbār al-Riḍā 2/30/11
  basmala: {
    text: 'إِنَّ بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ أَقْرَبُ إِلَى اسْمِ اللَّهِ الْأَعْظَمِ مِنْ سَوَادِ الْعَيْنِ إِلَى بَيَاضِهَا',
    ref: 'الإمام الرضا عليه السلام — عيون أخبار الرضا',
    tr: ['“In the name of Allah, the Most Compassionate, the Most Merciful” is closer to the Greatest Name of Allah than the black of the eye is to its white.',
      '« Au nom d’Allah, le Tout Miséricordieux, le Très Miséricordieux » est plus proche du Nom suprême d’Allah que le noir de l’œil ne l’est de son blanc.',
      '“Bismillâhirrahmânirrahîm”, Allah’ın İsm-i Âzam’ına, gözün karasının beyazına olan yakınlığından daha yakındır.',
      '«بسم الله الرحمن الرحیم» به اسم اعظم خدا از سیاهی چشم به سفیدی‌اش نزدیک‌تر است.',
      '«بسم اللہ الرحمن الرحیم» اللہ کے اسمِ اعظم سے اس سے بھی زیادہ قریب ہے جتنا آنکھ کی سیاہی اس کی سفیدی سے۔'],
    by: RIDA,
  },
  salawat: {
    text: 'مَنْ لَمْ يَقْدِرْ عَلَى مَا يُكَفِّرُ بِهِ ذُنُوبَهُ فَلْيُكْثِرْ مِنَ الصَّلَاةِ عَلَى مُحَمَّدٍ وَآلِهِ، فَإِنَّهَا تَهْدِمُ الذُّنُوبَ هَدْماً',
    ref: 'الإمام الرضا عليه السلام — عيون أخبار الرضا',
    tr: ['Whoever cannot find what will expiate his sins, let him send many blessings upon Muhammad and his family, for they utterly demolish sins.',
      'Que celui qui ne trouve pas de quoi expier ses péchés multiplie les prières sur Muhammad et sa famille, car elles détruisent entièrement les péchés.',
      'Günahlarına kefaret olacak bir şey bulamayan, Muhammed ve Ehl-i Beyti’ne çokça salavat getirsin; çünkü salavat günahları kökünden yıkar.',
      'هر کس توان جبران گناهانش را ندارد، بر محمد و آلش بسیار صلوات بفرستد؛ زیرا صلوات گناهان را به‌کلی ویران می‌کند.',
      'جو اپنے گناہوں کا کفارہ ادا کرنے کی طاقت نہ رکھے وہ محمد و آلِ محمد پر کثرت سے درود بھیجے، کیونکہ درود گناہوں کو جڑ سے ڈھا دیتا ہے۔'],
    by: ['Imam al-Riḍā (peace be upon him) — ʿUyūn Akhbār al-Riḍā', 'L’Imam al-Ridâ (paix sur lui) — ʿUyûn Akhbâr al-Ridâ', 'İmam Rıza (a.s.) — Uyûnu Ahbâri’r-Rıza',
      'امام رضا علیه‌السلام — عیون اخبار الرضا', 'امام رضا علیہ السلام — عیون اخبار الرضا'],
  },
  istighfar: {
    text: 'خَيْرُ الدُّعَاءِ الاسْتِغْفَارُ',
    ref: 'رسول الله ﷺ — الكافي',
    tr: ['The best of supplication is seeking forgiveness.', 'La meilleure des invocations est la demande de pardon.', 'Duaların en hayırlısı istiğfardır.',
      'بهترین دعا استغفار است.', 'بہترین دعا استغفار ہے۔'],
    by: ['The Messenger of Allah ﷺ — al-Kāfī', 'Le Messager d’Allah ﷺ — al-Kâfî', 'Resulullah ﷺ — el-Kâfî', 'رسول خدا ﷺ — الکافی', 'رسول اللہ ﷺ — الکافی'],
  },
  tasbih: {
    text: 'التَّسْبِيحُ نِصْفُ الْمِيزَانِ، وَالْحَمْدُ لِلَّهِ يَمْلَأُ الْمِيزَانَ، وَاللَّهُ أَكْبَرُ يَمْلَأُ مَا بَيْنَ السَّمَاءِ وَالْأَرْضِ',
    ref: 'أمير المؤمنين عليه السلام — الكافي',
    tr: ['Tasbīḥ is half the Scale, al-ḥamdu lillāh fills the Scale, and Allāhu akbar fills what is between the heavens and the earth.',
      'Le tasbih est la moitié de la Balance, al-hamdu lillah remplit la Balance, et Allahu akbar remplit ce qui est entre le ciel et la terre.',
      'Tesbih mizanın yarısıdır, elhamdülillah mizanı doldurur, Allahu ekber ise gökle yer arasını doldurur.',
      'تسبیح نیمی از ترازوست، الحمدلله ترازو را پر می‌کند، و الله‌اکبر میان آسمان و زمین را پر می‌کند.',
      'تسبیح میزان کا آدھا ہے، الحمد للہ میزان کو بھر دیتا ہے، اور اللہ اکبر آسمان و زمین کے درمیان کو بھر دیتا ہے۔'],
    by: ['Imam ʿAlī, Commander of the Faithful (peace be upon him) — al-Kāfī', 'L’Imam ʿAlî, Commandeur des croyants (paix sur lui) — al-Kâfî',
      'Emîrü’l-Mü’minîn İmam Ali (a.s.) — el-Kâfî', 'امیرالمؤمنین علیه‌السلام — الکافی', 'امیر المؤمنین علیہ السلام — الکافی'],
  },
  hamd: {
    text: 'مَا أَنْعَمَ اللَّهُ عَلَى عَبْدٍ بِنِعْمَةٍ صَغُرَتْ أَوْ كَبُرَتْ فَقَالَ: الْحَمْدُ لِلَّهِ، إِلَّا أَدَّى شُكْرَهَا',
    ref: 'الإمام الصادق عليه السلام — الكافي',
    tr: ['Whenever Allah grants a servant a blessing, small or great, and he says “al-ḥamdu lillāh”, he has given thanks for it.',
      'Chaque fois qu’Allah accorde à un serviteur un bienfait, petit ou grand, et qu’il dit « al-hamdu lillah », il en a rendu grâce.',
      'Allah bir kuluna küçük ya da büyük bir nimet verdiğinde o kul “elhamdülillah” derse, o nimetin şükrünü eda etmiş olur.',
      'خداوند هیچ نعمتی، کوچک یا بزرگ، به بنده‌ای نداد که او بگوید «الحمدلله»، مگر آنکه شکر آن را به جا آورد.',
      'اللہ جب کسی بندے کو چھوٹی یا بڑی نعمت دے اور وہ کہے «الحمد للہ» تو اس نے اس کا شکر ادا کر دیا۔'],
    by: SADIQ,
  },
  tahlil: {
    text: 'مَا مِنْ شَيْءٍ أَعْظَمَ ثَوَاباً مِنْ شَهَادَةِ أَنْ لَا إِلَهَ إِلَّا اللَّهُ',
    ref: 'الإمام الباقر عليه السلام — الكافي',
    tr: ['Nothing has a greater reward than bearing witness that there is no god but Allah.',
      'Rien n’a de plus grande récompense que l’attestation qu’il n’y a de dieu qu’Allah.',
      'Hiçbir şeyin sevabı, Allah’tan başka ilah olmadığına şahitlik etmekten daha büyük değildir.',
      'هیچ چیز پاداشی بزرگ‌تر از گواهی به اینکه معبودی جز خدا نیست ندارد.',
      'لا الٰہ الا اللہ کی گواہی سے بڑھ کر کسی چیز کا ثواب نہیں۔'],
    by: ['Imam al-Bāqir (peace be upon him) — al-Kāfī', 'L’Imam al-Bâqir (paix sur lui) — al-Kâfî', 'İmam Muhammed Bâkır (a.s.) — el-Kâfî',
      'امام باقر علیه‌السلام — الکافی', 'امام محمد باقر علیہ السلام — الکافی'],
  },
  zahra: {
    text: 'تسبيحُ فاطمةَ الزهراءِ عليها السلام في كلِّ يومٍ في دُبُرِ كلِّ صلاةٍ أحبُّ إليَّ من صلاةِ ألفِ ركعةٍ في كلِّ يوم',
    ref: 'الإمام الصادق عليه السلام — الكافي',
    tr: ['The tasbīḥ of Fāṭima al-Zahrāʾ (peace be upon her) after every prayer each day is dearer to me than praying a thousand rakʿas every day.',
      'Le tasbih de Fâtima al-Zahrâ (paix sur elle) après chaque prière, chaque jour, m’est plus cher que de prier mille rak‘as chaque jour.',
      'Her gün her namazın ardından Fatıma Zehra (a.s.) tesbihini çekmek, bana her gün bin rekât namaz kılmaktan daha sevimlidir.',
      'تسبیح فاطمه زهرا علیهاالسلام هر روز پس از هر نماز، نزد من از هزار رکعت نماز در هر روز محبوب‌تر است.',
      'ہر روز ہر نماز کے بعد تسبیحِ فاطمہ زہرا علیہا السلام مجھے ہر روز ہزار رکعت نماز سے زیادہ محبوب ہے۔'],
    by: SADIQ,
  },
  generic: {
    text: 'مَنْ أَكْثَرَ ذِكْرَ اللَّهِ عَزَّ وَجَلَّ أَظَلَّهُ اللَّهُ فِي جَنَّتِهِ',
    ref: 'الإمام الصادق عليه السلام — الكافي',
    tr: ['Whoever remembers Allah, Mighty and Majestic, often, Allah will shade him in His Paradise.',
      'Quiconque invoque abondamment Allah, le Puissant et Majestueux, Allah l’abritera de Son ombre dans Son Paradis.',
      'Allah’ı (azze ve celle) çokça zikreden kişiyi Allah cennetinde gölgelendirir.',
      'هر کس خدای عزّوجلّ را بسیار یاد کند، خداوند او را در بهشتش سایه می‌دهد.',
      'جو اللہ عزّوجلّ کا کثرت سے ذکر کرے، اللہ اسے اپنی جنت میں سایہ عطا کرے گا۔'],
    by: SADIQ,
  },
};

// Which dhikr a text is (first match wins), by its plain letters.
const KINDS = [
  ['istighfar', /استغفر/],
  ['salawat', /صلي?( وسلم)? علي (نبينا |سيدنا )?محمد|الصلاه علي (النبي|محمد)/],
  ['baqiyat', /سبحان الله والحمد لله ولا اله الا الله والله اكبر/],
  ['yunus', /لا اله الا انت سبحانك/],
  ['hasbala', /حسبنا الله ونعم الوكيل/],
  ['mashallah', /ما شاء? ?الله لا قوه الا بالله/],
  ['basmala', /^بسم الله الرحمن الرحيم$/],
  ['hawqala', /لا حول ولا قوه/],
  ['tahlil', /لا اله الا الله/],
  ['tasbih', /سبحان/],
  ['hamd', /الحمد لله/],
  ['takbir', /الله اكبر/],
];

export function kindOf(text) {
  const p = plain(text || '');
  return KINDS.find(([, re]) => re.test(p))?.[0] ?? null;
}

const PRAISE = new Set(['tasbih', 'hamd', 'takbir', 'tahlil']);

/** The end card for a session: by the dhikr said in it. */
export function endFor(session) {
  const kinds = (session?.items || []).map((it) => kindOf(it.text));
  if (session?.id === 'zahra' || kinds.join() === 'takbir,hamd,tasbih') return ENDS.zahra;
  if (!kinds.length) return ENDS.generic;
  if (kinds.every((k) => k && k === kinds[0])) {
    if (kinds[0] === 'takbir') return ENDS.tasbih;
    return ENDS[kinds[0]] ?? ENDS.generic;
  }
  if (kinds.every((k) => PRAISE.has(k))) return ENDS.tasbih;
  return ENDS.generic;
}

const COL = { en: 0, fr: 1, tr: 2, fa: 3, ur: 4 };

/** The card's meaning and source line in a language other than Arabic ({ mean, by }), or null in Arabic. */
export function endMeaning(end, id) {
  const i = COL[id];
  if (i === undefined || !end?.tr) return null;
  return { mean: end.tr[i], by: end.by[i] };
}
