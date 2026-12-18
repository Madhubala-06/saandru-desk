// Demo data: Palayamkottai taluk, Tirunelveli district. All people are fictional.
// Dates are relative to "now" so overdue / due-soon items stay realistic whenever you seed.
import { PrismaClient, type IncomeType, type Status } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { PURPOSE_EN } from '../src/lib/data-en'
import { RECOMMENDATION_LABELS } from '../src/lib/labels'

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
  முருகேசன்: 'Murugesan',
  பழனிசாமி: 'Palanisamy',
  சிதம்பரம்: 'Chidambaram',
  ராமையா: 'Ramaiah',
  பாலசுப்பிரமணியன்: 'Balasubramanian',
  செல்லையா: 'Sellaiah',
  வெங்கடேசன்: 'Venkatesan',
  முத்தையா: 'Muthaiah',
  கணபதி: 'Ganapathy',
  அருணாசலம்: 'Arunachalam',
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
  // For a file the clerk got back after a return: the 15-day clock restarts on that day.
  dueFromDaysAgo?: number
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

// The RI review in the same layout the app saves (formatReview in src/lib/ai/assist.ts), so the
// history shows "edited" only when the officer really changed the AI suggestion.
type Review = { rec: 'APPROVE' | 'REJECT' | 'RETURN'; income: number; reasons: string[] }
const rupees = (n: number) => `ரூ.${n.toLocaleString('en-IN')}`
const reviewText = (r: Review) =>
  [
    `பரிந்துரை: ${RECOMMENDATION_LABELS[r.rec].ta}`,
    `சான்றில் குறிப்பிட வேண்டிய ஆண்டு வருமானம்: ${rupees(r.income)}`,
    'காரணங்கள்:',
    ...r.reasons.map((x) => `• ${x}`),
  ].join('\n')
// ai: what the AI suggested. Leave it out when the RI accepted the suggestion unchanged.
const riReview = (day: number, final: Review, ai: Review = final): EventSeed => ({
  by: 'RI',
  action: 'FORWARD',
  from: 'RI_REVIEW',
  to: 'TAHSILDAR_DECISION',
  day,
  hour: 12,
  note: final.reasons.join('\n'),
  aiSuggestion: reviewText(ai),
  aiSource: 'rules',
  finalText: reviewText(final),
})
const letter = (nameTa: string, body: string) =>
  `அன்புள்ள ${nameTa},\n\nதங்கள் வருமானச் சான்றிதழ் விண்ணப்பம் தொடர்பாக, ${body}\n\nவட்டாட்சியர்,\nபாளையங்கோட்டை வட்டம்.`

