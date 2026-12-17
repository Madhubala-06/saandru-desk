// Strings for the public landing page (app/welcome), in the same shape as the app dictionary in
// i18n.ts. Kept in their own file because the landing page renders them on the server only: the
// app dictionary also ships to the browser (LangProvider), and these would only make it larger.
// tests/i18n.test.ts checks both languages have the same keys and placeholders.

import type { Lang } from './i18n'

const ta = {
  skip: 'முதன்மை உள்ளடக்கத்திற்குச் செல்லவும்',
  'nav.label': 'பக்கப் பகுதிகள்',
  'nav.how': 'செயல்முறை',
  'nav.ai': 'AI',
  'nav.impact': 'தாக்கம்',
  'nav.github': 'GitHub',
  'nav.signIn': 'உள்நுழைக',

  'hero.eyebrow': 'வருமானச் சான்றிதழ் · REV-103 · தமிழ்நாடு',
  'hero.title1': 'வருமானச் சான்றிதழ்கள் 15\u00a0நாளுக்குள் முடிவு.',
  'hero.title2': 'AI உதவுகிறது; இறுதி முடிவு அலுவலருடையது.',
  'hero.sub':
    'வட்டாட்சியர் அலுவலகத்தில் ஒவ்வொரு விண்ணப்பத்தையும் கையாளும் நால்வருக்கான பணிமேசை: இளநிலை உதவியாளர், கிராம நிர்வாக அலுவலர், வருவாய் ஆய்வாளர், வட்டாட்சியர். மாதிரி: பாளையங்கோட்டை வட்டம்.',
  'hero.try': 'மாதிரியை முயற்சிக்கவும்',
  'hero.how': 'எப்படி வேலை செய்கிறது',
  'hero.note': 'பதிவு தேவையில்லை. ஒரு பணிநிலையைத் தேர்ந்தெடுத்தால் போதும்.',
  'hero.caption': 'மாதிரியில் இளநிலை உதவியாளரின் பணிப்பட்டியல்: காலக்கெடு நெருங்கியவை முதலில்.',

  'problem.label': 'சிக்கல்',
  'problem.title': 'கோப்புகள் ஏன் 15\u00a0நாளைத் தாண்டுகின்றன',
  'problem.intro':
    'குடிமக்கள் இ‑சேவையில் விண்ணப்பிக்கிறார்கள். அதன் பிறகு வேலை வட்டாட்சியர் அலுவலகத்திற்குள் நடக்கிறது, பெரும்பாலும் காகிதத்தில்.',
  'problem.1.key': '15 நாள்',
  'problem.1.title': 'அதிகாரப்பூர்வ காலக்கெடு',
  'problem.1.text':
    'REV-103 விண்ணப்பத்திற்கு 15 நாளுக்குள் முடிவு வேண்டும். ஒரு மேசையில் தேங்கும் கோப்பு யாருக்கும் தெரியாமல் காலக்கெடுவைத் தாண்டுகிறது.',
  'problem.2.key': '4 மேசைகள்',
  'problem.2.title': 'ஒரு கோப்பு, நான்கு அலுவலர்கள்',
  'problem.2.text':
    'இளநிலை உதவியாளர் → கிராம நிர்வாக அலுவலர் → வருவாய் ஆய்வாளர் → வட்டாட்சியர். கோப்பு காகிதத்தில் நகர்வதால், அது இப்போது எங்கே, ஏன் தாமதம் என்று எளிதில் தெரிவதில்லை.',
  'problem.3.key': 'பெயர்',
  'problem.3.title': 'தாமதத்திற்கு முதன்மைக் காரணம்',
  'problem.3.text':
    'விண்ணப்பம், ஆதார், குடும்ப அட்டை ஆகியவற்றில் பெயர் ஒன்றாக இல்லாதது. கோப்பு திருப்பி அனுப்பப்பட்டால் குடிமகன் மீண்டும் வர வேண்டும்.',
  'problem.4.key': 'வருமானம்',
  'problem.4.title': 'குறைத்துக் காட்டப்படும் வருமானம்',
  'problem.4.text':
    'கிராம நிர்வாக அலுவலரின் கள ஆய்வில் மட்டுமே இது தெரியவருகிறது. அந்தக் குறிப்புகள் காகிதத்திலோ WhatsApp-இலோ இருக்கின்றன.',

  'how.label': 'செயல்முறை',
  'how.title': 'நான்கு படிகள், ஒவ்வொன்றும் ஒரு அலுவலருக்கு',
  'how.intro':
    'ஒவ்வொரு அலுவலரும் தன் பணிப்பட்டியலை மட்டும் பார்க்கிறார், மீதமுள்ள நாட்களின்படி வரிசையாக. ஒவ்வொரு நகர்வும் சர்வரில் சரிபார்க்கப்படுகிறது.',
  'how.list': 'பணிப்படிகள்',
  'how.step': 'படி {n} / 4',
  'how.does': 'செய்வது',
  'how.ai': 'AI உதவுவது',
  'how.rules': 'AI இல்லை, விதிகள் மட்டும்',
  'how.return': 'திருப்பி அனுப்பப்பட்ட கோப்பு, ஆவணங்கள் வந்ததும் படி 1-இலிருந்து புதிய 15 நாள் காலக்கெடுவுடன் மீண்டும் தொடங்குகிறது.',
  'how.1.name': 'ஆவண சரிபார்ப்பு',
  'how.1.does':
    'இ‑சேவையில் பதிவேற்றிய ஆவணங்களைச் சரிபார்க்கிறார். கள ஆய்வுக்கு அனுப்புகிறார், அல்லது என்ன தேவை என்ற செய்தியுடன் திருப்பி அனுப்புகிறார்.',
  'how.1.ai': 'எது இல்லை, எங்கே சமர்ப்பிக்க வேண்டும் என்று குடிமகனுக்கு ஒரு சிறிய, மரியாதையான தமிழ்ச் செய்தியை வரைகிறது.',
  'how.1.rules': 'வருமான வகைக்கேற்ற ஆவணப் பட்டியல்; விண்ணப்பம், ஆதார், குடும்ப அட்டை இடையே பெயர் ஒப்பீடு.',
  'how.2.name': 'கள ஆய்வு',
  'how.2.does':
    'குடும்பத்தை நேரில் சந்தித்து, தமிழில் கள ஆய்வுக் குறிப்பு எழுதுகிறார் (கைபேசியில் குரல் தட்டச்சும் உண்டு). கண்ட ஆண்டு வருமானத்தைப் பதிவு செய்கிறார்.',
  'how.2.ai': 'குறிப்புகளை மூன்று வரிச் சுருக்கமாக்குகிறது: குடும்ப உறுப்பினர்கள், வருமான ஆதாரங்கள், கண்ட வருமானம்.',
  'how.2.rules': 'கண்ட வருமானம் அறிவித்த வருமானத்திலிருந்து 20%-க்கு மேல் வேறுபட்டால் எச்சரிக்கை.',
  'how.3.name': 'பரிசீலனை',
  'how.3.does':
    'முழுக் கோப்பையும் ஒரே இடத்தில் பார்த்து, பரிந்துரை (ஒப்புதல், திருப்புதல் அல்லது நிராகரிப்பு), சான்றளிக்க வேண்டிய வருமானம், குறிப்புகளைப் பதிவு செய்கிறார்.',
  'how.3.ai': 'கோப்பைச் சுருக்கி, காரணங்களுடன் ஒரு பரிந்துரையை முன்வைக்கிறது. தேர்வு வருவாய் ஆய்வாளருடையது.',
  'how.3.rules': 'யார், எந்த நிலையிலிருந்து கோப்பை நகர்த்தலாம் என்பது சர்வரில் சரிபார்க்கப்படும் ஒரே அட்டவணை.',
  'how.4.name': 'முடிவு',
  'how.4.does': 'ஒப்புதல், நிராகரிப்பு அல்லது திருப்புதல். கோப்பை மூடக்கூடியவர் வட்டாட்சியர் மட்டுமே.',
  'how.4.ai': 'விண்ணப்பதாரருக்கான சிறிய தமிழ்க் கடிதத்தை வரைகிறது. அலுவலர் அதைத் திருத்திய பிறகே அனுப்பப்படுகிறது.',
  'how.4.rules':
    'இறுதி முடிவுக்கு ஒரு வினாடி அழுத்திப் பிடிக்க வேண்டும். வருவாய் ஆய்வாளரின் பரிந்துரையிலிருந்து மாறினால் எச்சரிக்கை.',

  'ai.label': 'AI',
  'ai.title': 'AI பரிந்துரைக்கிறது, அலுவலர் முடிவு செய்கிறார்',
  'ai.intro':
    'ஒவ்வொரு பரிந்துரையும் "AI பரிந்துரை" எனக் குறிக்கப்பட்டு, திருத்தக்கூடிய பெட்டிக்கு அருகில் இருக்கிறது. அலுவலர் தானே பொத்தானை அழுத்தும் வரை எதுவும் நடக்காது.',
  'ai.example': 'மாதிரித் தரவிலிருந்து: பாத்திமா பீ., படி 4 கடிதம்',
  'ai.context':
    'விண்ணப்பத்தில் ஆண்டு வருமானம் ரூ.42,000. கள ஆய்வில் ரூ.72,000 எனக் கண்டறியப்பட்டது (20% விதி எச்சரித்தது). வட்டாட்சியர் கள ஆய்வைக் குறிப்பிட்டு, நோக்கத்தைச் சேர்த்தார்.',
  'ai.source': 'விதி அடிப்படை',
  'ai.sourceNote':
    'மாதிரித் தரவில் உள்ள வரைவுகள் விதி அடிப்படையிலானவை. Gemini இயக்கத்தில் இருந்தால் இதே பெட்டியில் Gemini வரைவு வரும்.',
  'ai.suggestion': 'AI பரிந்துரை',
  'ai.final': 'அலுவலர் அனுப்பியது',
  'ai.diffNote': 'அலுவலரின் மாற்றங்கள்',
  'ai.removed': 'நீக்கப்பட்டது',
  'ai.added': 'சேர்க்கப்பட்டது',
  'ai.saved': 'இரண்டும் வரலாற்றில் சேமிக்கப்படுகின்றன · திருத்தப்பட்டது: ஆம்',
  'ai.inTamil': 'தமிழில்',
  'ai.safeguards': 'பாதுகாப்புகள்',
  'ai.s1.title': 'முதலில் விதிகள்',
  'ai.s1.text': 'ஆவணப் பட்டியல், பெயர் ஒப்பீடு, 20% வருமான வேறுபாடு ஆகியவை சோதிக்கப்பட்ட சாதாரண நிரல். AI அல்ல.',
  'ai.s2.title': 'தனிப்பட்ட தகவல் நீக்கம்',
  'ai.s2.text': 'ஆதார், கைபேசி எண் போலத் தோன்றுவது AI-க்கு அனுப்பும் முன் நீக்கப்படுகிறது. பெயர்கள் அனுப்பப்படுவதில்லை.',
  'ai.s3.title': 'AI இல்லாவிட்டாலும் இயங்கும்',
  'ai.s3.text': 'Gemini சர்வரிலிருந்து மட்டுமே அழைக்கப்படுகிறது. அது தோல்வியுற்றால் அதே இடத்தில் "விதி அடிப்படை" பரிந்துரை வரும்.',
  'ai.s4.title': 'அனைத்தும் வரலாற்றில்',
  'ai.s4.text': 'ஒவ்வொரு AI பரிந்துரையும், அலுவலரின் இறுதி உரையும், அது மாற்றப்பட்டதா என்பதும் சேமிக்கப்படுகின்றன.',
  'ai.s5.title': 'அழுத்திப் பிடித்து உறுதி',
  'ai.s5.text':
    'இறுதி ஒப்புதல் அல்லது நிராகரிப்புக்கு ஒரு வினாடி அழுத்திப் பிடிக்க வேண்டும். பிடிக்க முடியாதவர்களுக்கு ஒரே அழுத்தத்தில் உறுதி செய்யும் வழியும் உண்டு.',

  'impact.label': 'தாக்கம்',
  'impact.title': 'தாக்கத்தை எப்படி அளப்போம்',
  'impact.note': 'இன்னும் முன்னோட்டம் நடக்கவில்லை. கீழே இருப்பது அளவீட்டுத் திட்டம், முடிவுகள் அல்ல.',
  'impact.colMeasure': 'அளவீடு',
  'impact.colSource': 'எங்கிருந்து',
  'impact.colGood': 'நல்ல மாற்றம்',
  'impact.1.measure': 'விண்ணப்பம் முதல் முடிவு வரை நாட்கள், 15 நாள் வரம்புடன் ஒப்பிட்டு',
  'impact.1.source': 'வரலாற்றுப் பதிவு: விண்ணப்பித்த நேரம் → முடிவு நேரம்',
  'impact.1.good': 'இடைநிலை மதிப்பு குறைகிறது',
  'impact.2.measure': '15 நாளுக்குள் முடிவான விண்ணப்பங்கள் (%)',
  'impact.2.source': 'காலக்கெடுவுக்கு முன் அல்லது அன்று முடிவு',
  'impact.2.good': '100%-ஐ நோக்கி உயர்கிறது',
  'impact.3.measure': 'ஆவணக் குறைவால் திருப்புதல்கள்',
  'impact.3.source': 'திருப்புதல் நிகழ்வுகளும் அவற்றின் காரணமும்',
  'impact.3.good': 'படி 4-இல் குறைவு, படி 1-இலேயே கண்டுபிடிப்பு',
  'impact.4.measure': 'ஒரு கோப்புக்கு இளநிலை உதவியாளரின் நேரம்',
  'impact.4.source': 'கோப்பைத் திறந்தது முதல் செயல் வரை, சிறிய நேர ஆய்வுடன்',
  'impact.4.good': 'குறைகிறது',
  'impact.5.measure': 'AI உரை அப்படியே பயன்பட்டதா, திருத்தப்பட்டதா',
  'impact.5.source': 'ஒவ்வொரு நிகழ்விலும் AI பரிந்துரையும் இறுதி உரையும்',
  'impact.5.good': 'அதிகப் பயன்பாடு, தேவையான திருத்தங்களுடன்',
  'impact.live': 'இவற்றில் சில, வட்டாட்சியரின் அலுவலகப் பார்வையில் வரலாற்றுப் பதிவிலிருந்து இப்போதே கணக்கிடப்படுகின்றன.',
  'pilot.title': 'முன்னோட்டத் திட்டம்',
  'pilot.text':
    'ஒரு வட்டம் 4 வாரங்களுக்கு சான்று மேசையைப் பயன்படுத்தும். அருகிலுள்ள, ஒத்த ஒரு வட்டம் இப்போதுள்ளபடியே தொடர்ந்து ஒப்பீடாக இருக்கும். இரண்டிலும் அதே எண்கள், முன்னோட்டத்திற்கு முந்தைய 4 வாரங்களும் முன்னோட்டத்தின் 4 வாரங்களும் சேகரிக்கப்படும்.',
  'pilot.pilot': 'முன்னோட்ட வட்டம்',
  'pilot.compare': 'ஒப்பீட்டு வட்டம்',
  'pilot.before': 'முந்தைய 4 வாரம் · இப்போதுள்ளபடி',
  'pilot.during': '4 வாரம் · சான்று மேசை',
  'pilot.same': '4 வாரம் · இப்போதுள்ளபடி',

  'try.label': 'முயற்சிக்கவும்',
  'try.title': 'எந்தப் பணிநிலையாகவும் முயற்சிக்கவும்',
  'try.path':
    'பரிந்துரைக்கும் வழி: இளநிலை உதவியாளராகத் தொடங்கி முத்துலட்சுமியின் கோப்பை அனுப்புங்கள். பிறகு அதே கோப்பில் கிராம நிர்வாக அலுவலர், வருவாய் ஆய்வாளர், வட்டாட்சியர் என உள்நுழையுங்கள்.',
  'try.button': 'உள்நுழைக',
  'try.buttonFor': '{role}: உள்நுழைக',
  'try.pending': 'உள்நுழைகிறது…',
  'try.CLERK': 'ஆவணங்களைச் சரிபார்த்து, கள ஆய்வுக்கு அனுப்புங்கள் அல்லது குடிமகனுக்குச் செய்தியுடன் திருப்புங்கள்.',
  'try.VAO': 'கள ஆய்வுக் குறிப்பை எழுதி (குரல் தட்டச்சும் உண்டு), கண்ட வருமானத்தைப் பதிவு செய்யுங்கள்.',
  'try.RI': 'AI சுருக்கத்தைப் படித்து, பரிந்துரையையும் சான்றளிக்கும் வருமானத்தையும் பதிவு செய்யுங்கள்.',
  'try.TAHSILDAR': 'கடிதத்தைத் திருத்தி, அழுத்திப் பிடித்து ஒப்புதல் அளியுங்கள். அனைத்து விண்ணப்பங்களையும் அலுவலக எண்களையும் பார்க்கலாம்.',
  'try.password': 'கையால் உள்நுழைய கடவுச்சொல்:',
  'try.switch': 'பணிநிலையை மாற்ற வெளியேறுங்கள்; உள்நுழைவுப் பக்கத்தில் அனைத்து மாதிரிக் கணக்குகளும் உள்ளன.',

  'built.label': 'உருவாக்கம்',
  'built.title': 'எதைக் கொண்டு உருவாக்கப்பட்டது',
  'built.next': 'App Router, சர்வரில் வரையப்படும் பக்கங்கள்',
  'built.db': 'பணிநிலையும் முழு வரலாறும்',
  'built.gemini': 'சர்வரிலிருந்து மட்டும், விதி அடிப்படை மாற்றுடன்',
  'built.shadcn': 'அணுகக்கூடிய உரையாடல், பட்டியல், தாவல்கள்',
  'built.bits': 'இலவசக் கூறுகள், இந்தப் பாணிக்கு ஏற்ப மாற்றப்பட்டவை',
  'built.note':
    'AI coding agents-ஐ என் வழிகாட்டுதலில் பயன்படுத்தி உருவாக்கப்பட்டது. பணிப்பாய்வை நான் வடிவமைத்தேன்; அனைத்து நிரலையும் மதிப்பாய்வு செய்து சோதித்தேன்.',

  'footer.demo': 'மாதிரித் தரவு: இதில் உள்ள அனைத்து நபர்களும் பதிவுகளும் கற்பனையானவை.',
  'footer.by': 'உருவாக்கியவர்',
  'footer.source': 'மூல நிரல்',
  'hero.for': 'ஒரே பணிமேசை:',
  'hero.lead':
    'ஒவ்வொரு REV-103 கோப்பும் நான்கு மேசைகளைக் கடக்கிறது. கோப்பு யாரிடம் உள்ளது, எத்தனை நாள் மீதம் என்பதைக் காட்டி, எழுத்து வேலையை AI வரைகிறது. முடிவு அலுவலருடையதே.',
  'problem.statement':
    'ஒரு மேசையில் அமைதியாகக் காத்திருக்கும் கோப்பு 15 நாள் காலக்கெடுவைத் தாண்டுகிறது. குடிமகன் மீண்டும் வரும் வரை யாருக்கும் தெரிவதில்லை.',
  'stat.limit': 'நாள்: REV-103 அதிகாரப்பூர்வ காலக்கெடு',
  'stat.steps': 'பணிப்படிகள், ஒவ்வொன்றும் சர்வரில் சரிபார்ப்பு',
  'stat.roles': 'அலுவலர் பணிநிலைகள், படிக்கு ஒருவர்',
  'stat.files': 'மாதிரிக் கோப்புகள், நீங்களே முயற்சிக்க',
  'snip.docs': 'ஆவணச் சரிபார்ப்பு · சுயதொழில்',
  'snip.names': 'பெயர் ஒப்பீடு',
  'snip.notes': 'கள ஆய்வுக் குறிப்பு',
  'snip.notesText': 'கணவர், இரண்டு மகள்கள். கணவர் கட்டட வேலை கூலி, நாள் ஒன்றுக்கு ரூ.500…',
  'snip.declared': 'அறிவித்தது',
  'snip.observed': 'கண்டது',
  'snip.flag': '20%-க்கு மேல் வேறுபாடு',
  'snip.summary': 'AI சுருக்கம்',
  'snip.summaryText': 'குடும்ப உறுப்பினர்கள்: கணவர், மகள்\nவருமான ஆதாரங்கள்: கூலி வேலை\nகண்டறிந்த ஆண்டு வருமானம்: ரூ.72,000',
  'snip.recommend': 'பரிந்துரை',
  'snip.hold': 'அழுத்திப் பிடித்து ஒப்புதல்',
  'snip.letter': 'கடிதம் தயார் · அலுவலர் திருத்தினார்',
  'ai.s6.title': 'திருத்தங்கள் தெரியும்',
  'ai.s6.text': 'AI உரைக்கும் அலுவலர் அனுப்பியதற்கும் இடையிலான வேறுபாடு சொல் அளவில் வரலாற்றில் தெரிகிறது.',
  'impact.stat.taluk': 'முன்னோட்ட வட்டம், ஒரு ஒப்பீட்டு வட்டத்துடன்',
  'impact.stat.weeks': 'வாரங்கள் முன்னோட்டம், 4 வாரத் தொடக்க அளவுடன்',
  'impact.stat.measures': 'அளவீடுகள், அனைத்தும் வரலாற்றுப் பதிவிலிருந்து',
  'try.start': 'இங்கே தொடங்குங்கள்',
  'built.loop': 'பயன்படுத்திய தொழில்நுட்பங்கள்',
}

