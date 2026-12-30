/**
 * Every word of the home page. The rooms' names come from src/stone/i18n.
 * Every language but English is a machine-made draft, to be read by a native speaker (docs/VISITING.md).
 */
import type { Lang } from '../../src/stone/i18n/core'
import { over } from '../../src/stone/i18n/over'
import type { ZoneId } from '../../src/stone/world/plan'

export type FeatureId = 'lookout' | 'stairs' | 'dive' | 'floors' | 'sledge' | 'pattern' | 'inlay' | 'window' | 'beam' | 'film' | 'guide' | 'aloft' | 'body' | 'headset' | 'piece' | 'new' | 'closer' | 'making' | 'game' | 'trail' | 'india' | 'passport' | 'light' | 'rain' | 'weather' | 'moonlight' | 'lamp' | 'views' | 'photo'
type Two = [title: string, body: string]
export interface PageWords {
  nav: { about: string; spaces: string; experience: string; visit: string; access: string; bazaar: string }
  enter: string; watch: string; tour: string; textGuide: string; skip: string; menuOpen: string; menuClose: string; sections: string; language: string; top: string
  /** The museum's name; the English one is in src/site.ts. */
  title?: string; kicker: string; sub: string; scroll: string; heroAlt: string
  facts: { works: string; scanned: string; languages: string; admission: string; free: string }
  about: { eyebrow: string; title: string; lead: string; body: string; places: string; view: string; none: string }
  spaces: { eyebrow: string; title: string; lede: string; groups: [string, string, string, string]; works: string }
  rooms: Record<ZoneId, string>
  exp: { eyebrow: string; title: string; lede: string; groups: [string, string, string, string]; evening: string; night: string; morning: string; moon: string; startFilm: string; takeTour: string }
  features: Record<FeatureId, Two>
  visit: { eyebrow: string; title: string; best: string; alt: string; steps: [Two, Two, Two, Two] }
  access: { eyebrow: string; title: string; body: string; alt: string; list: string[]; read: string; draft: string }
  close: { partners: string; kicker: string; title: string; shop: string }
  foot: { line: string; visit: string; museum: string; film: string; about: string; credits: string; privacy: string; curators: string }
}