const KARTHIK_REASONS = [
  'தேவையான ஆவணங்கள் அனைத்தும் உள்ளன, பெயர் பொருந்துகிறது.',
  'கள ஆய்வு வருமானம் (ரூ.1,44,000) அறிவித்ததுடன் ஒத்துப்போகிறது.',
]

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
    riRemarks: KARTHIK_REASONS.join('\n'),
    certified: 144000,
    events: [
      submitted(11),
      clerkForward(10),
      vaoForward(
        6,
        'மனைவி, ஒரு மகன். தனியார் நூற்பாலையில் பணிபுரிகிறார், மாத சம்பளம் ரூ.12,000. வேறு வருமானம் இல்லை.',
        'குடும்ப உறுப்பினர்கள்: மனைவி, மகன்\nவருமான ஆதாரங்கள்: மாத ஊதியம்\nகண்டறிந்த ஆண்டு வருமானம்: ரூ.1,44,000 (விண்ணப்பத்தில்: ரூ.1,44,000)',
      ),
      riReview(1, { rec: 'APPROVE', income: 144000, reasons: KARTHIK_REASONS }),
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
  // ---------- Demo stories added for the walk-through (see README "Demo stories") ----------
  // Clerk: salaried, but neither a salary certificate nor PAN was uploaded.
  {
    nameTa: 'பிரியா மு.',
    name: 'Priya M',
    parent: 'முருகேசன்',
    villageTa: 'தருவை',
    villageEn: 'Tharuvai',
    purpose: 'கல்லூரி சேர்க்கை (மகன்)',
    incomeType: 'SALARIED',
    declared: 156000,
    docs: [...BASE_DOCS],
    status: 'DOC_CHECK',
    submittedDaysAgo: 2,
    events: [submitted(2)],
  },
  // Clerk: farmer with two documents missing (land record and self-declaration).
  {
    nameTa: 'சின்னசாமி ப.',
    name: 'Chinnasamy P',
    parent: 'பழனிசாமி',
    villageTa: 'சீவலப்பேரி',
    villageEn: 'Seevalaperi',
    purpose: 'பயிர்க் காப்பீடு',
    incomeType: 'FARMER',
    declared: 54000,
    docs: ['PHOTO', 'AADHAAR', 'ADDRESS_PROOF', 'RATION_CARD'],
    status: 'DOC_CHECK',
    submittedDaysAgo: 7,
    events: [submitted(7)],
  },
  // Clerk: returned earlier for the salary certificate; the citizen brought it, so it is back in step 1.
  {
    nameTa: 'மகேஸ்வரி சி.',
    name: 'Maheswari C',
    parent: 'சிதம்பரம்',
    villageTa: 'முன்னீர்பள்ளம்',
    villageEn: 'Munneerpallam',
    purpose: 'கல்வி உதவித்தொகை (மகள்)',
    incomeType: 'SALARIED',
    declared: 96000,
    docs: [...BASE_DOCS, 'SALARY_CERT'],
    status: 'DOC_CHECK',
    submittedDaysAgo: 12,
    dueFromDaysAgo: 1,
    events: [
      submitted(12),
      {
        by: 'CLERK',
        action: 'RETURN',
        from: 'DOC_CHECK',
        to: 'RETURNED',
        day: 10,
        hour: 14,
        note: 'வணக்கம். நீங்கள் அங்கன்வாடிப் பணியாளர் என்பதால், வட்டாரக் குழந்தை வளர்ச்சித் திட்ட அலுவலரிடம் (CDPO) சம்பளச் சான்றிதழ் பெற்று அருகிலுள்ள இ-சேவை மையத்தில் சமர்ப்பிக்கவும். நன்றி.',
        aiSuggestion:
          'வணக்கம். உங்கள் வருமானச் சான்றிதழ் விண்ணப்பத்தைத் தொடர கீழ்க்கண்டவை தேவை:\n• வருமானச் சான்று (சம்பளச் சான்றிதழ் / பான்) பதிவேற்றவும்.\nஅருகிலுள்ள இ-சேவை மையத்தில் இவற்றைச் சமர்ப்பிக்கலாம். நன்றி.',
        aiSource: 'rules',
        finalText:
          'வணக்கம். நீங்கள் அங்கன்வாடிப் பணியாளர் என்பதால், வட்டாரக் குழந்தை வளர்ச்சித் திட்ட அலுவலரிடம் (CDPO) சம்பளச் சான்றிதழ் பெற்று அருகிலுள்ள இ-சேவை மையத்தில் சமர்ப்பிக்கவும். நன்றி.',
      },
      {
        by: 'CLERK',
        action: 'DOCS_RECEIVED',
        from: 'RETURNED',
        to: 'DOC_CHECK',
        day: 1,
        hour: 12,
        note: 'புதிதாகப் பெற்றவை: SALARY_CERT',
      },
    ],
  },
  // VAO: farmer with land and milch cows, due in 1-2 days.
  {
    nameTa: 'பேச்சியம்மாள் ரா.',
    name: 'Pechiammal R',
    parent: 'ராமையா',
    villageTa: 'ரெட்டியார்பட்டி',
    villageEn: 'Reddiarpatti',
    purpose: 'முதலமைச்சர் மருத்துவக் காப்பீட்டுத் திட்டம்',
    incomeType: 'FARMER',
    declared: 84000,
    docs: [...BASE_DOCS, 'LAND_RECORD'],
    status: 'FIELD_VERIFICATION',
    submittedDaysAgo: 14,
    events: [
      submitted(14),
      clerkForward(12, 'ஆவணங்கள் சரி. சிட்டாவில் 1.5 ஏக்கர் நிலம். சுய உறுதிமொழியில் இரண்டு கறவை மாடுகள் உள்ளதாகக் குறிப்பு.'),
    ],
  },
  // RI: the VAO found the applicant does not live at this address (overdue).
  {
    nameTa: 'சுரேஷ் பா.',
    name: 'Suresh B',
    parent: 'பாலசுப்பிரமணியன்',
    villageTa: 'கீழநத்தம்',
    villageEn: 'Keelanatham',
    purpose: 'அரசு வீட்டு வசதித் திட்டம்',
    incomeType: 'DAILY_WAGE',
    declared: 48000,
    docs: [...BASE_DOCS],
    status: 'RI_REVIEW',
    submittedDaysAgo: 17,
    fieldNotes:
      'விண்ணப்பதாரர் இந்த முகவரியில் வசிக்கவில்லை. திருப்பூரில் பனியன் நிறுவனத்தில் வேலை செய்து அங்கேயே வசிப்பதாக ஊர் மக்கள் தெரிவித்தனர். வீட்டில் வயதான தாய் மட்டும் உள்ளார். மாத சம்பளம் சுமார் ரூ.15,000.',
    observed: 180000,
    events: [
      submitted(17),
      clerkForward(15),
      vaoForward(
        5,
        'விண்ணப்பதாரர் இந்த முகவரியில் வசிக்கவில்லை. திருப்பூரில் பனியன் நிறுவனத்தில் வேலை செய்து அங்கேயே வசிப்பதாக ஊர் மக்கள் தெரிவித்தனர். வீட்டில் வயதான தாய் மட்டும் உள்ளார். மாத சம்பளம் சுமார் ரூ.15,000.',
        'குடும்ப உறுப்பினர்கள்: தாய்\nவருமான ஆதாரங்கள்: மாத ஊதியம்\nகண்டறிந்த ஆண்டு வருமானம்: ரூ.1,80,000 (விண்ணப்பத்தில்: ரூ.48,000)',
      ),
    ],
  },
  // RI: small spelling difference on the ration card, already explained by the clerk.
  {
    nameTa: 'முத்துக்குமார் செ.',
    name: 'Muthukumar S',
    rationName: 'Muthukkumar S',
    parent: 'செல்லையா',
    villageTa: 'சீவலப்பேரி',
    villageEn: 'Seevalaperi',
    purpose: 'கல்லூரி சேர்க்கை (மகள்)',
    incomeType: 'SELF_EMPLOYED',
    declared: 90000,
    docs: [...BASE_DOCS, 'PAN'],
    status: 'RI_REVIEW',
    submittedDaysAgo: 7,
    fieldNotes:
      'மனைவி, ஒரு மகள். வீட்டின் முன்பகுதியில் தையல் கடை நடத்துகிறார். மாத வருமானம் சுமார் ரூ.8,000. ஆண்டு வருமானம் சுமார் ரூ.96,000.',
    observed: 96000,
    events: [
      submitted(7),
      {
        ...clerkForward(
          6,
          'குடும்ப அட்டையில் "Muthukkumar S", ஆதாரில் "Muthukumar S". தந்தை பெயர், முகவரி, பிறந்த தேதி ஒன்றே. அதே நபர் என உறுதி செய்யப்பட்டது.',
        ),
        aiSuggestion:
          'தேவையான அனைத்து ஆவணங்களும் உள்ளன.\nகுடும்ப அட்டை (ஸ்மார்ட் கார்டு) இல் பெயரின் எழுத்துக்கூட்டலில் சிறு வேறுபாடு உள்ளது. அதே நபர் என உறுதி செய்து கள ஆய்வுக்கு அனுப்பலாம்.',
        aiSource: 'rules',
        finalText:
          'குடும்ப அட்டையில் "Muthukkumar S", ஆதாரில் "Muthukumar S". தந்தை பெயர், முகவரி, பிறந்த தேதி ஒன்றே. அதே நபர் என உறுதி செய்யப்பட்டது.',
      },
      vaoForward(
        2,
        'மனைவி, ஒரு மகள். வீட்டின் முன்பகுதியில் தையல் கடை நடத்துகிறார். மாத வருமானம் சுமார் ரூ.8,000. ஆண்டு வருமானம் சுமார் ரூ.96,000.',
        'குடும்ப உறுப்பினர்கள்: மனைவி, மகள்\nவருமான ஆதாரங்கள்: கடை / சுயதொழில்\nகண்டறிந்த ஆண்டு வருமானம்: ரூ.96,000 (விண்ணப்பத்தில்: ரூ.90,000)',
      ),
    ],
  },
  // Tahsildar: the RI recommends return because the salary certificate is old and unsigned (due soon).
  {
    nameTa: 'அருண் பிரகாஷ் வெ.',
    name: 'Arun Prakash V',
    parent: 'வெங்கடேசன்',
    villageTa: 'தருவை',
    villageEn: 'Tharuvai',
    purpose: 'கல்லூரி சேர்க்கை (மகள்)',
    incomeType: 'SALARIED',
    declared: 120000,
    docs: [...BASE_DOCS, 'SALARY_CERT'],
    status: 'TAHSILDAR_DECISION',
    submittedDaysAgo: 13,
    fieldNotes: 'மனைவி, ஒரு மகள். தனியார் பள்ளியில் ஓட்டுநராகப் பணிபுரிகிறார், மாத சம்பளம் ரூ.10,000. வேறு வருமானம் இல்லை.',
    observed: 120000,
    riRecommendation: 'RETURN',
    riRemarks:
      'சம்பளச் சான்றிதழ் 2023 ஆம் ஆண்டினது, பள்ளி நிர்வாகியின் கையொப்பம் தெளிவாக இல்லை.\nநடப்பு ஆண்டு கையொப்பமிட்ட சம்பளச் சான்றிதழ் பெற்று மீண்டும் சமர்ப்பிக்கத் திருப்பலாம்.',
    certified: 120000,
    events: [
      submitted(13),
      clerkForward(12),
      vaoForward(
        7,
        'மனைவி, ஒரு மகள். தனியார் பள்ளியில் ஓட்டுநராகப் பணிபுரிகிறார், மாத சம்பளம் ரூ.10,000. வேறு வருமானம் இல்லை.',
        'குடும்ப உறுப்பினர்கள்: மனைவி, மகள்\nவருமான ஆதாரங்கள்: மாத ஊதியம்\nகண்டறிந்த ஆண்டு வருமானம்: ரூ.1,20,000 (விண்ணப்பத்தில்: ரூ.1,20,000)',
      ),
      riForward(
        1,
        'சம்பளச் சான்றிதழ் 2023 ஆம் ஆண்டினது, பள்ளி நிர்வாகியின் கையொப்பம் தெளிவாக இல்லை.\nநடப்பு ஆண்டு கையொப்பமிட்ட சம்பளச் சான்றிதழ் பெற்று மீண்டும் சமர்ப்பிக்கத் திருப்பலாம்.',
      ),
    ],
  },
  // Tahsildar: the AI read "வசிக்கவில்லை" (about the son) and suggested reject; the RI corrected it to approve.
  {
    nameTa: 'சங்கரி மு.',
    name: 'Sankari M',
    parent: 'முத்தையா',
    villageTa: 'முன்னீர்பள்ளம்',
    villageEn: 'Munneerpallam',
    purpose: 'கல்வி உதவித்தொகை (மகள்)',
    incomeType: 'DAILY_WAGE',
    declared: 50000,
    docs: [...BASE_DOCS],
    status: 'TAHSILDAR_DECISION',
    submittedDaysAgo: 8,
    fieldNotes:
      'கணவர் இல்லை. விண்ணப்பதாரர் இளைய மகளுடன் இந்த வீட்டில் வசிக்கிறார். மூத்த மகன் திருமணமாகி சென்னையில் தனிக் குடும்பமாக உள்ளார், இங்கு வசிக்கவில்லை. வயல் கூலி வேலை மற்றும் 100 நாள் வேலை. ஆண்டு வருமானம் சுமார் ரூ.52,000.',
    observed: 52000,
    riRecommendation: 'APPROVE',
    riRemarks:
      'விண்ணப்பதாரர் இளைய மகளுடன் இதே முகவரியில் வசிக்கிறார்; வெளியூரில் வசிப்பது தனிக் குடும்பமான மூத்த மகன் மட்டுமே.\nதேவையான ஆவணங்கள் அனைத்தும் உள்ளன, பெயர் பொருந்துகிறது.\nகள ஆய்வு வருமானம் (ரூ.52,000) அறிவித்ததுடன் ஒத்துப்போகிறது.',
    certified: 52000,
    events: [
      submitted(8),
      clerkForward(7),
      vaoForward(
        4,
        'கணவர் இல்லை. விண்ணப்பதாரர் இளைய மகளுடன் இந்த வீட்டில் வசிக்கிறார். மூத்த மகன் திருமணமாகி சென்னையில் தனிக் குடும்பமாக உள்ளார், இங்கு வசிக்கவில்லை. வயல் கூலி வேலை மற்றும் 100 நாள் வேலை. ஆண்டு வருமானம் சுமார் ரூ.52,000.',
        'குடும்ப உறுப்பினர்கள்: கணவர், மகன், மகள்\nவருமான ஆதாரங்கள்: கூலி வேலை\nகண்டறிந்த ஆண்டு வருமானம்: ரூ.52,000 (விண்ணப்பத்தில்: ரூ.50,000)',
      ),
      riReview(
        1,
        {
          rec: 'APPROVE',
          income: 52000,
          reasons: [
            'விண்ணப்பதாரர் இளைய மகளுடன் இதே முகவரியில் வசிக்கிறார்; வெளியூரில் வசிப்பது தனிக் குடும்பமான மூத்த மகன் மட்டுமே.',
            'தேவையான ஆவணங்கள் அனைத்தும் உள்ளன, பெயர் பொருந்துகிறது.',
            'கள ஆய்வு வருமானம் (ரூ.52,000) அறிவித்ததுடன் ஒத்துப்போகிறது.',
          ],
        },
        {
          rec: 'REJECT',
          income: 52000,
          reasons: [
            'கள ஆய்வில் விண்ணப்பதாரர் இந்த முகவரியில் வசிக்கவில்லை எனக் குறிப்பிடப்பட்டுள்ளது.',
            'கள ஆய்வு வருமானம் (ரூ.52,000) அறிவித்ததுடன் ஒத்துப்போகிறது.',
          ],
        },
      ),
    ],
  },
  // Closed: rejected, the applicant lives in another taluk. Full history and a Tamil rejection letter.
  {
    nameTa: 'ராஜா க.',
    name: 'Raja K',
    parent: 'கணபதி',
    villageTa: 'ரெட்டியார்பட்டி',
    villageEn: 'Reddiarpatti',
    purpose: 'சிறு தொழில் கடன்',
    incomeType: 'SELF_EMPLOYED',
    declared: 60000,
    docs: [...BASE_DOCS, 'PAN'],
    status: 'REJECTED',
    submittedDaysAgo: 16,
    fieldNotes:
      'விண்ணப்பதாரர் இந்த முகவரியில் வசிக்கவில்லை. திருநெல்வேலி டவுனில் மனைவி, மகனுடன் வசித்து ஹார்டுவேர் கடை நடத்துகிறார். இந்த வீட்டில் பெற்றோர் மட்டும் உள்ளனர். கடை வருமானம் மாதம் சுமார் ரூ.25,000.',
    observed: 300000,
    riRecommendation: 'REJECT',
    riRemarks:
      'கள ஆய்வில் விண்ணப்பதாரர் இந்த முகவரியில் வசிக்கவில்லை எனக் குறிப்பிடப்பட்டுள்ளது.\nகள ஆய்வில் கண்ட வருமானம் அறிவித்ததை விட 400% அதிகம். சான்றில் சரிபார்க்கப்பட்ட வருமானம் ரூ.3,00,000 குறிப்பிடலாம்.',
    certified: 300000,
    decidedDaysAgo: 3,
    decisionLetter: letter(
      'ராஜா க.',
      'கீழ்க்கண்ட காரணத்தால் விண்ணப்பம் நிராகரிக்கப்படுகிறது: தாங்கள் பாளையங்கோட்டை வட்டத்தில் வசிக்கவில்லை என கள ஆய்வில் உறுதியானது; தாங்கள் வசிக்கும் திருநெல்வேலி வட்டாட்சியர் அலுவலகத்தில் விண்ணப்பிக்கவும். இதில் மறுப்பு இருப்பின் வட்டாட்சியர் அலுவலகத்தை அணுகலாம்.',
    ),
    events: [
      submitted(16),
      clerkForward(15),
      vaoForward(
        10,
        'விண்ணப்பதாரர் இந்த முகவரியில் வசிக்கவில்லை. திருநெல்வேலி டவுனில் மனைவி, மகனுடன் வசித்து ஹார்டுவேர் கடை நடத்துகிறார். இந்த வீட்டில் பெற்றோர் மட்டும் உள்ளனர். கடை வருமானம் மாதம் சுமார் ரூ.25,000.',
        'குடும்ப உறுப்பினர்கள்: மனைவி, மகன்\nவருமான ஆதாரங்கள்: கடை / சுயதொழில்\nகண்டறிந்த ஆண்டு வருமானம்: ரூ.3,00,000 (விண்ணப்பத்தில்: ரூ.60,000)',
      ),
      riReview(6, {
        rec: 'REJECT',
        income: 300000,
        reasons: [
          'கள ஆய்வில் விண்ணப்பதாரர் இந்த முகவரியில் வசிக்கவில்லை எனக் குறிப்பிடப்பட்டுள்ளது.',
          'கள ஆய்வில் கண்ட வருமானம் அறிவித்ததை விட 400% அதிகம். சான்றில் சரிபார்க்கப்பட்ட வருமானம் ரூ.3,00,000 குறிப்பிடலாம்.',
        ],
      }),
      {
        by: 'TAHSILDAR',
        action: 'REJECT',
        from: 'TAHSILDAR_DECISION',
        to: 'REJECTED',
        day: 3,
        hour: 16,
        note: 'விண்ணப்பதாரர் பாளையங்கோட்டை வட்டத்தில் வசிக்கவில்லை; திருநெல்வேலி வட்டத்தில் விண்ணப்பிக்க வேண்டும்.',
        aiSource: 'rules',
        aiSuggestion: letter(
          'ராஜா க.',
          'கீழ்க்கண்ட காரணத்தால் விண்ணப்பம் நிராகரிக்கப்படுகிறது: விண்ணப்பதாரர் பாளையங்கோட்டை வட்டத்தில் வசிக்கவில்லை; திருநெல்வேலி வட்டத்தில் விண்ணப்பிக்க வேண்டும். இதில் மறுப்பு இருப்பின் வட்டாட்சியர் அலுவலகத்தை அணுகலாம்.',
        ),
        finalText: letter(
          'ராஜா க.',
          'கீழ்க்கண்ட காரணத்தால் விண்ணப்பம் நிராகரிக்கப்படுகிறது: தாங்கள் பாளையங்கோட்டை வட்டத்தில் வசிக்கவில்லை என கள ஆய்வில் உறுதியானது; தாங்கள் வசிக்கும் திருநெல்வேலி வட்டாட்சியர் அலுவலகத்தில் விண்ணப்பிக்கவும். இதில் மறுப்பு இருப்பின் வட்டாட்சியர் அலுவலகத்தை அணுகலாம்.',
        ),
      },
    ],
  },
  // Closed: approved; the Tahsildar added a line to the AI letter (the history shows the change).
  {
    nameTa: 'கலைச்செல்வி அ.',
    name: 'Kalaiselvi A',
    parent: 'அருணாசலம்',
    villageTa: 'தருவை',
    villageEn: 'Tharuvai',
    purpose: 'பயிர்க் கடன்',
    incomeType: 'FARMER',
    declared: 70000,
    docs: [...BASE_DOCS, 'LAND_RECORD'],
    status: 'APPROVED',
    submittedDaysAgo: 9,
    fieldNotes: 'கணவர், மகன், மகள். 2 ஏக்கர் நெல் சாகுபடி, ஒரு பசு மாடு. ஆண்டு வருமானம் சுமார் ரூ.75,000.',
    observed: 75000,
    riRecommendation: 'APPROVE',
    riRemarks: 'தேவையான ஆவணங்கள் அனைத்தும் உள்ளன, பெயர் பொருந்துகிறது.\nகள ஆய்வு வருமானம் (ரூ.75,000) அறிவித்ததுடன் ஒத்துப்போகிறது.',
    certified: 75000,
    decidedDaysAgo: 1,
    decisionLetter: letter(
      'கலைச்செல்வி அ.',
      'தங்கள் குடும்பத்தின் ஆண்டு வருமானம் ரூ.75,000 எனச் சரிபார்க்கப்பட்டு வருமானச் சான்றிதழ் வழங்கப்பட்டுள்ளது. இ-சேவை இணையதளத்தில் சான்றிதழைப் பதிவிறக்கம் செய்து, பயிர்க் கடனுக்காக தருவை தொடக்க வேளாண்மைக் கூட்டுறவு வங்கியில் சமர்ப்பிக்கலாம்.',
    ),
    events: [
      submitted(9),
      clerkForward(8),
      vaoForward(
        5,
        'கணவர், மகன், மகள். 2 ஏக்கர் நெல் சாகுபடி, ஒரு பசு மாடு. ஆண்டு வருமானம் சுமார் ரூ.75,000.',
        'குடும்ப உறுப்பினர்கள்: கணவர், மகன், மகள்\nவருமான ஆதாரங்கள்: விவசாயம், கால்நடை / பால்\nகண்டறிந்த ஆண்டு வருமானம்: ரூ.75,000 (விண்ணப்பத்தில்: ரூ.70,000)',
      ),
      riReview(3, {
        rec: 'APPROVE',
        income: 75000,
        reasons: [
          'தேவையான ஆவணங்கள் அனைத்தும் உள்ளன, பெயர் பொருந்துகிறது.',
          'கள ஆய்வு வருமானம் (ரூ.75,000) அறிவித்ததுடன் ஒத்துப்போகிறது.',
        ],
      }),
      {
        by: 'TAHSILDAR',
        action: 'APPROVE',
        from: 'TAHSILDAR_DECISION',
        to: 'APPROVED',
        day: 1,
        hour: 16,
        aiSource: 'rules',
        aiSuggestion: letter(
          'கலைச்செல்வி அ.',
          'தங்கள் குடும்பத்தின் ஆண்டு வருமானம் ரூ.75,000 எனச் சரிபார்க்கப்பட்டு வருமானச் சான்றிதழ் வழங்கப்பட்டுள்ளது. பயிர்க் கடன் நோக்கத்திற்காக இ-சேவை இணையதளத்தில் சான்றிதழைப் பதிவிறக்கம் செய்யலாம்.',
        ),
        finalText: letter(
          'கலைச்செல்வி அ.',
          'தங்கள் குடும்பத்தின் ஆண்டு வருமானம் ரூ.75,000 எனச் சரிபார்க்கப்பட்டு வருமானச் சான்றிதழ் வழங்கப்பட்டுள்ளது. இ-சேவை இணையதளத்தில் சான்றிதழைப் பதிவிறக்கம் செய்து, பயிர்க் கடனுக்காக தருவை தொடக்க வேளாண்மைக் கூட்டுறவு வங்கியில் சமர்ப்பிக்கலாம்.',
        ),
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
    // A returned-then-resubmitted file restarts the 15-day clock on the day the documents came back.
    const dueAt = new Date(
      (a.dueFromDaysAgo !== undefined ? daysAgo(a.dueFromDaysAgo, 12) : submittedAt).getTime() + 15 * DAY,
    )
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
