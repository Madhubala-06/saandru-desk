// Demo data: Palayamkottai taluk, Tirunelveli district. All people are fictional.
// Dates are relative to "now" so overdue / due-soon items stay realistic whenever you seed.
import { PrismaClient, type IncomeType, type Status } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { PURPOSE_EN } from '../src/lib/data-en'

const prisma = new PrismaClient()
const DAY = 24 * 60 * 60 * 1000
const now = Date.now()
const daysAgo = (d: number, hour = 11) => {
  const t = new Date(now - d * DAY)
  t.setUTCHours(hour - 5, 30, 0, 0) // hour in IST
  return t
}

// English spelling of each parent / spouse name, as it would appear on Aadhaar.
const PARENT_EN: Record<string, string> = {
  சுப்பையா: 'Subbaiah',
  பெருமாள்: 'Perumal',
  கந்தசாமி: 'Kandasamy',
  மாடசாமி: 'Madasamy',
  கண்ணன்: 'Kannan',
  ராமசாமி: 'Ramasamy',
  அய்யாக்கண்ணு: 'Ayyakannu',
  வேலுச்சாமி: 'Veluchamy',
  'சேக் முகமது': 'Sheikh Mohammed',
  மாரியப்பன்: 'Mariappan',
  கருப்பசாமி: 'Karuppasamy',
  ராஜேந்திரன்: 'Rajendran',
  பெரியசாமி: 'Periyasamy',
  தங்கவேலு: 'Thangavelu',
  'பீர் முகமது': 'Peer Mohammed',
}

const BASE_DOCS = ['PHOTO', 'AADHAAR', 'ADDRESS_PROOF', 'RATION_CARD', 'SELF_DECLARATION']

type EventSeed = {
  by: 'CITIZEN' | 'CLERK' | 'VAO' | 'RI' | 'TAHSILDAR'
  action: string
  from?: Status
  to?: Status
  day: number
  hour?: number
  note?: string
  aiSuggestion?: string
  aiSource?: string
  finalText?: string
}

type AppSeed = {
  nameTa: string
  name: string
  aadhaarName?: string
  rationName?: string
  parent: string
  villageTa: string
  villageEn: string
  purpose: string
  incomeType: IncomeType
  declared: number
  docs: string[]
  status: Status
  submittedDaysAgo: number
  fieldNotes?: string
  observed?: number
  riRecommendation?: string
  riRemarks?: string
  certified?: number
  returnReason?: string
  decisionLetter?: string
  decidedDaysAgo?: number
  events: EventSeed[]
}

const submitted = (day: number): EventSeed => ({ by: 'CITIZEN', action: 'SUBMITTED', to: 'DOC_CHECK', day, hour: 10 })
const clerkForward = (day: number, note = 'ஆவணங்கள் சரியாக உள்ளன.'): EventSeed => ({
  by: 'CLERK',
  action: 'FORWARD',
  from: 'DOC_CHECK',
  to: 'FIELD_VERIFICATION',
  day,
  hour: 15,
  note,
})
const vaoForward = (day: number, notes: string, summary: string): EventSeed => ({
  by: 'VAO',
  action: 'FORWARD',
  from: 'FIELD_VERIFICATION',
  to: 'RI_REVIEW',
  day,
  hour: 16,
  note: notes,
  aiSuggestion: summary,
  aiSource: 'rules',
  finalText: summary,
})
const riForward = (day: number, remarks: string, suggestion?: string): EventSeed => ({
  by: 'RI',
  action: 'FORWARD',
  from: 'RI_REVIEW',
  to: 'TAHSILDAR_DECISION',
  day,
  hour: 12,
  note: remarks,
  aiSuggestion: suggestion,
  aiSource: suggestion ? 'rules' : undefined,
  finalText: remarks,
})