const en: PageWords = {
  nav: { about: 'The mountain', spaces: 'Rooms', experience: 'Experience', visit: 'Visit', access: 'Access', bazaar: 'Bazaar' },
  enter: 'Enter the mountain', watch: 'Watch the film', tour: 'Take the guided tour', textGuide: 'Accessible text guide', skip: 'Skip to content', menuOpen: 'Open menu', menuClose: 'Close menu', sections: 'Sections', language: 'Language', top: 'Back to top',
  kicker: 'A virtual museum of stone', sub: 'A palace with nothing built in it. Somebody took the rest of the mountain away.', scroll: 'Scroll',
  heroAlt: 'Evening over the carved mountain: a red sandstone tower stands in a deep court cut out of the rock, with canyon country beyond',
  facts: { works: 'Sculptures', scanned: '{n}, scanned from the real ones', languages: 'Languages', admission: 'Admission', free: 'Free, in the browser' },
  about: {
    eyebrow: 'The mountain', title: 'Carving is taking away.',
    lead: 'Nothing here was built. A court, a tower, a hall of pillars and a well were all cut out of one stone, the way the rock temples of India were, and what was left is the palace.',
    body: 'Three collections stand in it: the workshop’s own carvings, sculpture from India and its neighbours, and stone from the rest of the world, in scans that museums share openly. Each keeps its own date, place and credit.',
    places: 'places to walk, climb and swim', view: 'sculptures on view', none: 'downloads or sign-up needed',
  },
  spaces: { eyebrow: 'Explore the rooms', title: 'One stone, {n} places', lede: 'From the canyon to the falls. Choose a room and you will be standing in it.', groups: ['Into the mountain', 'The great halls', 'Round the water', 'Open to the sky'], works: '{n} works.' },
  rooms: {
    cleft: 'You come in through a crack in the rock. It turns, and turns again, and keeps the court hidden until the last step.',
    court: 'A tower thirty-one metres high, with no foundations: everything round it was cut away, in the shape of a star. A moat to swim in stands round its foot.',
    ring: 'A gallery bent all the way round the court. The tower shows between its openings, and every room of the mountain has its door here.',
    upper: 'The same circle one storey up, open to the court, with a bridge of stone across to the tower.',
    sanctum: 'Inside the tower. Small flames, one figure.',
    rim: 'The top of the mountain, and seventeen kilometres of surveyed canyon country beyond it.',
    hall: 'Sixty-four pillars left standing in three rings under a dome, with sculpture from India and its neighbours between them.',
    nave: 'A long vaulted room cut to look like timber. In the evening the low sun comes down its whole length.',
    marble: 'White marble bent in a crescent, with stars of coloured stone let into its floor and flowers into its walls, for sculpture from the Nile to the Atlantic.',
    workshop: 'A block split along wedges, a figure coming out of it, a flower set into marble, and the wall where the master draws each work in red ochre first.',
    bazaar: 'The workshop’s own carvings, to walk round, and to buy.',
    stepwell: 'A star sinks into the rock in five terraces, with small stairs crossing on its faces, down to deep green water. A river falls over the cliff to meet it. Climb behind it, and dive in.',
    cells: 'Nine small rooms in the wall of the walk round the pool, each made for a single work.',
    frieze: 'Sixteen great panels run along two curved walls, carved again from works in this museum, in relief that the light brings out.',
    ante: 'A small dark room with one lamp. Wait until you can see; then the last door opens on the Colossus.',
    star: 'A round room under a dome of stone, ring within ring, with small points of gold. At midday the sun comes through its eye and rests on the sun god.',
    colossus: 'A court open to the sky, cut for one figure as tall as a house, turned to the evening sun.',
    dawn: 'A court bent like a new moon beside the Hall of Pillars, with a pool of the same shape, and the sun’s flames and rays laid in its floor.',
    moon: 'Its twin on the other side of the hall, for the evening and the night. The moon waxes and wanes in the stone of its floor.',
    quarry: 'Blocks still stand where they were cut and never fetched: one roped to its sledge, and beside it a pillar half brought to the round.',
    lotus: 'A quiet court behind the Bazaar: a star of water, and one lotus of stone in it.',
  },
  exp: { eyebrow: 'The experience', title: 'Not only for looking', lede: 'Every picture on this page was taken inside the museum.', groups: ['Places to look for', 'Ways to go round', 'The works and the craft', 'Light and weather'], evening: 'Evening', night: 'Night', morning: 'Morning', moon: 'The moon', startFilm: 'Start the film', takeTour: 'Take the tour' },
  features: {
    lookout: ['The whole mountain at evening', 'A small terrace leans out from the Rim. From it you see the court, the tower and the country they were cut from, all at once.'],
    stairs: ['Down the well of stairs', 'Small stairs cross on every face of the Descent, five terraces of them. Choose your own way to the water.'],
    dive: ['Behind the fall, and off the ledge', 'A path leads behind the falling water to a tongue of rock over the pool. Stand there a while, then dive.'],
    floors: ['Sun and moon underfoot', 'Two courts, two floors: flames and rays laid out in stone for the morning, and the moon through all her phases for the night.'],
    sledge: ['The last day in the Quarry', 'The next block is already roped to its sledge, the levers lie ready, and nobody has come for it.'],
    pattern: ['The master’s wall', 'Before the chisel comes the line. On one wall of the Workshop the work is still drawn in red ochre, beside a lotus begun and a lotus finished.'],
    inlay: ['Flowers of stone', 'Petals and leaves of coloured stone let into white marble, level with it, as the inlayers of Agra do it. Come down close.'],
    window: ['A window seven metres wide', 'Go up to the Upper Walk and look through the Nave’s round window, down the whole length of its vault.'],
    beam: ['Noon in the Star Chamber', 'Once a day the sun finds the eye of the dome, and its beam comes to rest on the sun god. Move the sun to noon and watch it arrive.'],
    film: ['A film through the mountain', 'Sit back and be carried from the canyon to the falls, with captions that can be read aloud. Pause it, move along it, or step out and walk from wherever it has brought you.'],
    guide: ['Be shown round', 'Take the guided tour and you are walked from room to room, told what to look at, and waited for. Pause it, skip a stop, or wander off and be led back.'],
    aloft: ['Rise above it', 'Be lifted over the tower or over the pool, turn it under you, and be set down where you stood.'],
    body: ['A world with weight', 'Run, jump, climb a ledge, dive from the lip of the falls and swim out again. The water gives way round you, and you leave wet footprints on the stone.'],
    headset: ['Walk it in a headset', 'Where the browser offers it, the mountain opens at true scale: point to walk, pull the trigger to read about a work. This part has not yet been tried on a real headset.'],
    piece: ['Every work in your hands', 'Open a sculpture, turn it, come close enough to see the chisel, and read what is known of it.'],
    new: ['{n} new works on their stands', 'The newest scans are out: works for the cells, the courts, the Quarry and the galleries, each with its own place, date and credit.'],
    closer: ['A closer look', 'Bring the surface of any work up to sixteen times nearer, with a lamp to bring out the relief and a measure in centimetres where its true size is known.'],
    making: ['See it done', 'Splitting, carving, piercing, turning and inlay, shown step by step, at a bench you can walk round.'],
    game: ['Then try it yourself', 'Carve a block, design a flower in marble, mend a broken figure, or find where each work comes from.'],
    trail: ['Find the animals', 'A trail for families: eight animals hidden among the works, each with a clue. Find them all and keep the page as a picture.'],
    india: ['Where the stone comes from', 'A map of India stands in relief on the wall of the court, with a stud for each place whose carving is shown here.'],
    passport: ['Seals cut in stone', 'Everything you finish leaves a seal in your passport. Save the page as a picture.'],
    light: ['Your own hour of the day', 'The mountain opens in the light outside your window. Take hold of the sun and draw it along its curve to see evening come down the Nave.'],
    rain: ['Let it rain', 'Call up the clouds at any hour. The stone darkens and shines, rings spread over the moat, and it is dry again the moment you step under a roof.'],
    weather: ['Choose your weather', 'Clear sky, rain or a monsoon storm, at any hour. Gusts drive the rain across the courts, puddles gather on the stone, and lightning lights up cliffs and courts for an instant.'],
    moonlight: ['A night with a great moon', 'After dark a very large moon stands over the mountain and lights the courts. Wherever the sky is open, crickets sing.'],
    lamp: ['A lamp in the dark', 'Carry a lamp through the halls at night, and hold it close to a carving to bring out its depth.'],
    views: ['{n} views to stand in', 'Photo mode takes you to the best places in the best light, from rain in the court to the ringed dome, and puts yours back when you leave.'],
    photo: ['Photographs worth keeping', 'Hold still and the light is traced again from exactly where you stand, bounce by bounce.'],
  },
  visit: {
    eyebrow: 'Plan your visit', title: 'Come in your own way', best: 'Best on a laptop or desktop, with headphones. The picture adapts to the device.', alt: 'Walking through the court, with the small plan in the corner',
    steps: [
      ['Open it', 'It runs in any modern browser, on a laptop, tablet or phone. Nothing to install.'],
      ['Look and walk', 'Drag to look round, and click the floor to walk there. W A S D or the arrow keys walk, Shift runs, Space jumps. On a phone, use the ring and drag.'],
      ['Find your way', 'The plan in the corner shows the whole mountain, or only what is round you. Choose a room on it and you are flown there. M hides or shows it, and H shows every control.'],
      ['Bring your time', 'Stay for ten minutes or an evening. Your passport remembers on this device what you have finished.'],
    ],
  },
  access: { eyebrow: 'Accessibility & languages', title: 'Open to everyone', body: 'The labels of the museum, its captions and every control change language at any time, from the entry screen or the toolbar.', alt: 'The museum in Hindi, with a work open', list: ['The whole museum as a page that can be read, searched and printed', 'Every room and work reachable from the keyboard', 'Captions, a voice to read them, and the sounds of the rooms in words', 'A still version for anyone whom motion makes ill'], read: 'Read the museum as a page', draft: '' },
  close: { partners: 'Presented by', kicker: 'The mountain is open', title: 'Step inside', shop: 'Visit the Bazaar' },
  foot: { line: 'A virtual museum of stone, presented by DC Handicrafts and IIT Kharagpur.', visit: 'Visit', museum: 'The museum', film: 'The film', about: 'About', credits: 'Credits and licences', privacy: 'What we keep', curators: 'Curators' },
}