export type LandingKey = keyof typeof ta

const en: Record<LandingKey, string> = {
  skip: 'Skip to main content',
  'nav.label': 'Page sections',
  'nav.how': 'How it works',
  'nav.ai': 'AI',
  'nav.impact': 'Impact',
  'nav.github': 'GitHub',
  'nav.signIn': 'Sign in',

  'hero.eyebrow': 'Income certificate · REV-103 · Tamil Nadu',
  'hero.title1': 'Income certificates decided within 15\u00a0days,',
  'hero.title2': 'with AI help and the officer’s final say.',
  'hero.sub':
    'A shared desk for the four people who handle every application in a taluk office: Clerk, VAO, Revenue Inspector and Tahsildar. Demo data from Palayamkottai taluk.',
  'hero.try': 'Try the demo',
  'hero.how': 'How it works',
  'hero.note': 'No sign-up. Pick a role and you are in.',
  'hero.caption': 'The clerk’s queue in the demo, closest to the deadline first.',

  'problem.label': 'The problem',
  'problem.title': 'Why files miss the 15‑day limit',
  'problem.intro':
    'Citizens apply on TN e‑Sevai. After that, the work happens inside the taluk office, and much of it on paper.',
  'problem.1.key': '15 days',
  'problem.1.title': 'The official time limit',
  'problem.1.text':
    'A REV-103 application must be decided within 15 days. A file that waits at one desk passes the limit without anyone noticing.',
  'problem.2.key': '4 desks',
  'problem.2.title': 'One file, four officers',
  'problem.2.text':
    'Clerk → VAO → Revenue Inspector → Tahsildar. Files move on paper, so nobody can easily see where a file is or why it is held up.',
  'problem.3.key': 'Names',
  'problem.3.title': 'The most common delay',
  'problem.3.text':
    'The name differs between the application, Aadhaar and the ration card. A returned file means another trip for the citizen.',
  'problem.4.key': 'Income',
  'problem.4.title': 'Under-declared income',
  'problem.4.text': 'It is caught only at the VAO’s field visit, and those notes live on paper or WhatsApp.',

  'how.label': 'How it works',
  'how.title': 'Four steps, one officer each',
  'how.intro': 'Each officer sees only their own queue, sorted by days left. Every move is checked on the server.',
  'how.list': 'Workflow steps',
  'how.step': 'Step {n} of 4',
  'how.does': 'What they do',
  'how.ai': 'Where AI helps',
  'how.rules': 'Plain rules, no AI',
  'how.return': 'A returned file restarts at step 1 with a fresh 15-day clock once the documents arrive.',
  'how.1.name': 'Document check',
  'how.1.does':
    'Checks the documents uploaded on e‑Sevai. Forwards the file for field verification, or returns it with a message for the citizen.',
  'how.1.ai':
    'Drafts a short, polite Tamil message telling the citizen exactly what is missing and where to submit it.',
  'how.1.rules': 'Document checklist for the income type; name match across the application, Aadhaar and ration card.',
  'how.2.name': 'Field verification',
  'how.2.does':
    'Visits the family and writes field notes in Tamil (voice typing works on the phone). Enters the yearly income observed.',
  'how.2.ai': 'Turns the notes into a three-line summary: family members, income sources, observed income.',
  'how.2.rules': 'Flags an observed income more than 20% away from the declared income.',
  'how.3.name': 'Review',
  'how.3.does':
    'Sees the whole file in one place and records a recommendation (approve, return or reject), the income to certify and remarks.',
  'how.3.ai': 'Summarises the file and suggests a recommendation with reasons. The RI still chooses.',
  'how.3.rules': 'Who can move a file, and from which status, is one table checked on the server.',
  'how.4.name': 'Decision',
  'how.4.does': 'Approves, rejects or returns. Only the Tahsildar can close a file.',
  'how.4.ai': 'Drafts the short Tamil letter to the applicant. It goes out only after the officer has edited it.',
  'how.4.rules': 'A final decision needs a one-second press and hold, with a warning when it differs from the RI.',

  'ai.label': 'AI',
  'ai.title': 'AI suggests, the officer decides',
  'ai.intro':
    'Every suggestion is labelled, sits next to an editable field and does nothing until the officer presses the button themselves.',
  'ai.example': 'From the demo data: Fathima B, the step 4 letter',
  'ai.context':
    'Declared yearly income Rs 42,000; the VAO found Rs 72,000 (the 20% rule flagged it). The Tahsildar mentioned the field verification and added the purpose.',
  'ai.source': 'Rule-based',
  'ai.sourceNote':
    'Drafts in the seeded demo data are rule-based. With Gemini switched on, the same box holds Gemini’s draft.',
  'ai.suggestion': 'AI suggestion',
  'ai.final': 'What the officer sent',
  'ai.diffNote': 'The officer’s edits',
  'ai.removed': 'removed',
  'ai.added': 'added',
  'ai.saved': 'Both are saved in the history · Edited: yes',
  'ai.inTamil': 'In Tamil',
  'ai.safeguards': 'Safeguards',
  'ai.s1.title': 'Rules first',
  'ai.s1.text': 'The document checklist, the name match and the 20% income flag are plain, unit-tested code, not AI.',
  'ai.s2.title': 'Personal data removed',
  'ai.s2.text':
    'Anything that looks like an Aadhaar or phone number is removed before text goes to the AI. Names are not sent.',
  'ai.s3.title': 'Works when AI is down',
  'ai.s3.text':
    'Gemini is called from the server only. If it fails, the same box shows a suggestion labelled "Rule-based".',
  'ai.s4.title': 'Everything in the history',
  'ai.s4.text': 'Every AI suggestion and the officer’s final text are saved, with whether it was changed.',
  'ai.s5.title': 'Hold to confirm',
  'ai.s5.text':
    'A final approve or reject needs a one-second press and hold. People who cannot hold can confirm with a single press.',

  'impact.label': 'Impact',
  'impact.title': 'How impact would be measured',
  'impact.note': 'No pilot has run yet. This is the measurement plan, not results.',
  'impact.colMeasure': 'Measure',
  'impact.colSource': 'Where it comes from',
  'impact.colGood': 'Good looks like',
  'impact.1.measure': 'Days from application to decision, against the 15-day limit',
  'impact.1.source': 'History log: applied → decided',
  'impact.1.good': 'The median goes down',
  'impact.2.measure': 'Applications decided within 15 days (%)',
  'impact.2.source': 'Decided on or before the due date',
  'impact.2.good': 'Rises towards 100%',
  'impact.3.measure': 'Returns for missing documents',
  'impact.3.source': 'Return events and their reason',
  'impact.3.good': 'Fewer at step 4, caught at step 1',
  'impact.4.measure': 'Clerk time per file',
  'impact.4.source': 'Opening the file to acting on it, plus a short time study',
  'impact.4.good': 'Goes down',
  'impact.5.measure': 'AI text used as is, or edited',
  'impact.5.source': 'AI suggestion and final text in each event',
  'impact.5.good': 'High use, with edits where needed',
  'impact.live': 'Several of these already show on the Tahsildar’s office view, computed from the history log.',
  'pilot.title': 'Pilot plan',
  'pilot.text':
    'One taluk uses Saandru Desk for 4 weeks. A similar nearby taluk carries on as today and is the comparison. The same numbers are collected in both, for the 4 weeks before and the 4 weeks of the pilot.',
  'pilot.pilot': 'Pilot taluk',
  'pilot.compare': 'Comparison taluk',
  'pilot.before': '4 weeks before · as today',
  'pilot.during': '4 weeks · Saandru Desk',
  'pilot.same': '4 weeks · as today',

  'try.label': 'Try it',
  'try.title': 'Try it as any role',
  'try.path':
    'Suggested path: start as Clerk and forward Muthulakshmi’s file, then sign in as VAO, RI and Tahsildar on the same file.',
  'try.button': 'Sign in',
  'try.buttonFor': 'Sign in as {role}',
  'try.pending': 'Signing in…',
  'try.CLERK': 'Check the documents, then forward to the VAO or return with a message to the citizen.',
  'try.VAO': 'Write field notes (voice typing works) and enter the income you observed.',
  'try.RI': 'Read the AI summary, then record a recommendation and the income to certify.',
  'try.TAHSILDAR': 'Edit the letter, then press and hold to approve. You also see every file and the office numbers.',
  'try.password': 'To sign in by hand, the password is',
  'try.switch': 'To switch roles, sign out. The login page lists every demo account.',

  'built.label': 'Built with',
  'built.title': 'Built with',
  'built.next': 'App Router, pages rendered on the server',
  'built.db': 'Workflow state and the full history',
  'built.gemini': 'Server-side only, with a rule-based fallback',
  'built.shadcn': 'Accessible dialogs, menus and tabs',
  'built.bits': 'Free components, adapted to this style',
  'built.note':
    'Built with AI coding agents under my direction; I designed the workflow and reviewed and tested all code.',

  'footer.demo': 'Demo data: all people and records here are fictional.',
  'footer.by': 'Made by',
  'footer.source': 'Source code',
  'hero.for': 'One shared desk for the',
  'hero.lead':
    'Every REV-103 file crosses four desks. Saandru Desk shows who has it and how many days are left, and AI drafts the paperwork. The officer still decides.',
  'problem.statement':
    'A file that waits quietly at one desk passes the 15-day limit, and nobody notices until the citizen comes back.',
  'stat.limit': 'day official limit for REV-103',
  'stat.steps': 'workflow steps, each checked on the server',
  'stat.roles': 'officer roles, one per step',
  'stat.files': 'demo files you can work on',
  'snip.docs': 'Document check · Self-employed',
  'snip.names': 'Name match',
  'snip.notes': 'Field notes',
  'snip.notesText': 'Husband, two daughters. Husband is a construction labourer, Rs 500 a day…',
  'snip.declared': 'Declared',
  'snip.observed': 'Observed',
  'snip.flag': 'More than 20% apart',
  'snip.summary': 'AI summary',
  'snip.summaryText': 'Family: husband, daughters\nIncome sources: daily wage work\nObserved yearly income: Rs 72,000',
  'snip.recommend': 'Recommendation',
  'snip.hold': 'Hold to approve',
  'snip.letter': 'Letter ready · edited by the officer',
  'ai.s6.title': 'Edits are visible',
  'ai.s6.text': 'History shows a word-level diff between the AI text and what the officer sent.',
  'impact.stat.taluk': 'pilot taluk, with one comparison taluk',
  'impact.stat.weeks': 'weeks of pilot, after a 4-week baseline',
  'impact.stat.measures': 'measures, all read from the history log',
  'try.start': 'Start here',
  'built.loop': 'Technology used',
}

export const LANDING_MESSAGES: Record<Lang, Record<LandingKey, string>> = { ta, en }

export function landingT(lang: Lang) {
  const m = LANDING_MESSAGES[lang]
  return (key: LandingKey, vars?: Record<string, string | number>) =>
    vars ? m[key].replace(/\{(\w+)\}/g, (s, k: string) => (k in vars ? String(vars[k]) : s)) : m[key]
}