const apps: AppSeed[] = [
  {
    nameTa: 'முத்துலட்சுமி சு.',
    name: 'Muthulakshmi S',
    aadhaarName: 'S. Muthu Lakshmi',
    parent: 'சுப்பையா',
    villageTa: 'ரெட்டியார்பட்டி',
    villageEn: 'Reddiarpatti',
    purpose: 'கல்லூரி சேர்க்கை (மகள்)',
    incomeType: 'SALARIED',
    declared: 108000,
    docs: [...BASE_DOCS, 'SALARY_CERT'],
    status: 'DOC_CHECK',
    submittedDaysAgo: 4,
    events: [submitted(4)],
  },
  {
    nameTa: 'செல்வராஜ் பெ.',
    name: 'Selvaraj P',
    parent: 'பெருமாள்',
    villageTa: 'சீவலப்பேரி',
    villageEn: 'Seevalaperi',
    purpose: 'பயிர்க் கடன்',
    incomeType: 'FARMER',
    declared: 72000,
    docs: [...BASE_DOCS],
    status: 'DOC_CHECK',
    submittedDaysAgo: 13,
    events: [submitted(13)],
  },
  {
    nameTa: 'சரவணன் க.',
    name: 'Saravanan K',
    aadhaarName: 'Sharavanan K',
    parent: 'கந்தசாமி',
    villageTa: 'முன்னீர்பள்ளம்',
    villageEn: 'Munneerpallam',
    purpose: 'முதலமைச்சர் மருத்துவக் காப்பீட்டுத் திட்டம்',
    incomeType: 'DAILY_WAGE',
    declared: 60000,
    docs: [...BASE_DOCS],
    status: 'DOC_CHECK',
    submittedDaysAgo: 16,
    events: [submitted(16)],
  },
  {
    nameTa: 'பொன்னம்மாள் ம.',
    name: 'Ponnammal M',
    rationName: 'Ponnuthai M',
    parent: 'மாடசாமி',
    villageTa: 'கீழநத்தம்',
    villageEn: 'Keelanatham',
    purpose: 'கல்வி உதவித்தொகை (பேரன்)',
    incomeType: 'SELF_EMPLOYED',
    declared: 84000,
    docs: [...BASE_DOCS],
    status: 'DOC_CHECK',
    submittedDaysAgo: 9,
    events: [submitted(9)],
  },
  {
    nameTa: 'ரமேஷ் கண்ணன்',
    name: 'Ramesh Kannan',
    parent: 'கண்ணன்',
    villageTa: 'தருவை',
    villageEn: 'Tharuvai',
    purpose: 'வங்கிக் கல்விக் கடன்',
    incomeType: 'SALARIED',
    declared: 132000,
    docs: [...BASE_DOCS],
    status: 'RETURNED',
    submittedDaysAgo: 8,
    returnReason: 'சம்பளச் சான்றிதழ் அல்லது பான் அட்டை இணைக்கப்படவில்லை.',
    events: [
      submitted(8),
      {
        by: 'CLERK',
        action: 'RETURN',
        from: 'DOC_CHECK',
        to: 'RETURNED',
        day: 3,
        hour: 14,
        note: 'வணக்கம். உங்கள் விண்ணப்பத்தைத் தொடர சம்பளச் சான்றிதழ் அல்லது பான் அட்டை தேவை. அருகிலுள்ள இ-சேவை மையத்தில் சமர்ப்பிக்கவும்.',
        aiSuggestion:
          'வணக்கம். உங்கள் வருமானச் சான்றிதழ் விண்ணப்பத்தைத் தொடர கீழ்க்கண்டவை தேவை:\n• வருமானச் சான்று (சம்பளச் சான்றிதழ் / பான்) பதிவேற்றவும்.\nஅருகிலுள்ள இ-சேவை மையத்தில் இவற்றைச் சமர்ப்பிக்கலாம். நன்றி.',
        aiSource: 'rules',
        finalText:
          'வணக்கம். உங்கள் விண்ணப்பத்தைத் தொடர சம்பளச் சான்றிதழ் அல்லது பான் அட்டை தேவை. அருகிலுள்ள இ-சேவை மையத்தில் சமர்ப்பிக்கவும்.',
      },
    ],
  },
  {
    nameTa: 'ஜெயந்தி ரா.',
    name: 'Jayanthi R',
    parent: 'ராமசாமி',
    villageTa: 'சீவலப்பேரி',
    villageEn: 'Seevalaperi',
    purpose: 'அரசு வீட்டு வசதித் திட்டம்',
    incomeType: 'FARMER',
    declared: 66000,
    docs: [...BASE_DOCS, 'LAND_RECORD'],
    status: 'RETURNED',
    submittedDaysAgo: 14,
    fieldNotes: 'கணவர், ஒரு மகள். 1 ஏக்கர் மானாவாரி நிலம், கடலை சாகுபடி. ஆண்டு வருமானம் சுமார் ரூ.65,000.',
    observed: 65000,
    riRecommendation: 'RETURN',
    riRemarks: 'சிட்டா 2019 ஆம் ஆண்டினது. நடப்பு ஆண்டு அடங்கல் தேவை.',
    returnReason: 'இணைக்கப்பட்ட சிட்டா 2019 ஆம் ஆண்டினது. நடப்பு பசலி ஆண்டு அடங்கல் நகலைச் சமர்ப்பிக்கவும்.',
    events: [
      submitted(14),
      clerkForward(13),
      vaoForward(
        10,
        'கணவர், ஒரு மகள். 1 ஏக்கர் மானாவாரி நிலம், கடலை சாகுபடி. ஆண்டு வருமானம் சுமார் ரூ.65,000.',
        'குடும்ப உறுப்பினர்கள்: கணவர், மகள்\nவருமான ஆதாரங்கள்: விவசாயம்\nகண்டறிந்த ஆண்டு வருமானம்: ரூ.65,000 (விண்ணப்பத்தில்: ரூ.66,000)',
      ),
      riForward(8, 'சிட்டா 2019 ஆம் ஆண்டினது. நடப்பு ஆண்டு அடங்கல் தேவை.'),
      {
        by: 'TAHSILDAR',
        action: 'RETURN',
        from: 'TAHSILDAR_DECISION',
        to: 'RETURNED',
        day: 2,
        hour: 17,
        note: 'இணைக்கப்பட்ட சிட்டா 2019 ஆம் ஆண்டினது. நடப்பு பசலி ஆண்டு அடங்கல் நகலைச் சமர்ப்பிக்கவும்.',
      },
    ],
  },
  {
    nameTa: 'முருகன் அ.',
    name: 'Murugan A',
    parent: 'அய்யாக்கண்ணு',
    villageTa: 'கீழநத்தம்',
    villageEn: 'Keelanatham',
    purpose: 'கல்வி உதவித்தொகை (மகன்)',
    incomeType: 'FARMER',
    declared: 60000,
    docs: [...BASE_DOCS, 'LAND_RECORD'],
    status: 'FIELD_VERIFICATION',
    submittedDaysAgo: 6,
    events: [submitted(6), clerkForward(5)],
  },
  {
    nameTa: 'லட்சுமி வே.',
    name: 'Lakshmi V',
    parent: 'வேலுச்சாமி',
    villageTa: 'ரெட்டியார்பட்டி',
    villageEn: 'Reddiarpatti',
    purpose: 'முதலமைச்சர் மருத்துவக் காப்பீட்டுத் திட்டம்',
    incomeType: 'DAILY_WAGE',
    declared: 48000,
    docs: [...BASE_DOCS],
    status: 'FIELD_VERIFICATION',
    submittedDaysAgo: 12,
    events: [submitted(12), clerkForward(10)],
  },
  {
    nameTa: 'அப்துல் ரஹீம் செ.',
    name: 'Abdul Rahim S',
    parent: 'சேக் முகமது',
    villageTa: 'தருவை',
    villageEn: 'Tharuvai',
    purpose: 'சிறு தொழில் கடன்',
    incomeType: 'SELF_EMPLOYED',
    declared: 90000,
    docs: [...BASE_DOCS, 'PAN'],
    status: 'FIELD_VERIFICATION',
    submittedDaysAgo: 17,
    events: [submitted(17), clerkForward(12, 'ஆவணங்கள் சரி. டீக்கடை வருமானம், கள ஆய்வில் உறுதி செய்யவும்.')],
  },
  {
    nameTa: 'கணேசன் மா.',
    name: 'Ganesan M',
    parent: 'மாரியப்பன்',
    villageTa: 'முன்னீர்பள்ளம்',
    villageEn: 'Munneerpallam',
    purpose: 'கல்லூரி சேர்க்கை (மகன்)',
    incomeType: 'FARMER',
    declared: 60000,
    docs: [...BASE_DOCS, 'LAND_RECORD'],
    status: 'RI_REVIEW',
    submittedDaysAgo: 10,
    fieldNotes:
      'மனைவி, இரண்டு மகன்கள் (ஒருவர் கல்லூரி மாணவர்). 2.5 ஏக்கர் நெல் மற்றும் வாழை சாகுபடி. இரண்டு பசு மாடுகள், பால் விற்பனை உண்டு. மொத்த ஆண்டு வருமானம் சுமார் ரூ.96,000.',
    observed: 96000,
    events: [
      submitted(10),
      clerkForward(9),
      vaoForward(
        4,
        'மனைவி, இரண்டு மகன்கள் (ஒருவர் கல்லூரி மாணவர்). 2.5 ஏக்கர் நெல் மற்றும் வாழை சாகுபடி. இரண்டு பசு மாடுகள், பால் விற்பனை உண்டு. மொத்த ஆண்டு வருமானம் சுமார் ரூ.96,000.',
        'குடும்ப உறுப்பினர்கள்: மனைவி, மகன்\nவருமான ஆதாரங்கள்: விவசாயம், கால்நடை / பால்\nகண்டறிந்த ஆண்டு வருமானம்: ரூ.96,000 (விண்ணப்பத்தில்: ரூ.60,000)',
      ),
    ],
  },
  {
    nameTa: 'தமிழ்செல்வி க.',
    name: 'Tamilselvi K',
    parent: 'கருப்பசாமி',
    villageTa: 'சீவலப்பேரி',
    villageEn: 'Seevalaperi',
    purpose: 'கல்வி உதவித்தொகை (மகள்)',
    incomeType: 'DAILY_WAGE',
    declared: 54000,
    docs: [...BASE_DOCS],
    status: 'RI_REVIEW',
    submittedDaysAgo: 14,
    fieldNotes: 'கணவர் இல்லை. தாய் மற்றும் ஒரு மகள். 100 நாள் வேலை மற்றும் வயல் கூலி வேலை. ஆண்டு வருமானம் சுமார் ரூ.55,000.',
    observed: 55000,
    events: [
      submitted(14),
      clerkForward(12),
      vaoForward(
        3,
        'கணவர் இல்லை. தாய் மற்றும் ஒரு மகள். 100 நாள் வேலை மற்றும் வயல் கூலி வேலை. ஆண்டு வருமானம் சுமார் ரூ.55,000.',
        'குடும்ப உறுப்பினர்கள்: கணவர், மகள், தாய்\nவருமான ஆதாரங்கள்: கூலி வேலை\nகண்டறிந்த ஆண்டு வருமானம்: ரூ.55,000 (விண்ணப்பத்தில்: ரூ.54,000)',
      ),
    ],
  },
  {
    nameTa: 'கார்த்திக் ரா.',
    name: 'Karthik R',
    parent: 'ராஜேந்திரன்',
    villageTa: 'கீழநத்தம்',
    villageEn: 'Keelanatham',
    purpose: 'வங்கிக் கல்விக் கடன்',
    incomeType: 'SALARIED',
    declared: 144000,
    docs: [...BASE_DOCS, 'SALARY_CERT', 'PAN'],
    status: 'TAHSILDAR_DECISION',
    submittedDaysAgo: 11,
    fieldNotes: 'மனைவி, ஒரு மகன். தனியார் நூற்பாலையில் பணிபுரிகிறார், மாத சம்பளம் ரூ.12,000. வேறு வருமானம் இல்லை.',
    observed: 144000,
    riRecommendation: 'APPROVE',
    riRemarks: 'ஆவணங்கள் முழுமை. கள ஆய்வு வருமானம் அறிவித்ததுடன் ஒத்துப்போகிறது. ரூ.1,44,000 எனச் சான்று வழங்கலாம்.',
    certified: 144000,
    events: [
      submitted(11),
      clerkForward(10),
      vaoForward(
        6,
        'மனைவி, ஒரு மகன். தனியார் நூற்பாலையில் பணிபுரிகிறார், மாத சம்பளம் ரூ.12,000. வேறு வருமானம் இல்லை.',
        'குடும்ப உறுப்பினர்கள்: மனைவி, மகன்\nவருமான ஆதாரங்கள்: மாத ஊதியம்\nகண்டறிந்த ஆண்டு வருமானம்: ரூ.1,44,000 (விண்ணப்பத்தில்: ரூ.1,44,000)',
      ),
      riForward(
        1,
        'ஆவணங்கள் முழுமை. கள ஆய்வு வருமானம் அறிவித்ததுடன் ஒத்துப்போகிறது. ரூ.1,44,000 எனச் சான்று வழங்கலாம்.',
        'பரிந்துரை: சான்று வழங்கலாம்\nசான்றில் குறிப்பிட வேண்டிய ஆண்டு வருமானம்: ரூ.1,44,000\nகாரணங்கள்:\n• தேவையான ஆவணங்கள் அனைத்தும் உள்ளன, பெயர் பொருந்துகிறது.\n• கள ஆய்வு வருமானம் (ரூ.1,44,000) அறிவித்ததுடன் ஒத்துப்போகிறது.',
      ),
    ],
  },
  {
    nameTa: 'வள்ளி பெ.',
    name: 'Valli P',
    parent: 'பெரியசாமி',
    villageTa: 'ரெட்டியார்பட்டி',
    villageEn: 'Reddiarpatti',
    purpose: 'அரசு வீட்டு வசதித் திட்டம்',
    incomeType: 'SELF_EMPLOYED',
    declared: 45000,
    docs: [...BASE_DOCS],
    status: 'TAHSILDAR_DECISION',
    submittedDaysAgo: 16,
    fieldNotes:
      'விண்ணப்பதாரர் இந்த முகவரியில் கடந்த இரண்டு ஆண்டுகளாக வசிக்கவில்லை. சென்னையில் துணிக்கடை நடத்துவதாக அக்கம்பக்கத்தினர் தெரிவித்தனர். வீடு பூட்டியுள்ளது.',
    observed: 180000,
    riRecommendation: 'REJECT',
    riRemarks: 'விண்ணப்பதாரர் இந்த வட்டத்தில் வசிக்கவில்லை என கள ஆய்வில் உறுதியானது. நிராகரிக்கலாம்.',
    certified: 180000,
    events: [
      submitted(16),
      clerkForward(15),
      vaoForward(
        9,
        'விண்ணப்பதாரர் இந்த முகவரியில் கடந்த இரண்டு ஆண்டுகளாக வசிக்கவில்லை. சென்னையில் துணிக்கடை நடத்துவதாக அக்கம்பக்கத்தினர் தெரிவித்தனர். வீடு பூட்டியுள்ளது.',
        'குடும்ப உறுப்பினர்கள்: குறிப்பில் இல்லை\nவருமான ஆதாரங்கள்: கடை / சுயதொழில்\nகண்டறிந்த ஆண்டு வருமானம்: ரூ.1,80,000 (விண்ணப்பத்தில்: ரூ.45,000)',
      ),
      riForward(2, 'விண்ணப்பதாரர் இந்த வட்டத்தில் வசிக்கவில்லை என கள ஆய்வில் உறுதியானது. நிராகரிக்கலாம்.'),
    ],
  },
  {
    nameTa: 'சுப்பிரமணியன் த.',
    name: 'Subramanian T',
    parent: 'தங்கவேலு',
    villageTa: 'தருவை',
    villageEn: 'Tharuvai',
    purpose: 'பயிர்க் காப்பீடு',
    incomeType: 'FARMER',
    declared: 78000,
    docs: [...BASE_DOCS, 'LAND_RECORD'],
    status: 'APPROVED',
    submittedDaysAgo: 11,
    fieldNotes: 'மனைவி, தாய். 2 ஏக்கர் தென்னை மற்றும் நெல். ஆண்டு வருமானம் சுமார் ரூ.80,000.',
    observed: 80000,
    riRecommendation: 'APPROVE',
    riRemarks: 'சான்று வழங்கலாம். ஆண்டு வருமானம் ரூ.80,000.',
    certified: 80000,
    decidedDaysAgo: 2,
    decisionLetter:
      'அன்புள்ள சுப்பிரமணியன் த.,\n\nதங்கள் வருமானச் சான்றிதழ் விண்ணப்பம் தொடர்பாக, தங்கள் குடும்பத்தின் ஆண்டு வருமானம் ரூ.80,000 எனச் சரிபார்க்கப்பட்டு வருமானச் சான்றிதழ் வழங்கப்பட்டுள்ளது. இ-சேவை இணையதளத்தில் பதிவிறக்கம் செய்யலாம்.\n\nவட்டாட்சியர்,\nபாளையங்கோட்டை வட்டம்.',
    events: [
      submitted(11),
      clerkForward(10),
      vaoForward(
        7,
        'மனைவி, தாய். 2 ஏக்கர் தென்னை மற்றும் நெல். ஆண்டு வருமானம் சுமார் ரூ.80,000.',
        'குடும்ப உறுப்பினர்கள்: மனைவி, தாய்\nவருமான ஆதாரங்கள்: விவசாயம்\nகண்டறிந்த ஆண்டு வருமானம்: ரூ.80,000 (விண்ணப்பத்தில்: ரூ.78,000)',
      ),
      riForward(4, 'சான்று வழங்கலாம். ஆண்டு வருமானம் ரூ.80,000.'),
      {
        by: 'TAHSILDAR',
        action: 'APPROVE',
        from: 'TAHSILDAR_DECISION',
        to: 'APPROVED',
        day: 2,
        hour: 16,
        aiSource: 'rules',
        aiSuggestion:
          'அன்புள்ள சுப்பிரமணியன் த.,\n\nதங்கள் வருமானச் சான்றிதழ் விண்ணப்பம் தொடர்பாக, தங்கள் குடும்பத்தின் ஆண்டு வருமானம் ரூ.80,000 எனச் சரிபார்க்கப்பட்டு வருமானச் சான்றிதழ் வழங்கப்பட்டுள்ளது. இ-சேவை இணையதளத்தில் பதிவிறக்கம் செய்யலாம்.\n\nவட்டாட்சியர்,\nபாளையங்கோட்டை வட்டம்.',
        finalText:
          'அன்புள்ள சுப்பிரமணியன் த.,\n\nதங்கள் வருமானச் சான்றிதழ் விண்ணப்பம் தொடர்பாக, தங்கள் குடும்பத்தின் ஆண்டு வருமானம் ரூ.80,000 எனச் சரிபார்க்கப்பட்டு வருமானச் சான்றிதழ் வழங்கப்பட்டுள்ளது. இ-சேவை இணையதளத்தில் பதிவிறக்கம் செய்யலாம்.\n\nவட்டாட்சியர்,\nபாளையங்கோட்டை வட்டம்.',
      },
    ],
  },
  {
    nameTa: 'பாத்திமா பீ.',
    name: 'Fathima B',
    parent: 'பீர் முகமது',
    villageTa: 'முன்னீர்பள்ளம்',
    villageEn: 'Munneerpallam',
    purpose: 'கல்வி உதவித்தொகை (மகள்)',
    incomeType: 'DAILY_WAGE',
    declared: 42000,
    docs: [...BASE_DOCS],
    status: 'APPROVED',
    submittedDaysAgo: 22,
    fieldNotes:
      'கணவர், இரண்டு மகள்கள். கணவர் கட்டட வேலை கூலி, நாள் ஒன்றுக்கு ரூ.500, மாதம் சுமார் 12 நாள் வேலை. ஆண்டு வருமானம் ரூ.72,000.',
    observed: 72000,
    riRecommendation: 'APPROVE',
    riRemarks: 'கள ஆய்வு வருமானம் ரூ.72,000. அதன்படி சான்று வழங்கலாம்.',
    certified: 72000,
    decidedDaysAgo: 5,
    decisionLetter:
      'அன்புள்ள பாத்திமா பீ.,\n\nதங்கள் விண்ணப்பம் பரிசீலிக்கப்பட்டது. கள ஆய்வின்படி தங்கள் குடும்ப ஆண்டு வருமானம் ரூ.72,000 எனச் சான்றிதழ் வழங்கப்பட்டுள்ளது. மகளின் கல்வி உதவித்தொகைக்கு இ-சேவையில் பதிவிறக்கம் செய்யலாம்.\n\nவட்டாட்சியர்,\nபாளையங்கோட்டை வட்டம்.',
    events: [
      submitted(22),
      clerkForward(20),
      vaoForward(
        14,
        'கணவர், இரண்டு மகள்கள். கணவர் கட்டட வேலை கூலி, நாள் ஒன்றுக்கு ரூ.500, மாதம் சுமார் 12 நாள் வேலை. ஆண்டு வருமானம் ரூ.72,000.',
        'குடும்ப உறுப்பினர்கள்: கணவர், மகள்\nவருமான ஆதாரங்கள்: கூலி வேலை\nகண்டறிந்த ஆண்டு வருமானம்: ரூ.72,000 (விண்ணப்பத்தில்: ரூ.42,000)',
      ),
      riForward(8, 'கள ஆய்வு வருமானம் ரூ.72,000. அதன்படி சான்று வழங்கலாம்.'),
      {
        by: 'TAHSILDAR',
        action: 'APPROVE',
        from: 'TAHSILDAR_DECISION',
        to: 'APPROVED',
        day: 5,
        hour: 13,
        aiSource: 'rules',
        aiSuggestion:
          'அன்புள்ள பாத்திமா பீ.,\n\nதங்கள் வருமானச் சான்றிதழ் விண்ணப்பம் தொடர்பாக, தங்கள் குடும்பத்தின் ஆண்டு வருமானம் ரூ.72,000 எனச் சரிபார்க்கப்பட்டு வருமானச் சான்றிதழ் வழங்கப்பட்டுள்ளது. இ-சேவை இணையதளத்தில் பதிவிறக்கம் செய்யலாம்.\n\nவட்டாட்சியர்,\nபாளையங்கோட்டை வட்டம்.',
        finalText:
          'அன்புள்ள பாத்திமா பீ.,\n\nதங்கள் விண்ணப்பம் பரிசீலிக்கப்பட்டது. கள ஆய்வின்படி தங்கள் குடும்ப ஆண்டு வருமானம் ரூ.72,000 எனச் சான்றிதழ் வழங்கப்பட்டுள்ளது. மகளின் கல்வி உதவித்தொகைக்கு இ-சேவையில் பதிவிறக்கம் செய்யலாம்.\n\nவட்டாட்சியர்,\nபாளையங்கோட்டை வட்டம்.',
      },
    ],
  },
]