const hi: PageWords = {
  nav: { about: 'पर्वत', spaces: 'कक्ष', experience: 'अनुभव', visit: 'आइए', access: 'सबके लिए', bazaar: 'बाज़ार' },
  enter: 'पर्वत में प्रवेश करें', watch: 'फ़िल्म देखें', tour: 'गाइड के साथ घूमें', textGuide: 'पढ़ने योग्य गाइड', skip: 'सीधे सामग्री पर जाएँ', menuOpen: 'मेन्यू खोलें', menuClose: 'मेन्यू बंद करें', sections: 'भाग', language: 'भाषा', top: 'ऊपर जाएँ',
  title: 'तराशा हुआ पर्वत', kicker: 'पत्थर का एक आभासी संग्रहालय', sub: 'एक महल, जिसमें कुछ भी बनाया नहीं गया। किसी ने बाक़ी पर्वत हटा दिया।', scroll: 'नीचे देखें',
  heroAlt: 'तराशे हुए पर्वत पर शाम: चट्टान में काटे गए गहरे आँगन में लाल बलुआ पत्थर की मीनार, और उसके पार घाटियों का इलाक़ा',
  facts: { works: 'मूर्तियाँ', scanned: '{n}, असली मूर्तियों के स्कैन', languages: 'भाषाएँ', admission: 'प्रवेश', free: 'निःशुल्क, ब्राउज़र में' },
  about: {
    eyebrow: 'पर्वत', title: 'तराशना यानी हटाना।',
    lead: 'यहाँ कुछ भी बनाया नहीं गया। आँगन, मीनार, स्तंभों का मंडप और बावड़ी, सब एक ही पत्थर से काटे गए, जैसे भारत के शैल मंदिर काटे गए थे। जो बचा, वही महल है।',
    body: 'इसमें तीन संग्रह हैं: कार्यशाला की अपनी मूर्तियाँ, भारत और उसके पड़ोस की मूर्तिकला, और बाक़ी दुनिया का पत्थर, उन स्कैनों में जिन्हें संग्रहालय सबके साथ बाँटते हैं। हर कृति के साथ उसका समय, स्थान और श्रेय लिखा है।',
    places: 'जगहें, चलने, चढ़ने और तैरने के लिए', view: 'मूर्तियाँ प्रदर्शित', none: 'डाउनलोड या साइन-अप की ज़रूरत',
  },
  spaces: { eyebrow: 'कक्षों को देखें', title: 'एक पत्थर, {n} जगहें', lede: 'घाटी से झरने तक। कोई कक्ष चुनिए और आप उसी में खड़े होंगे।', groups: ['पर्वत के भीतर', 'बड़े कक्ष', 'पानी के चारों ओर', 'खुले आकाश के नीचे'], works: '{n} कृतियाँ।' },
  rooms: {
    cleft: 'आप चट्टान की एक दरार से भीतर आते हैं। वह मुड़ती है, फिर मुड़ती है, और आख़िरी क़दम तक आँगन को छिपाए रखती है।',
    court: 'इकतीस मीटर ऊँची मीनार, जिसकी कोई नींव नहीं: उसके चारों ओर का सब कुछ तारे के आकार में काट दिया गया। उसके पैरों में पानी की खाई है, जिसमें तैरा जा सकता है।',
    ring: 'आँगन के चारों ओर घूमती दीर्घा। इसके झरोखों से मीनार दिखती है, और यहीं से पर्वत के कक्षों के द्वार खुलते हैं।',
    upper: 'वही घेरा एक मंज़िल ऊपर, आँगन की ओर खुला, और मीनार तक पत्थर का एक पुल।',
    sanctum: 'मीनार के भीतर। छोटी-छोटी ज्योतियाँ, एक मूर्ति।',
    rim: 'पर्वत की चोटी, और उसके पार सत्रह किलोमीटर तक मापी हुई घाटियों की भूमि।',
    hall: 'गुंबद के नीचे तीन घेरों में खड़े छोड़े गए चौंसठ स्तंभ, और उनके बीच भारत और उसके पड़ोस की मूर्तिकला।',
    nave: 'मेहराबी छत वाला लंबा कक्ष, जो लकड़ी जैसा दिखने के लिए तराशा गया। शाम को नीचा सूरज इसकी पूरी लंबाई में उतर आता है।',
    marble: 'अर्धचंद्र की तरह मुड़ा सफ़ेद संगमरमर, जिसके फ़र्श में रंगीन पत्थर के तारे और दीवारों में फूल जड़े हैं। यहाँ नील से अटलांटिक तक की मूर्तिकला है।',
    workshop: 'पच्चरों से चीरी गई शिला, उससे निकलती मूर्ति, संगमरमर में जड़ा फूल, और वह दीवार जहाँ उस्ताद हर काम को पहले गेरू से आँकता है।',
    bazaar: 'कार्यशाला की अपनी मूर्तियाँ, चारों ओर से देखने के लिए, और ख़रीदने के लिए।',
    stepwell: 'एक तारा पाँच चबूतरों में चट्टान के भीतर उतरता है, गहरे हरे पानी तक, और उसके किनारों पर छोटी सीढ़ियाँ एक-दूसरे को काटती हैं। चट्टान से एक नदी गिरकर उसमें मिलती है। उसके पीछे जाइए, और ग़ोता लगाइए।',
    cells: 'पानी के चारों ओर के गलियारे की दीवार में नौ छोटे कक्ष, हर एक केवल एक कृति के लिए।',
    frieze: 'दो घुमावदार दीवारों पर सोलह बड़े फलक, इसी संग्रहालय की कृतियों से फिर तराशे गए, जिनका उभार रोशनी में निखरता है।',
    ante: 'एक छोटा अँधेरा कक्ष, जिसमें एक दीया है। आँखों को अभ्यस्त होने दीजिए; फिर आख़िरी द्वार महामूर्ति पर खुलता है।',
    star: 'पत्थर के गुंबद के नीचे एक गोल कक्ष, वलय के भीतर वलय, और सोने के छोटे-छोटे बिंदु। दोपहर में सूरज उसकी आँख से उतरकर सूर्य देव पर ठहरता है।',
    colossus: 'खुले आकाश के नीचे एक आँगन, जो मकान जितनी ऊँची एक ही मूर्ति के लिए काटा गया, और उसका मुख शाम के सूरज की ओर है।',
    dawn: 'स्तंभों के मंडप के पास नए चाँद जैसा मुड़ा आँगन, उसी आकार का जलकुंड, और फ़र्श में सूरज की लपटें और किरणें।',
    moon: 'मंडप के दूसरी ओर उसका जुड़वाँ, शाम और रात के लिए। इसके फ़र्श के पत्थर में चाँद बढ़ता और घटता है।',
    quarry: 'शिलाएँ वहीं खड़ी हैं जहाँ काटी गईं और कभी ले जाई नहीं गईं: एक अपनी स्लेज से बँधी है, और उसके पास एक स्तंभ आधा गोल किया हुआ।',
    lotus: 'बाज़ार के पीछे एक शांत आँगन: पानी का एक तारा, और उसमें पत्थर का एक कमल।',
  },
  exp: { eyebrow: 'अनुभव', title: 'केवल देखने के लिए नहीं', lede: 'इस पृष्ठ की हर तस्वीर संग्रहालय के भीतर ली गई है।', groups: ['ढूँढ़ने लायक जगहें', 'घूमने के तरीक़े', 'कृतियाँ और शिल्प', 'रोशनी और मौसम'], evening: 'शाम', night: 'रात', morning: 'सुबह', moon: 'चाँद', startFilm: 'फ़िल्म शुरू करें', takeTour: 'गाइड के साथ चलें' },
  features: {
    lookout: ['शाम में पूरा पर्वत', 'कगार से एक छोटा चबूतरा आगे निकलता है। वहाँ से आँगन, मीनार और वह भूमि जिससे वे काटे गए, सब एक साथ दिखते हैं।'],
    stairs: ['सीढ़ियों के कुएँ में नीचे', 'उतराई के हर किनारे पर छोटी सीढ़ियाँ एक-दूसरे को काटती हैं, पूरे पाँच चबूतरों तक। पानी तक का अपना रास्ता चुनिए।'],
    dive: ['झरने के पीछे, और चट्टान से पानी में', 'गिरते पानी के पीछे से एक रास्ता कुंड के ऊपर निकली चट्टान की जीभ तक जाता है। वहाँ कुछ देर ठहरिए, फिर ग़ोता लगाइए।'],
    floors: ['पैरों तले सूरज और चाँद', 'दो आँगन, दो फ़र्श: सुबह के लिए पत्थर में बिछी लपटें और किरणें, और रात के लिए अपनी सभी कलाओं में चाँद।'],
    sledge: ['खदान का आख़िरी दिन', 'अगली शिला स्लेज से बँध चुकी है, सब्बल पास रखे हैं, और उसे लेने कोई नहीं आया।'],
    pattern: ['उस्ताद की दीवार', 'छेनी से पहले रेखा आती है। कार्यशाला की एक दीवार पर काम अब भी गेरू से अंकित है, पास में एक अधूरा कमल और एक पूरा।'],
    inlay: ['पत्थर के फूल', 'सफ़ेद संगमरमर में उसी की सतह पर जड़ी रंगीन पत्थर की पंखुड़ियाँ और पत्तियाँ, जैसे आगरा के कारीगर जड़ते हैं। झुककर पास से देखिए।'],
    window: ['सात मीटर चौड़ी खिड़की', 'ऊपरी परिक्रमा पर जाइए और चैत्य कक्ष की गोल खिड़की से उसकी मेहराबी छत की पूरी लंबाई देखिए।'],
    beam: ['तारा कक्ष में दोपहर', 'दिन में एक बार सूरज गुंबद की आँख तक पहुँचता है और उसकी किरण सूर्य देव पर ठहरती है। सूरज को दोपहर तक खींचिए और उसे आते देखिए।'],
    film: ['पर्वत के बीच से एक फ़िल्म', 'आराम से बैठिए और घाटी से झरने तक चलिए; पंक्तियाँ पढ़कर सुनाई भी जा सकती हैं। इसे रोकिए, आगे-पीछे कीजिए, या जहाँ पहुँचे हैं वहीं से उतरकर चलिए।'],
    guide: ['कोई साथ घुमाए', 'गाइड के साथ आप कक्ष-दर-कक्ष चलते हैं, बताया जाता है कि क्या देखना है, और आपका इंतज़ार भी होता है। रोकिए, कोई पड़ाव छोड़िए, या भटक जाइए और वापस लाए जाइए।'],
    aloft: ['ऊपर उठिए', 'मीनार या पानी के ऊपर उठिए, उसे अपने नीचे घुमाइए, और वहीं उतर आइए जहाँ खड़े थे।'],
    body: ['एक दुनिया जिसमें वज़न है', 'दौड़िए, कूदिए, चट्टान पर चढ़िए, झरने के किनारे से ग़ोता लगाइए और तैरकर बाहर आइए। पानी आपके चारों ओर हटता है, और पत्थर पर आपके गीले पैरों के निशान रह जाते हैं।'],
    headset: ['हेडसेट पहनकर घूमिए', 'जहाँ ब्राउज़र यह सुविधा दे, पर्वत अपने असली आकार में खुलता है: चलने के लिए इशारा कीजिए, कृति के बारे में पढ़ने के लिए ट्रिगर दबाइए। इसे अभी किसी असली हेडसेट पर आज़माया नहीं गया है।'],
    piece: ['हर कृति आपके हाथों में', 'मूर्ति को खोलिए, घुमाइए, इतना पास आइए कि छेनी के निशान दिखें, और उसके बारे में जो ज्ञात है वह पढ़िए।'],
    new: ['अपने आसनों पर {n} नई कृतियाँ', 'सबसे नए स्कैन आ गए हैं: कोठरियों, आँगनों, खदान और दीर्घाओं के लिए, हर एक अपने स्थान, समय और श्रेय के साथ।'],
    closer: ['और पास से', 'किसी भी कृति की सतह को सोलह गुना तक पास लाइए, उभार दिखाने के लिए एक दीया साथ, और जहाँ असली नाप ज्ञात है वहाँ सेंटीमीटर का पैमाना।'],
    making: ['बनते हुए देखिए', 'शिला चीरना, तराशना, जाली काटना, ख़राद और जड़ाई, क़दम-दर-क़दम, ऐसी चौकी पर जिसके चारों ओर आप घूम सकते हैं।'],
    game: ['फिर ख़ुद कीजिए', 'शिला तराशिए, संगमरमर में फूल रचिए, टूटी मूर्ति जोड़िए, या पता कीजिए कि कौन-सी कृति कहाँ से आई है।'],
    trail: ['जानवरों को ढूँढ़िए', 'परिवारों के लिए एक खोज: कृतियों के बीच छिपे आठ जानवर, हर एक का एक संकेत। सबको ढूँढ़िए और पन्ने को तस्वीर की तरह रख लीजिए।'],
    india: ['पत्थर कहाँ से आता है', 'आँगन की दीवार पर भारत का नक़्शा उभरा हुआ है, और जिस-जिस जगह का शिल्प यहाँ है वहाँ एक कील जड़ी है।'],
    passport: ['पत्थर में कटी मुहरें', 'जो कुछ आप पूरा करते हैं, उसकी मुहर आपके पासपोर्ट में लग जाती है। पन्ने को तस्वीर की तरह सहेजिए।'],
    light: ['दिन का अपना पहर', 'पर्वत उसी रोशनी में खुलता है जो आपकी खिड़की के बाहर है। सूरज को पकड़कर उसकी राह पर खींचिए और शाम को चैत्य कक्ष में उतरते देखिए।'],
    rain: ['बारिश होने दीजिए', 'किसी भी समय बादल बुलाइए। पत्थर गहरा होकर चमकता है, पानी पर छल्ले फैलते हैं, और छत के नीचे क़दम रखते ही सब सूखा है।'],
    weather: ['अपना मौसम चुनिए', 'साफ़ आसमान, बारिश या मानसूनी तूफ़ान, किसी भी समय। हवा के झोंके बारिश को आँगनों में उड़ा ले जाते हैं, पत्थर पर जगह-जगह पानी भरता है, और बिजली कौंधते ही चट्टानें और आँगन पल भर को जगमगा उठते हैं।'],
    moonlight: ['बड़े चाँद की रात', 'अँधेरा होने पर पर्वत के ऊपर एक बहुत बड़ा चाँद होता है और उसकी रोशनी आँगनों में भर जाती है। जहाँ भी ऊपर खुला आसमान है, वहाँ झींगुर बोलते हैं।'],
    lamp: ['अँधेरे में एक दीया', 'रात में दीया लेकर कक्षों से गुज़रिए, और उसे नक़्क़ाशी के पास ले जाइए ताकि उसकी गहराई उभरे।'],
    views: ['खड़े होने के लिए {n} दृश्य', 'फ़ोटो मोड आपको सबसे अच्छी रोशनी में सबसे अच्छी जगहों पर ले जाता है, आँगन की बारिश से लेकर वलयों वाले गुंबद तक, और जाते समय आपकी जगह लौटा देता है।'],
    photo: ['सहेजने लायक तस्वीरें', 'स्थिर रहिए, और रोशनी ठीक वहीं से, जहाँ आप खड़े हैं, हर टकराव के साथ दोबारा गिनी जाती है।'],
  },
  visit: {
    eyebrow: 'आने की तैयारी', title: 'अपने ढंग से आइए', best: 'लैपटॉप या डेस्कटॉप पर, हेडफ़ोन के साथ सबसे अच्छा। तस्वीर उपकरण के अनुसार ढल जाती है।', alt: 'आँगन में चलते हुए, कोने में छोटा नक़्शा',
    steps: [
      ['खोलिए', 'यह किसी भी आधुनिक ब्राउज़र में चलता है, लैपटॉप, टैबलेट या फ़ोन पर। कुछ इंस्टॉल नहीं करना।'],
      ['देखिए और चलिए', 'चारों ओर देखने के लिए खींचिए, और चलने के लिए फ़र्श पर क्लिक कीजिए। W A S D या तीर वाली कुंजियों से चलिए, Shift से दौड़िए, Space से कूदिए। फ़ोन पर घेरे से चलिए और खींचकर देखिए।'],
      ['रास्ता ढूँढ़िए', 'कोने का नक़्शा पूरा पर्वत दिखाता है, या केवल आपके आसपास का हिस्सा। उस पर कोई कक्ष चुनिए और आप वहाँ पहुँचा दिए जाएँगे। M से वह छिपता या दिखता है, और H से हर नियंत्रण दिखता है।'],
      ['अपना समय लाइए', 'दस मिनट रुकिए या पूरी शाम। आपने जो पूरा किया है, आपका पासपोर्ट उसे इसी उपकरण पर याद रखता है।'],
    ],
  },
  access: { eyebrow: 'सुगमता और भाषाएँ', title: 'सबके लिए खुला', body: 'संग्रहालय के लेबल, पंक्तियाँ और हर नियंत्रण की भाषा कभी भी बदली जा सकती है, प्रवेश के पर्दे से या पट्टी से।', alt: 'हिन्दी में संग्रहालय, एक कृति खुली हुई', list: ['पूरा संग्रहालय एक पृष्ठ के रूप में, पढ़ने, खोजने और छापने के लिए', 'हर कक्ष और कृति तक कीबोर्ड से पहुँच', 'पंक्तियाँ, उन्हें पढ़ने वाली आवाज़, और कक्षों की ध्वनियाँ शब्दों में', 'जिन्हें गति से परेशानी होती है उनके लिए एक स्थिर रूप'], read: 'संग्रहालय को पृष्ठ की तरह पढ़ें', draft: 'यह हिन्दी पाठ एक मसौदा है, जिसे अभी किसी हिन्दीभाषी ने जाँचा नहीं है।' },
  close: { partners: 'प्रस्तुतकर्ता', kicker: 'पर्वत खुला है', title: 'भीतर आइए', shop: 'बाज़ार देखें' },
  foot: { line: 'पत्थर का एक आभासी संग्रहालय, DC Handicrafts और IIT Kharagpur की प्रस्तुति।', visit: 'आइए', museum: 'संग्रहालय', film: 'फ़िल्म', about: 'परिचय', credits: 'श्रेय और लाइसेंस', privacy: 'हम क्या रखते हैं', curators: 'संग्रहपाल' },
}

const bn: PageWords = {
  nav: { about: 'পাহাড়', spaces: 'ঘরগুলি', experience: 'অভিজ্ঞতা', visit: 'আসুন', access: 'সবার জন্য', bazaar: 'বাজার' },
  enter: 'পাহাড়ে প্রবেশ করুন', watch: 'ছবিটি দেখুন', tour: 'গাইডের সঙ্গে ঘুরুন', textGuide: 'পড়ার উপযোগী গাইড', skip: 'সরাসরি মূল অংশে যান', menuOpen: 'মেনু খুলুন', menuClose: 'মেনু বন্ধ করুন', sections: 'অংশ', language: 'ভাষা', top: 'উপরে যান',
  title: 'খোদাই করা পাহাড়', kicker: 'পাথরের এক ভার্চুয়াল জাদুঘর', sub: 'এমন এক প্রাসাদ যেখানে কিছুই গড়া হয়নি। কেউ বাকি পাহাড়টা সরিয়ে নিয়েছে।', scroll: 'নিচে দেখুন',
  heroAlt: 'খোদাই করা পাহাড়ে সন্ধ্যা: পাথর কেটে তৈরি গভীর প্রাঙ্গণে লাল বেলেপাথরের মিনার, আর তার ওপারে গিরিখাতের দেশ',
  facts: { works: 'ভাস্কর্য', scanned: '{n}টি, আসল ভাস্কর্যের স্ক্যান', languages: 'ভাষা', admission: 'প্রবেশ', free: 'বিনামূল্যে, ব্রাউজারেই' },
  about: {
    eyebrow: 'পাহাড়', title: 'খোদাই মানে সরিয়ে নেওয়া।',
    lead: 'এখানে কিছুই গড়া হয়নি। প্রাঙ্গণ, মিনার, স্তম্ভের মণ্ডপ আর কুয়ো, সবই এক পাথর কেটে বের করা, যেমন করে ভারতের শৈলমন্দির কাটা হয়েছিল। যা রয়ে গেছে, সেটাই প্রাসাদ।',
    body: 'এখানে তিনটি সংগ্রহ আছে: কর্মশালার নিজের কাজ, ভারত ও তার প্রতিবেশীদের ভাস্কর্য, আর বাকি পৃথিবীর পাথর, এমন সব স্ক্যানে যা জাদুঘরগুলি সবার সঙ্গে ভাগ করে নেয়। প্রতিটির সঙ্গে তার সময়, স্থান ও কৃতজ্ঞতা লেখা আছে।',
    places: 'জায়গা, হাঁটা, চড়া আর সাঁতারের জন্য', view: 'ভাস্কর্য প্রদর্শিত', none: 'ডাউনলোড বা সাইন-আপের দরকার',
  },
  spaces: { eyebrow: 'ঘরগুলি দেখুন', title: 'এক পাথর, {n}টি জায়গা', lede: 'গিরিখাত থেকে জলপ্রপাত পর্যন্ত। একটি ঘর বেছে নিন, আপনি সেখানেই দাঁড়িয়ে থাকবেন।', groups: ['পাহাড়ের ভিতরে', 'বড় ঘরগুলি', 'জলের চারপাশে', 'খোলা আকাশের নিচে'], works: '{n}টি কাজ।' },
  rooms: {
    cleft: 'পাথরের এক ফাটল দিয়ে আপনি ভিতরে আসেন। সেটি বাঁক নেয়, আবার বাঁক নেয়, আর শেষ পা পর্যন্ত প্রাঙ্গণকে লুকিয়ে রাখে।',
    court: 'একত্রিশ মিটার উঁচু এক মিনার, যার কোনও ভিত নেই: তার চারপাশের সবটুকু তারার আকারে কেটে ফেলা হয়েছে। পায়ের কাছে জলের পরিখা, সেখানে সাঁতার কাটা যায়।',
    ring: 'প্রাঙ্গণকে ঘিরে বাঁকানো এক দালান। তার ফাঁক দিয়ে মিনার দেখা যায়, আর এখান থেকেই পাহাড়ের ঘরগুলির দরজা খোলে।',
    upper: 'একই বৃত্ত এক তলা উপরে, প্রাঙ্গণের দিকে খোলা, আর মিনার পর্যন্ত পাথরের একটি সেতু।',
    sanctum: 'মিনারের ভিতরে। ছোট ছোট শিখা, একটি মূর্তি।',
    rim: 'পাহাড়ের চূড়া, আর তার ওপারে সতেরো কিলোমিটার জুড়ে মাপা গিরিখাতের দেশ।',
    hall: 'গম্বুজের নিচে তিন বৃত্তে দাঁড় করিয়ে রাখা চৌষট্টিটি স্তম্ভ, আর তাদের মাঝে ভারত ও তার প্রতিবেশীদের ভাস্কর্য।',
    nave: 'খিলান-ছাদের একটি লম্বা ঘর, কাঠের মতো দেখতে করে কাটা। সন্ধ্যায় নিচু সূর্য তার পুরো দৈর্ঘ্য বেয়ে নেমে আসে।',
    marble: 'অর্ধচন্দ্রের মতো বাঁকানো সাদা মার্বেল, যার মেঝেতে রঙিন পাথরের তারা আর দেয়ালে ফুল বসানো। এখানে নীল নদ থেকে আটলান্টিক পর্যন্ত ভাস্কর্য।',
    workshop: 'গোঁজ দিয়ে চেরা পাথর, তার ভিতর থেকে বেরিয়ে আসা মূর্তি, মার্বেলে বসানো ফুল, আর সেই দেয়াল যেখানে ওস্তাদ প্রতিটি কাজ আগে গেরিমাটি দিয়ে আঁকেন।',
    bazaar: 'কর্মশালার নিজের কাজ, ঘুরে ঘুরে দেখার জন্য, আর কেনার জন্য।',
    stepwell: 'একটি তারা পাঁচ ধাপে পাথরের ভিতরে নেমে গেছে গভীর সবুজ জল পর্যন্ত, আর তার গায়ে ছোট ছোট সিঁড়ি একে অন্যকে পেরিয়ে যায়। খাদ বেয়ে একটি নদী এসে পড়ে তাতে। তার পিছনে উঠুন, আর ঝাঁপ দিন।',
    cells: 'জলের চারপাশের পথের দেয়ালে নয়টি ছোট ঘর, প্রতিটি একটিমাত্র কাজের জন্য।',
    frieze: 'দুটি বাঁকানো দেয়ালে ষোলোটি বড় ফলক, এই জাদুঘরেরই কাজ থেকে আবার খোদাই করা, যার উঁচু-নিচু আলোয় ফুটে ওঠে।',
    ante: 'একটি প্রদীপ নিয়ে একটি ছোট অন্ধকার ঘর। চোখ সয়ে আসা পর্যন্ত থাকুন; তারপর শেষ দরজাটি মহামূর্তির সামনে খোলে।',
    star: 'পাথরের গম্বুজের নিচে একটি গোল ঘর, বলয়ের ভিতরে বলয়, আর তাতে সোনার ছোট ছোট বিন্দু। দুপুরে সূর্য তার চোখ দিয়ে নেমে এসে সূর্যদেবের উপর থামে।',
    colossus: 'খোলা আকাশের নিচে এক প্রাঙ্গণ, বাড়ির মতো উঁচু একটিমাত্র মূর্তির জন্য কাটা, যার মুখ অস্তগামী সূর্যের দিকে।',
    dawn: 'স্তম্ভের মণ্ডপের পাশে নতুন চাঁদের মতো বাঁকানো প্রাঙ্গণ, একই আকারের জলাশয়, আর মেঝেতে সূর্যের শিখা ও কিরণ।',
    moon: 'মণ্ডপের অন্য পাশে তার যমজ, সন্ধ্যা আর রাতের জন্য। এর মেঝের পাথরে চাঁদ বাড়ে আর কমে।',
    quarry: 'পাথরের চাঁইগুলি সেখানেই দাঁড়িয়ে যেখানে কাটা হয়েছিল, কেউ নিতে আসেনি: একটি তার স্লেজে বাঁধা, আর পাশে একটি স্তম্ভ আধখানা গোল করা।',
    lotus: 'বাজারের পিছনে এক শান্ত প্রাঙ্গণ: জলের একটি তারা, আর তাতে পাথরের একটি পদ্ম।',
  },
  exp: { eyebrow: 'অভিজ্ঞতা', title: 'শুধু দেখার জন্য নয়', lede: 'এই পাতার প্রতিটি ছবি জাদুঘরের ভিতরে তোলা।', groups: ['খুঁজে দেখার জায়গা', 'ঘোরার নানা উপায়', 'শিল্পকর্ম ও কারুকাজ', 'আলো আর আবহাওয়া'], evening: 'সন্ধ্যা', night: 'রাত', morning: 'সকাল', moon: 'চাঁদ', startFilm: 'ছবিটি শুরু করুন', takeTour: 'গাইডের সঙ্গে চলুন' },
  features: {
    lookout: ['সন্ধ্যায় গোটা পাহাড়', 'কিনারা থেকে একটি ছোট চত্বর এগিয়ে আছে। সেখান থেকে প্রাঙ্গণ, মিনার আর যে দেশ থেকে তাদের কাটা, সব একসঙ্গে দেখা যায়।'],
    stairs: ['সিঁড়ির কুয়ো বেয়ে নিচে', 'অবতরণের প্রতিটি গায়ে ছোট সিঁড়ি একে অন্যকে পেরিয়ে যায়, পুরো পাঁচ ধাপ জুড়ে। জল পর্যন্ত নিজের পথ বেছে নিন।'],
    dive: ['জলপ্রপাতের পিছনে, আর পাথর থেকে জলে', 'পড়ন্ত জলের পিছন দিয়ে একটি পথ যায় জলাশয়ের উপর এগিয়ে থাকা পাথরের জিভ পর্যন্ত। সেখানে একটু দাঁড়ান, তারপর ঝাঁপ দিন।'],
    floors: ['পায়ের নিচে সূর্য আর চাঁদ', 'দুটি প্রাঙ্গণ, দুটি মেঝে: সকালের জন্য পাথরে বিছানো শিখা ও কিরণ, আর রাতের জন্য সব কলায় চাঁদ।'],
    sledge: ['খাদানের শেষ দিন', 'পরের পাথরটি স্লেজে বাঁধা হয়ে গেছে, শাবলগুলি পাশে রাখা, আর কেউ সেটি নিতে আসেনি।'],
    pattern: ['ওস্তাদের দেয়াল', 'ছেনির আগে আসে রেখা। কর্মশালার একটি দেয়ালে কাজটি এখনও গেরিমাটিতে আঁকা, পাশে একটি শুরু করা পদ্ম আর একটি শেষ করা।'],
    inlay: ['পাথরের ফুল', 'সাদা মার্বেলে তারই সমতলে বসানো রঙিন পাথরের পাপড়ি আর পাতা, যেমন আগ্রার কারিগরেরা বসান। ঝুঁকে কাছ থেকে দেখুন।'],
    window: ['সাত মিটার চওড়া জানালা', 'উপরের প্রদক্ষিণে উঠুন আর চৈত্যগৃহের গোল জানালা দিয়ে তার খিলান-ছাদের পুরো দৈর্ঘ্য দেখুন।'],
    beam: ['তারা কক্ষে দুপুর', 'দিনে একবার সূর্য গম্বুজের চোখটি খুঁজে পায়, আর তার রশ্মি সূর্যদেবের উপর এসে থামে। সূর্যকে দুপুর পর্যন্ত টেনে আনুন আর তাকে আসতে দেখুন।'],
    film: ['পাহাড়ের ভিতর দিয়ে একটি ছবি', 'আরাম করে বসুন আর গিরিখাত থেকে জলপ্রপাত পর্যন্ত চলুন; লেখাগুলি পড়ে শোনানোও যায়। থামান, আগে-পিছে করুন, বা যেখানে পৌঁছেছেন সেখান থেকেই নেমে হাঁটুন।'],
    guide: ['কেউ ঘুরিয়ে দেখাক', 'গাইডের সঙ্গে আপনি ঘর থেকে ঘরে যান, কী দেখতে হবে তা বলা হয়, আর আপনার জন্য অপেক্ষাও করা হয়। থামান, কোনও বিরতি বাদ দিন, বা অন্যদিকে চলে যান আর ফিরিয়ে আনা হোক।'],
    aloft: ['উপরে উঠুন', 'মিনার বা জলের উপরে উঠুন, নিচে সেটিকে ঘুরিয়ে দেখুন, আর যেখানে দাঁড়িয়ে ছিলেন সেখানেই নেমে আসুন।'],
    body: ['ওজন আছে এমন এক জগৎ', 'দৌড়ান, লাফান, পাথরে চড়ুন, জলপ্রপাতের কিনারা থেকে ঝাঁপ দিন আর সাঁতরে উঠে আসুন। জল আপনার চারপাশে সরে যায়, আর পাথরে আপনার ভেজা পায়ের ছাপ থেকে যায়।'],
    headset: ['হেডসেট পরে হাঁটুন', 'যেখানে ব্রাউজার সুযোগ দেয়, পাহাড়টি তার আসল মাপে খোলে: হাঁটতে নির্দেশ করুন, কোনও কাজ সম্পর্কে পড়তে ট্রিগার টানুন। এটি এখনও কোনও আসল হেডসেটে পরখ করা হয়নি।'],
    piece: ['প্রতিটি কাজ আপনার হাতে', 'একটি ভাস্কর্য খুলুন, ঘোরান, এত কাছে আসুন যে ছেনির দাগ দেখা যায়, আর তার সম্পর্কে যা জানা আছে পড়ুন।'],
    new: ['বেদিতে {n}টি নতুন কাজ', 'সবচেয়ে নতুন স্ক্যানগুলি এসে গেছে: কুঠুরি, প্রাঙ্গণ, খাদান আর দালানগুলির জন্য, প্রতিটি নিজের স্থান, সময় ও কৃতজ্ঞতা সহ।'],
    closer: ['আরও কাছ থেকে', 'যে কোনও কাজের গা ষোলো গুণ পর্যন্ত কাছে আনুন, উঁচু-নিচু ফোটাতে একটি প্রদীপ সঙ্গে, আর যেখানে আসল মাপ জানা সেখানে সেন্টিমিটারের মাপকাঠি।'],
    making: ['কীভাবে হয় দেখুন', 'পাথর চেরা, খোদাই, জালি কাটা, কুঁদে গোল করা আর পাথর বসানো, ধাপে ধাপে, এমন এক চৌকিতে যার চারপাশে আপনি ঘুরতে পারেন।'],
    game: ['তারপর নিজে করুন', 'একটি পাথর খোদাই করুন, মার্বেলে ফুল সাজান, ভাঙা মূর্তি জোড়া দিন, বা খুঁজে বের করুন কোন কাজ কোথা থেকে এসেছে।'],
    trail: ['প্রাণীদের খুঁজুন', 'পরিবারের জন্য একটি খোঁজ: কাজগুলির মাঝে লুকোনো আটটি প্রাণী, প্রতিটির একটি সূত্র। সবগুলি খুঁজুন আর পাতাটি ছবি হিসেবে রেখে দিন।'],
    india: ['পাথর কোথা থেকে আসে', 'প্রাঙ্গণের দেয়ালে ভারতের একটি মানচিত্র উঁচু হয়ে আছে, আর যেসব জায়গার কারুকাজ এখানে আছে সেখানে একটি করে পেরেক বসানো।'],
    passport: ['পাথরে কাটা সিলমোহর', 'যা কিছু আপনি শেষ করেন তার একটি সিল আপনার পাসপোর্টে থেকে যায়। পাতাটি ছবি হিসেবে রাখুন।'],
    light: ['দিনের নিজের প্রহর', 'আপনার জানালার বাইরে যে আলো, পাহাড় সেই আলোতেই খোলে। সূর্যকে ধরে তার পথ বেয়ে টানুন আর চৈত্যগৃহে সন্ধ্যা নামতে দেখুন।'],
    rain: ['বৃষ্টি নামুক', 'যে কোনও সময় মেঘ ডাকুন। পাথর গাঢ় হয়ে চকচক করে, জলে বৃত্ত ছড়ায়, আর ছাদের নিচে পা দিলেই আবার শুকনো।'],
    weather: ['নিজের আবহাওয়া বেছে নিন', 'পরিষ্কার আকাশ, বৃষ্টি বা বর্ষার ঝড়বৃষ্টি, যে কোনও সময়। দমকা হাওয়া বৃষ্টিকে প্রাঙ্গণের উপর দিয়ে তাড়িয়ে নেয়, পাথরে জায়গায় জায়গায় জল জমে, আর বিদ্যুতের ঝলকে খাড়া পাহাড় আর প্রাঙ্গণ এক মুহূর্তের জন্য আলো হয়ে ওঠে।'],
    moonlight: ['মস্ত চাঁদের রাত', 'অন্ধকার নামলে পাহাড়ের উপরে থাকে মস্ত এক চাঁদ, তার আলোয় প্রাঙ্গণগুলি ভরে যায়। মাথার উপরে যেখানেই খোলা আকাশ, সেখানেই ঝিঁঝিঁ ডাকে।'],
    lamp: ['অন্ধকারে একটি প্রদীপ', 'রাতে প্রদীপ হাতে ঘরগুলি পেরিয়ে যান, আর খোদাইয়ের কাছে ধরুন, তার গভীরতা ফুটে উঠবে।'],
    views: ['দাঁড়িয়ে দেখার {n}টি দৃশ্য', 'ফোটো মোড আপনাকে সবচেয়ে ভালো আলোয় সবচেয়ে ভালো জায়গায় নিয়ে যায়, প্রাঙ্গণের বৃষ্টি থেকে বলয়-ঘেরা গম্বুজ পর্যন্ত, আর যাওয়ার সময় আপনার জায়গা ফিরিয়ে দেয়।'],
    photo: ['রেখে দেওয়ার মতো ছবি', 'স্থির থাকুন, আর ঠিক যেখানে দাঁড়িয়ে আছেন সেখান থেকে আলো আবার নতুন করে হিসেব করা হয়, প্রতিটি প্রতিফলন ধরে।'],
  },
  visit: {
    eyebrow: 'আসার আগে', title: 'নিজের মতো করে আসুন', best: 'ল্যাপটপ বা ডেস্কটপে, হেডফোন সহ সবচেয়ে ভালো। ছবি যন্ত্র অনুযায়ী মানিয়ে নেয়।', alt: 'প্রাঙ্গণে হাঁটা, কোণে ছোট নকশা',
    steps: [
      ['খুলুন', 'যে কোনও আধুনিক ব্রাউজারে চলে, ল্যাপটপ, ট্যাবলেট বা ফোনে। কিছু ইনস্টল করতে হয় না।'],
      ['দেখুন আর হাঁটুন', 'চারপাশে দেখতে টানুন, আর হাঁটতে মেঝেতে ক্লিক করুন। W A S D বা তির-চিহ্নের বোতামে হাঁটা, Shift-এ দৌড়, Space-এ লাফ। ফোনে বৃত্তটি দিয়ে হাঁটুন আর টেনে দেখুন।'],
      ['পথ খুঁজুন', 'কোণের নকশা গোটা পাহাড় দেখায়, বা শুধু আপনার চারপাশ। তাতে একটি ঘর বেছে নিন, আপনাকে সেখানে পৌঁছে দেওয়া হবে। M চাপলে সেটি লুকোয় বা দেখা দেয়, আর H সব নিয়ন্ত্রণ দেখায়।'],
      ['সময় নিয়ে আসুন', 'দশ মিনিট থাকুন বা গোটা সন্ধ্যা। আপনি যা শেষ করেছেন, আপনার পাসপোর্ট তা এই যন্ত্রেই মনে রাখে।'],
    ],
  },
  access: { eyebrow: 'সুগম্যতা ও ভাষা', title: 'সবার জন্য খোলা', body: 'জাদুঘরের লেবেল, লেখা আর প্রতিটি নিয়ন্ত্রণের ভাষা যে কোনও সময় বদলানো যায়, প্রবেশের পর্দা থেকে বা উপরের পট্টি থেকে।', alt: 'হিন্দিতে জাদুঘর, একটি কাজ খোলা', list: ['গোটা জাদুঘর একটি পাতা হিসেবে, পড়া, খোঁজা ও ছাপার জন্য', 'কিবোর্ড থেকে প্রতিটি ঘর ও কাজে পৌঁছনো যায়', 'লেখা, তা পড়ার একটি কণ্ঠ, আর ঘরগুলির শব্দ কথায়', 'যাঁদের চলন্ত ছবিতে অসুবিধা হয় তাঁদের জন্য একটি স্থির রূপ'], read: 'জাদুঘরটি পাতা হিসেবে পড়ুন', draft: 'এই বাংলা লেখাটি একটি খসড়া, কোনও বাংলাভাষী এখনও এটি যাচাই করেননি।' },
  close: { partners: 'উপস্থাপনায়', kicker: 'পাহাড় খোলা', title: 'ভিতরে আসুন', shop: 'বাজারে যান' },
  foot: { line: 'পাথরের এক ভার্চুয়াল জাদুঘর, DC Handicrafts ও IIT Kharagpur-এর উপস্থাপনা।', visit: 'আসুন', museum: 'জাদুঘর', film: 'ছবি', about: 'পরিচয়', credits: 'কৃতজ্ঞতা ও লাইসেন্স', privacy: 'আমরা কী রাখি', curators: 'সংগ্রহশালার কর্মী' },
}
/** The three that were here first. The others, and whatever is newer for these, lie in home/<language>.json as scripts/words/take-in.mjs writes it. */
export const WORDS = { en, hi, bn }
/** Every English text by its path, such as `about.title` or `rooms.court`. */
const flat = (o: object, at = ''): [string, string][] => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [[at + k, v] as [string, string]] : flat(v as object, `${at}${k}.`)))
export const SAID: readonly (readonly [string, string])[] = flat(en)
/** The words with those of the curators laid over them, by the same paths; the very same when there are none. */
export function relaid(w: PageWords, own: Readonly<Record<string, string>>): PageWords {
  if (!Object.keys(own).length) return w
  const out = structuredClone(w) as unknown as Record<string, unknown>
  for (const [k] of SAID) {
    if (!own[k]) continue
    const way = k.split('.'), last = way.pop()!, at = way.reduce<Record<string, unknown> | undefined>((o, s) => o?.[s] as Record<string, unknown> | undefined, out)
    if (at) at[last] = own[k]
  }
  return out as unknown as PageWords
}
export async function pageWords(lang: Lang): Promise<PageWords> {
  if (lang === 'en') return en
  const file = ((await import(`./home/${lang}.json`)) as { default: Partial<PageWords> }).default
  return over<PageWords>(lang === 'hi' ? hi : lang === 'bn' ? bn : en, file)
}