const users = [
  { email: 'clerk@demo.in', name: 'க. செல்வி', nameEn: 'K. Selvi', role: 'CLERK' as const },
  { email: 'vao@demo.in', name: 'ம. ராஜேஷ் குமார்', nameEn: 'M. Rajesh Kumar', role: 'VAO' as const },
  { email: 'ri@demo.in', name: 'சு. பாலமுருகன்', nameEn: 'S. Balamurugan', role: 'RI' as const },
  { email: 'tahsildar@demo.in', name: 'இரா. மீனாட்சி', nameEn: 'R. Meenakshi', role: 'TAHSILDAR' as const },
]

async function main() {
  console.log('Resetting demo data...')
  await prisma.event.deleteMany()
  await prisma.application.deleteMany()
  await prisma.user.deleteMany()

  const passwordHash = await bcrypt.hash('Demo@1234', 10)
  const byRole: Record<string, string> = {}
  for (const u of users) {
    const created = await prisma.user.create({ data: { ...u, passwordHash } })
    byRole[u.role] = created.id
  }

  let n = 41
  for (const a of apps) {
    const submittedAt = daysAgo(a.submittedDaysAgo, 10)
    // A returned-then-resubmitted file restarts the 15-day clock; seed files keep their first date.
    const dueAt = new Date(submittedAt.getTime() + 15 * DAY)
    await prisma.application.create({
      data: {
        refNo: `REV103/PLK/2026/${String(n++).padStart(5, '0')}`,
        applicantNameTa: a.nameTa,
        applicantName: a.name,
        nameOnAadhaar: a.aadhaarName ?? a.name,
        nameOnRationCard: a.rationName ?? a.name,
        parentName: a.parent,
        parentNameEn: PARENT_EN[a.parent] ?? null,
        aadhaarLast4: String(1000 + Math.floor(Math.random() * 9000)),
        phoneLast4: String(1000 + Math.floor(Math.random() * 9000)),
        village: a.villageTa,
        villageEn: a.villageEn,
        taluk: 'பாளையங்கோட்டை',
        district: 'திருநெல்வேலி',
        purpose: a.purpose,
        purposeEn: PURPOSE_EN[a.purpose] ?? null,
        incomeType: a.incomeType,
        declaredIncome: a.declared,
        documents: a.docs,
        status: a.status,
        submittedAt,
        dueAt,
        fieldNotes: a.fieldNotes,
        observedIncome: a.observed,
        riRecommendation: a.riRecommendation,
        riRemarks: a.riRemarks,
        certifiedIncome: a.certified,
        returnReason: a.returnReason,
        decisionLetter: a.decisionLetter,
        decidedAt: a.decidedDaysAgo !== undefined ? daysAgo(a.decidedDaysAgo, 16) : null,
        events: {
          create: a.events.map((e) => ({
            actorId: e.by === 'CITIZEN' ? null : byRole[e.by],
            actorRole: e.by,
            action: e.action,
            fromStatus: e.from,
            toStatus: e.to,
            note: e.note,
            aiSuggestion: e.aiSuggestion,
            aiSource: e.aiSource,
            finalText: e.finalText,
            createdAt: daysAgo(e.day, e.hour ?? 11),
          })),
        },
      },
    })
  }
  console.log(`Seeded ${users.length} users and ${apps.length} applications.`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
