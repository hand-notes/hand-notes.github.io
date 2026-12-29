import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const facebook = JSON.parse(readFileSync(join(root, 'src/data/bcs-facebook-analysis.json'), 'utf8'))

function slugify(value) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

function makeSlug(nameEn, nameBn, fallback) {
  const fromEn = slugify(nameEn || '')
  if (fromEn) return fromEn
  const fromBn = slugify(nameBn || '')
  if (fromBn) return fromBn
  return fallback
}

const knownResources = {
  'The Preposition': [
    {
      title: 'English grammar hand note: Preposition',
      url: '/notes/english-tense-preposition-0b0c5774',
    },
  ],
}

function subtopic(id, nameBn, nameEn, extra = {}) {
  return {
    id,
    slug: makeSlug(nameEn, nameBn, id),
    nameBn,
    nameEn,
    resources: knownResources[nameEn] || knownResources[nameBn] || [],
    ...extra,
  }
}

const syllabusExtras = {
  bangla: {
    'bangla-language': [
      ['ভাষা ও বাংলা ভাষার রীতি', 'Language and Bangla language style'],
      ['ধ্বনি ও বর্ণ-প্রকরণ', 'Phonetics and letters'],
      ['ধ্বনির উচ্চারণ বিধি', 'Pronunciation rules'],
      ['লিঙ্গ', 'Gender'],
      ['সংখ্যাবাচক শব্দ', 'Numerals'],
      ['পদাশ্রিত নির্দেশক', 'Enclitics'],
      ['অনুসর্গ', 'Postpositions'],
      ['বাক্যের সংজ্ঞা ও গুণ', 'Definition and qualities of a sentence'],
      ['বাক্যের প্রকারভেদ', 'Types of sentences'],
      ['বাক্য ও উক্তির পরিবর্তন', 'Narration change'],
      ['বাচ্য ও বাচ্য পরিবর্তন', 'Voice change'],
      ['যতিচিহ্ন', 'Punctuation'],
      ['শব্দজোড় ও প্রায় সমোচ্চারিত শব্দ', 'Word pairs and near-homophones'],
      ['প্রবাদ-প্রবচন', 'Proverbs'],
    ],
    'bangla-literature': [
      ['চর্যাপদের কবিগণ', 'Poets of Charyapada'],
      ['বৈষ্ণব পদাবলি', 'Vaishnava padavali'],
      ['গীতিকা', 'Gitika'],
      ['মধ্যযুগের গুরুত্বপূর্ণ কবি ও লেখক', 'Important medieval poets and writers'],
    ],
    'adhunik-jug': [
      ['কল্লোল যুগ ও পঞ্চপাণ্ডব কবি', 'Kallol era and the Pancha Pandava poets'],
      ['গদ্যসাহিত্যের বিকাশ: গল্প, উপন্যাস ও নাটক', 'Development of prose: story, novel and drama'],
      ['শরৎচন্দ্র চট্টোপাধ্যায়', 'Sarat Chandra Chattopadhyay'],
      ['মানিক বন্দ্যোপাধ্যায়', 'Manik Bandyopadhyay'],
      ['জহির রায়হান', 'Zahir Raihan'],
      ['হুমায়ূন আহমেদ', 'Humayun Ahmed'],
      ['বাংলা সাহিত্যের নারী লেখক', 'Women writers of Bangla literature'],
      ['পশ্চিমবঙ্গের লেখক', 'Writers of West Bengal'],
      ['উত্তর-আধুনিক ও সমকালীন লেখক', 'Postmodern and contemporary writers'],
    ],
  },
  english: {
    'english-language': [
      ['Interjection', 'Interjection'],
      ['Same Word as Different Parts of Speech', 'Same Word as Different Parts of Speech'],
      ['Interchange of Parts of Speech', 'Interchange of Parts of Speech'],
      ['Proverbs', 'Proverbs'],
      ['Synonym and Antonym', 'Synonym and Antonym'],
      ['Prefix and Suffix', 'Prefix and Suffix'],
      ['One Word Substitution', 'One Word Substitution'],
      ['Narration', 'Narration'],
      ['Degree', 'Degree'],
      ['Subject-Verb Agreement', 'Subject-Verb Agreement'],
      ['Fill in the Blanks', 'Fill in the Blanks'],
      ['Letters and Application', 'Letters and Application'],
      ['Paragraphs and Other Compositions', 'Paragraphs and Other Compositions'],
      ['Translation', 'Translation'],
      ['Tag Questions', 'Tag Questions'],
    ],
    'english-literature': [
      ['Beowulf', 'Beowulf'],
      ['Geoffrey Chaucer', 'Geoffrey Chaucer'],
      ['Jane Austen', 'Jane Austen'],
      ['Oscar Wilde', 'Oscar Wilde'],
      ['George Eliot', 'George Eliot'],
      ['Rudyard Kipling', 'Rudyard Kipling'],
      ['Bertrand Russell', 'Bertrand Russell'],
      ['Virginia Woolf', 'Virginia Woolf'],
      ['Samuel Beckett', 'Samuel Beckett'],
      ['French Literature', 'French Literature'],
      ['American Literature', 'American Literature'],
      ['Russian Literature', 'Russian Literature'],
      ['South Asian Literature', 'South Asian Literature'],
      ['Poetry', 'Poetry'],
      ['Drama', 'Drama'],
      ['Novels and Stories', 'Novels and Stories'],
      ['Characters', 'Characters'],
      ['Titles and Pen Names', 'Titles and Pen Names'],
    ],
  },
}

const subjectMeta = [
  {
    id: 'bangla',
    slug: 'bangla',
    nameBn: 'বাংলা ভাষা ও সাহিত্য',
    nameEn: 'Bangla Language and Literature',
    marks: 30,
    language: 'bn',
    facebookName: 'বাংলা ভাষা ও সাহিত্য',
    topics: [
      { id: 'bangla-language', slug: 'bangla-language', nameBn: 'বাংলা ভাষা', nameEn: 'Bangla Language', marks: 15, facebookSection: 'বাংলা ভাষা' },
      { id: 'bangla-literature', slug: 'bangla-literature', nameBn: 'বাংলা সাহিত্য', nameEn: 'Bangla Literature', marks: 8, facebookSection: 'বাংলা সাহিত্য' },
      { id: 'adhunik-jug', slug: 'adhunik-jug', nameBn: 'আধুনিক যুগ', nameEn: 'Modern period', marks: 7, facebookSection: 'আধুনিক যুগ' },
    ],
  },
  {
    id: 'english',
    slug: 'english',
    nameBn: 'ইংরেজি ভাষা ও সাহিত্য',
    nameEn: 'English Language and Literature',
    marks: 30,
    language: 'en',
    facebookName: 'ইংরেজি ভাষা ও সাহিত্য',
    topics: [
      { id: 'english-language', slug: 'english-language', nameBn: 'English Language', nameEn: 'English Language', marks: 15, facebookSection: 'English Language' },
      { id: 'english-literature', slug: 'english-literature', nameBn: 'English Literature', nameEn: 'English Literature', marks: 15, facebookSection: 'English Literature' },
    ],
  },
  {
    id: 'bangladesh-affairs',
    slug: 'bangladesh-affairs',
    nameBn: 'বাংলাদেশ বিষয়াবলি',
    nameEn: 'Bangladesh Affairs',
    marks: 25,
    language: 'bn',
    facebookName: 'বাংলাদেশ বিষয়াবলি',
    topics: [
      { id: 'bd-history', slug: 'history-and-national-issues', nameBn: 'ইতিহাস ও জাতীয় বিষয়', nameEn: 'History and national issues', facebookTopics: [0, 1, 2, 3, 4, 5, 6, 7] },
      { id: 'bd-agri', slug: 'agriculture', nameBn: 'কৃষিজ সম্পদ', nameEn: 'Agricultural resources', facebookTopics: [8] },
      { id: 'bd-demo', slug: 'demography', nameBn: 'জনমিতি', nameEn: 'Demography', facebookTopics: [9, 10] },
      { id: 'bd-economy', slug: 'economy', nameBn: 'অর্থনীতি', nameEn: 'Economy', facebookTopics: [11, 12, 13, 14] },
      { id: 'bd-industry', slug: 'industry-and-trade', nameBn: 'শিল্প ও বাণিজ্য', nameEn: 'Industry and trade', facebookTopics: [15, 16, 17, 18, 19] },
      { id: 'bd-constitution', slug: 'constitution', nameBn: 'সংবিধান', nameEn: 'Constitution', facebookTopics: [20] },
      { id: 'bd-politics', slug: 'politics', nameBn: 'রাজনীতি', nameEn: 'Politics', facebookTopics: [21, 22, 23] },
      { id: 'bd-government', slug: 'government', nameBn: 'সরকার ও প্রশাসন', nameEn: 'Government and administration', facebookTopics: [24, 25, 26, 27] },
      { id: 'bd-achievements', slug: 'achievements', nameBn: 'জাতীয় অর্জন ও বিবিধ', nameEn: 'National achievements and miscellaneous', facebookTopics: [28, 29] },
    ],
    extraSubtopics: [
      ['শিক্ষা ও শিক্ষাব্যবস্থা', 'Education system'],
      ['ভাষা আন্দোলন ও মুক্তিযুদ্ধের গান ও চলচ্চিত্র', 'Language Movement and Liberation War songs and films'],
      ['অর্থনৈতিক সমীক্ষা', 'Economic survey'],
      ['বাজেট', 'Budget'],
      ['জাতীয় পুরস্কার, পদক ও খেলাধুলা', 'National awards, medals and sports'],
      ['বাংলাদেশের সাম্প্রতিক বিষয়াবলি', 'Current affairs of Bangladesh'],
    ],
  },
  {
    id: 'international-affairs',
    slug: 'international-affairs',
    nameBn: 'আন্তর্জাতিক বিষয়াবলি',
    nameEn: 'International Affairs',
    marks: 25,
    language: 'bn',
    facebookName: 'আন্তর্জাতিক বিষয়াবলি',
    topics: [
      { id: 'intl-history', slug: 'world-history-and-geopolitics', nameBn: 'বিশ্ব ইতিহাস ও ভূরাজনীতি', nameEn: 'World history and geopolitics', facebookTopics: [0, 1] },
      { id: 'intl-security', slug: 'security-and-power', nameBn: 'নিরাপত্তা ও ক্ষমতা সম্পর্ক', nameEn: 'Security and power relations', facebookTopics: [2] },
      { id: 'intl-environment', slug: 'environment-and-diplomacy', nameBn: 'পরিবেশগত ইস্যু ও কূটনীতি', nameEn: 'Environmental issues and diplomacy', facebookTopics: [3] },
      { id: 'intl-orgs', slug: 'organizations', nameBn: 'সংগঠন ও অর্থনৈতিক প্রতিষ্ঠান', nameEn: 'Organizations and economic institutions', facebookTopics: [4, 5, 6] },
      { id: 'intl-current', slug: 'treaties-and-current', nameBn: 'চুক্তি, সূচক ও সাম্প্রতিক', nameEn: 'Treaties, indices and current affairs', facebookTopics: [7, 8] },
    ],
    extraSubtopics: [
      ['মহাদেশ, দেশ, রাজধানী, মুদ্রা ও স্থান', 'Continents, countries, capitals, currencies and places'],
      ['যুদ্ধ ও বিপ্লব', 'Wars and revolutions'],
      ['ঐতিহাসিক ব্যক্তিত্ব ও ধর্মের ইতিহাস', 'Historical figures and history of religion'],
      ['আন্তর্জাতিক পুরস্কার ও খেলাধুলা', 'International awards and sports'],
      ['সংক্ষিপ্ত রূপ ও পূর্ণরূপ', 'Abbreviations and full forms'],
      ['বিশ্ব ঐতিহ্য', 'World heritage'],
    ],
  },
  {
    id: 'geography',
    slug: 'geography',
    nameBn: 'ভূগোল, পরিবেশ ও দুর্যোগ ব্যবস্থাপনা',
    nameEn: 'Geography, Environment and Disaster Management',
    marks: 10,
    language: 'bn',
    facebookName: 'ভূগোল (বাংলাদেশ ও বিশ্ব), পরিবেশ ও দুর্যোগ ব্যবস্থাপনা',
    topics: [
      { id: 'geo-location', slug: 'location-and-geopolitics', nameBn: 'অবস্থান ও ভূরাজনীতি', nameEn: 'Location and geopolitics', facebookTopics: [0] },
      { id: 'geo-physical', slug: 'physical-environment', nameBn: 'ভূ-প্রকৃতি ও সম্পদ', nameEn: 'Physical environment and resources', facebookTopics: [1] },
      { id: 'geo-environment', slug: 'environment-and-climate', nameBn: 'পরিবেশ ও জলবায়ু', nameEn: 'Environment and climate', facebookTopics: [2, 3] },
      { id: 'geo-disaster', slug: 'disaster-management', nameBn: 'দুর্যোগ ব্যবস্থাপনা', nameEn: 'Disaster management', facebookTopics: [4, 5, 6] },
    ],
    extraSubtopics: [
      ['বৃহত্তম, ক্ষুদ্রতম, উচ্চতম ও গভীরতম', 'Largest, smallest, highest and deepest'],
      ['নদী, হ্রদ, সাগর ও মহাসাগর', 'Rivers, lakes, seas and oceans'],
      ['প্রণালী, সীমারেখা ও অন্যান্য', 'Straits, boundaries and other geography'],
    ],
  },
  {
    id: 'general-science',
    slug: 'general-science',
    nameBn: 'সাধারণ বিজ্ঞান',
    nameEn: 'General Science',
    marks: 15,
    language: 'bn',
    facebookName: 'সাধারণ বিজ্ঞান',
    topics: [
      { id: 'physical-science', slug: 'physical-science', nameBn: 'ভৌতবিজ্ঞান', nameEn: 'Physical science', marks: 5, facebookSection: 'ভৌতবিজ্ঞান' },
      { id: 'biology', slug: 'biology', nameBn: 'জীববিজ্ঞান', nameEn: 'Biology', marks: 5, facebookSection: 'জীববিজ্ঞান' },
      { id: 'modern-science', slug: 'modern-science', nameBn: 'আধুনিক বিজ্ঞান', nameEn: 'Modern science', marks: 5, facebookSection: 'আধুনিক বিজ্ঞান' },
    ],
  },
  {
    id: 'ict',
    slug: 'ict',
    nameBn: 'কম্পিউটার ও তথ্যপ্রযুক্তি',
    nameEn: 'Computer and Information Technology',
    marks: 15,
    language: 'bn',
    facebookName: 'কম্পিউটার ও তথ্যপ্রযুক্তি',
    topics: [
      { id: 'computer', slug: 'computer', nameBn: 'কম্পিউটার', nameEn: 'Computer', facebookTopics: [0, 1, 2, 3, 4, 6, 11] },
      { id: 'ict-comm', slug: 'information-and-communication', nameBn: 'তথ্য ও যোগাযোগ প্রযুক্তি', nameEn: 'Information and communication technology', facebookTopics: [5, 7, 8, 9, 10, 12, 13, 14, 15] },
    ],
    extraSubtopics: [
      ['সংখ্যা পদ্ধতি ও লজিক গেট', 'Number systems and logic gates'],
      ['শর্টকাট কমান্ড', 'Shortcut commands'],
      ['সোশ্যাল মিডিয়া ও প্রযুক্তি প্রতিষ্ঠান', 'Social media and technology companies'],
      ['রোবটিক্স', 'Robotics'],
      ['মেশিন লার্নিং', 'Machine learning'],
      ['ব্লকচেইন ও ক্রিপ্টোকারেন্সি', 'Blockchain and cryptocurrency'],
      ['ইন্টারনেট অব থিংস (IoT)', 'Internet of Things'],
      ['ই-গভর্ন্যান্স ও ডিজিটাল বাংলাদেশ', 'E-governance and Digital Bangladesh'],
      ['ওয়েব ডিজাইন ও HTML', 'Web design and HTML'],
    ],
  },
  {
    id: 'math',
    slug: 'mathematical-reasoning',
    nameBn: 'গাণিতিক যুক্তি',
    nameEn: 'Mathematical Reasoning',
    marks: 20,
    language: 'bn',
    facebookName: 'গাণিতিক যুক্তি',
    topics: [
      { id: 'arithmetic', slug: 'arithmetic', nameBn: 'পাটিগণিত', nameEn: 'Arithmetic', facebookTopics: [0, 1, 2, 3, 4, 5, 22] },
      { id: 'algebra', slug: 'algebra', nameBn: 'বীজগণিত', nameEn: 'Algebra', facebookTopics: [6, 7, 8, 9, 10, 11, 16, 17, 18, 19, 20, 21] },
      { id: 'geometry', slug: 'geometry', nameBn: 'জ্যামিতি', nameEn: 'Geometry', facebookTopics: [12, 13, 14, 15, 23, 24] },
    ],
    extraSubtopics: [
      ['গড়, ভগ্নাংশ', 'Average and fractions'],
      ['ঐকিক নিয়ম', 'Unitary method'],
      ['বয়স ও পরিমাপের সমস্যা', 'Age and measurement problems'],
      ['সময়, দূরত্ব ও গতিবেগ', 'Time, distance and speed'],
      ['কাজ, নল ও চৌবাচ্চা', 'Work, pipes and cisterns'],
      ['সমানুপাত ও অংশীদারি', 'Proportion and partnership'],
      ['ফাংশন ও ভেনচিত্র', 'Functions and Venn diagrams'],
      ['পিথাগোরাসের উপপাদ্য ও বহুভুজ', 'Pythagoras theorem and polygons'],
    ],
  },
  {
    id: 'mental-ability',
    slug: 'mental-ability',
    nameBn: 'মানসিক দক্ষতা',
    nameEn: 'Mental Ability',
    marks: 15,
    language: 'bn',
    facebookName: 'মানসিক দক্ষতা',
    topics: [
      { id: 'verbal', slug: 'verbal-reasoning', nameBn: 'ভাষাগত যৌক্তিক বিচার', nameEn: 'Verbal reasoning', facebookTopics: [0, 1, 2, 3, 4, 5, 6, 8] },
      { id: 'decision', slug: 'decision-and-problem-solving', nameBn: 'সিদ্ধান্ত ও সমস্যা সমাধান', nameEn: 'Decision making and problem solving', facebookTopics: [7] },
    ],
    extraSubtopics: [
      ['সমস্যা সমাধান (Problem Solving)', 'Problem Solving'],
      ['বানান ও ভাষা (Spelling and Language)', 'Spelling and Language'],
      ['যান্ত্রিক দক্ষতা (Mechanical Reasoning)', 'Mechanical Reasoning'],
      ['স্থানিক সম্পর্ক (Space Relation)', 'Space Relation'],
      ['সংখ্যাগত ক্ষমতা (Numerical Ability)', 'Numerical Ability'],
      ['বিমূর্ত যুক্তি (Abstract Reasoning)', 'Abstract Reasoning'],
    ],
  },
  {
    id: 'ethics',
    slug: 'ethics-values-good-governance',
    nameBn: 'নৈতিকতা, মূল্যবোধ ও সুশাসন',
    nameEn: 'Ethics, Values and Good Governance',
    marks: 15,
    language: 'bn',
    sourceNote: '',
    topics: [
      {
        id: 'ethics-core',
        slug: 'ethics-values-governance',
        nameBn: 'নৈতিকতা, মূল্যবোধ ও সুশাসন',
        nameEn: 'Ethics, values and good governance',
        subtopics: [
          ['নৈতিকতা', 'Ethics'],
          ['মূল্যবোধ', 'Values'],
          ['সুশাসন', 'Good governance'],
          ['মূল্যবোধ ও সুশাসনের পারস্পরিক সম্পর্ক', 'Relation between values and good governance'],
          ['ব্যক্তি ও জাতীয় জীবনে গুরুত্ব', 'Importance in personal and national life'],
          ['জাতীয় উন্নয়নে প্রভাব', 'Impact on national development'],
          ['সমাজে মূল্যবোধ ও সুশাসন প্রতিষ্ঠার কৌশল', 'How to establish values and good governance'],
          ['অনুপস্থিতির কুফল', 'Costs of their absence'],
          ['নৈতিকতা ও সুশাসনের বই ও লেখক', 'Books and writers on ethics and governance'],
          ['নৈতিকতা ও সুশাসন: বিবিধ', 'Ethics and governance: miscellaneous'],
        ],
      },
    ],
  },
]

function facebookSubject(name) {
  return facebook.subjects.find((item) => item.nameBn === name)
}

function facebookSection(subject, sectionName) {
  return subject?.sections.find((item) => item.nameBn === sectionName)
}

const englishNames = {
  'ভাষা, ব্যাকরণ, ধ্বনি': 'Language, grammar and phonetics',
  বর্ণ: 'Letters',
  'শব্দ, শব্দতত্ত্ব': 'Words and morphology',
  সন্ধি: 'Sandhi',
  'প্রত্যয়, ধাতু': 'Suffix and root',
  পদ: 'Parts of speech',
  সমাস: 'Compound words',
  বাক্য: 'Sentence',
  'বানান ও বাক্যশুদ্ধি': 'Spelling and sentence correction',
  'প্রয়োগ-অপপ্রয়োগ': 'Usage and misuse',
  পরিভাষা: 'Terminology',
  'সমার্থক শব্দ': 'Synonyms',
  'বিপরীতার্থক শব্দ': 'Antonyms',
  'কারক ও বিভক্তি': 'Case and inflection',
  বাগধারা: 'Idioms',
  'এক কথায় প্রকাশ': 'One-word substitution',
  উপসর্গ: 'Prefix',
  অন্যান্য: 'Other topics',
  'বাংলা ভাষার উদ্ভব ও ক্রমবিকাশ': 'Origin and development of Bangla',
  অভিধান: 'Dictionary',
  ছন্দ: 'Metre',
  অলংকার: 'Figures of speech',
  'ধ্বনির পরিবর্তন': 'Sound change',
  'দ্বিরুক্ত শব্দ': 'Reduplicated words',
  বিসিএস: 'BCS',
  বচন: 'Number',
  'ণত্ব-ষত্ব বিধান': 'Na-twa and Sha-twa rules',
  'ক্রিয়ার কাল': 'Verb tense',
  উক্তি: 'Speech',
  নাচ: 'Dance',
  'প্রাচীন যুগ (চর্যাপদ)': 'Ancient period (Charyapada)',
  মধ্যযুগ: 'Medieval period',
  'শ্রীকৃষ্ণকীর্তন কাব্য': 'Srikrishna Kirtan',
  'বৈষ্ণব সাহিত্য': 'Vaishnava literature',
  'জীবনী সাহিত্য': 'Biographical literature',
  'মঙ্গল কাব্য': 'Mangal Kavya',
  'রোমান্টিক প্রণয়োপাখ্যান': 'Romantic narrative poems',
  আরাকান: 'Arakan literature',
  'রাজসভার বাংলা সাহিত্য': 'Bangla literature in royal courts',
  'পুথি ও লোকসাহিত্য': 'Puthi and folk literature',
  'অনুবাদ সাহিত্য': 'Translated literature',
  কবিগান: 'Kobi gaan',
  'পাঁচালি গান': 'Panchali songs',
  'চারনকবি মুকুন্দদাস': 'Charan kabi Mukunda Das',
  'অঙ্গনামা/যুদ্ধকাব্য': 'War poetry',
  'ফোর্ট উইলিয়াম কলেজ': 'Fort William College',
  ঈশ্বরচন্দ্র: 'Ishwar Chandra',
  'মুসলিম সাহিত্য সমাজ': 'Muslim Sahitya Samaj',
  'রবীন্দ্রনাথ ঠাকুর': 'Rabindranath Tagore',
  'প্যারীচাঁদ মিত্র': 'Pyarichand Mitra',
  'ঈশ্বরচন্দ্র বিদ্যাসাগর': 'Ishwar Chandra Vidyasagar',
  'মাইকেল মধুসূদন দত্ত': 'Michael Madhusudan Dutt',
  'বঙ্কিমচন্দ্র চট্টোপাধ্যায়': 'Bankim Chandra Chattopadhyay',
  'দীনবন্ধু মিত্র': 'Dinabandhu Mitra',
  'সৈয়দ শামসুল হক': 'Syed Shamsul Haq',
  'আখতারুজ্জামান ইলিয়াস': 'Akhtaruzzaman Elias',
  'আবুল ফজল': 'Abul Fazal',
  'কাজী নজরুল ইসলাম': 'Kazi Nazrul Islam',
  'ফররুখ আহমদ': 'Farrukh Ahmad',
  'আহমদ শরীফ': 'Ahmed Sharif',
  'সৈয়দ ওয়ালীউল্লাহ': 'Syed Waliullah',
  'মুনীর চৌধুরী': 'Munier Chowdhury',
  'শামসুর রাহমান': 'Shamsur Rahman',
  'মীর মশাররফ হোসেন': 'Mir Mosharraf Hossain',
  'প্রমথ চৌধুরী': 'Pramatha Chaudhuri',
  'রোকেয়া সাখাওয়াত হোসেন': 'Roquia Sakhawat Hossain',
  'ইসমাইল হোসেন সিরাজী': 'Ismail Hossain Siraji',
  'হরপ্রসাদ শাস্ত্রী': 'Haraprasad Shastri',
  'ড. মুহম্মদ শহীদুল্লাহ': 'Dr Muhammad Shahidullah',
  'স্বর্ণকুমারী দেবী': 'Swarnakumari Devi',
  'আবুল মনসুর আহমদ': 'Abul Mansur Ahmad',
  'জীবনানন্দ দাশ': 'Jibanananda Das',
  জসীমউদ্দীন: 'Jasimuddin',
  'শওকত ওসমান': 'Shawkat Osman',
  'বিভূতিভূষণ বন্দ্যোপাধ্যায়': 'Bibhutibhushan Bandyopadhyay',
  'তারাশঙ্কর বন্দ্যোপাধ্যায়': 'Tarashankar Bandyopadhyay',
  'হুমায়ুন আজাদ': 'Humayun Azad',
  'সেলিনা হোসেন': 'Selina Hossain',
  'মোতাহার হোসেন চৌধুরী': 'Motahar Hossain Chowdhury',
  'সুনীল গঙ্গোপাধ্যায়': 'Sunil Gangopadhyay',
  'পত্র-পত্রিকা': 'Journals and magazines',
  'ভাষা ও সাহিত্য বিষয়ক প্রশ্ন': 'Questions on language and literature',
  'নাটক, উপন্যাস, প্রবন্ধ, কাব্য, ভ্রমণকাহিনী': 'Drama, novel, essay, poetry and travelogue',
  'ভাষা আন্দোলন, মুক্তিযুদ্ধ বিষয়ক সাহিত্য': 'Language Movement and Liberation War literature',
  'বিভিন্ন সাহিত্যের চরিত্র': 'Literary characters',
  'ছদ্মনাম, উপাধি': 'Pen names and titles',
  'উক্তি, চরণ, লাইন': 'Quotations, lines and verses',
  যুগসন্ধিক্ষণ: 'Transitional period',
  যুগবিভাগ: 'Period division',
  'রাজা রামমোহন রায়': 'Raja Rammohan Roy',
  কায়কোবাদ: 'Kaykobad',
  'নজরুল রহমান সাহিত্যরত্ন': 'Nazrul Rahman Sahityaratna',
  'বিষ্ণু দে': 'Bishnu Dey',
  'মুহম্মদ আব্দুল হাই': 'Muhammad Abdul Hai',
  'আলাউদ্দিন আল আজাদ': 'Alauddin Al Azad',
  'আবু জাফর ওবায়দুল্লাহ': 'Abu Jafar Obaidullah',
  'হাসান আজিজুল হক': 'Hasan Azizul Huq',
  'নির্মলেন্দু গুণ': 'Nirmalendu Goon',
  'সৈয়দ মুস্তফা সিরাজ': 'Syed Mustafa Siraj',
  'তারেক মাসুদ': 'Tareque Masud',
  'শেষ ফজলল করিম': 'Sheikh Fazlul Karim',
  'এম ওয়াজেদ আলী': 'M Wazed Ali',
  'কামিনী রায়': 'Kamini Roy',
  'বিনয় ঘোষ': 'Binoy Ghosh',
  'শঙ্খ ঘোষ': 'Shankha Ghosh',
  'বাউল গান': 'Baul songs',
  'প্রাচীনকাল হতে সমসাময়িক ইতিহাস-কৃষ্টি-সংস্কৃতি': 'History, culture and civilization from ancient times',
  'ভাষা আন্দোলন': 'Language Movement',
  '১৯৫৪ সালের নির্বাচন': '1954 election',
  'ছয়-দফা আন্দোলন ১৯৬৬': 'Six-Point Movement 1966',
  'গণঅভ্যুত্থান ১৯৬৮-৬৯': 'Mass uprising 1968-69',
  '১৯৭০ সালের নির্বাচন': '1970 election',
  'অসহযোগ আন্দোলন ১৯৭১': 'Non-cooperation movement 1971',
  'বাংলাদেশের মুক্তিযুদ্ধ ও জাতীয় ইতিহাস': 'Liberation War and national history',
  'বাংলাদেশের কৃষিজ সম্পদ': 'Agricultural resources of Bangladesh',
  'বাংলাদেশের জনসংখ্যা, আদমশুমারি': 'Population and census',
  'জাতি, গোষ্ঠী ও উপজাতি সংক্রান্ত বিষয়াদি': 'Nations, communities and ethnic groups',
  'উন্নয়ন পরিকল্পনা, প্রেক্ষিত ও পঞ্চবার্ষিকী': 'Development planning and five-year plans',
  'জাতীয় আয়-ব্যয়': 'National income and expenditure',
  'রাজস্ব নীতি ও বার্ষিক উন্নয়ন কর্মসূচি': 'Fiscal policy and ADP',
  'দারিদ্র্য বিমোচন': 'Poverty alleviation',
  'বাংলাদেশের শিল্প ও বাণিজ্য': 'Industry and trade of Bangladesh',
  'শিল্প উৎপাদন': 'Industrial production',
  'পণ্য আমদানি ও রপ্তানিকরণ': 'Import and export',
  'গার্মেন্টস শিল্প ও এর সার্বিক ব্যবস্থাপনা': 'Garments industry and management',
  'ব্যাংক-বীমা ব্যবস্থাপনা': 'Banking and insurance',
  'বাংলাদেশের সংবিধান': 'Constitution of Bangladesh',
  'রাজনৈতিক দলসমূহ': 'Political parties',
  'ক্ষমতাসীন ও বিরোধী দল': 'Ruling and opposition parties',
  'সুশীল সমাজ ও চাপসৃষ্টিকারী গোষ্ঠীসমূহ': 'Civil society and pressure groups',
  'বাংলাদেশের সরকার ব্যবস্থা': 'Government system of Bangladesh',
  'আইন-শৃঙ্খলা ও বিচার বিভাগসমূহ': 'Law and order and the judiciary',
  'আইন প্রণয়ন নীতি নির্ধারণ': 'Law making and policy',
  'জাতীয় ও স্থানীয় প্রশাসনিক ব্যবস্থাপনা': 'National and local administration',
  'বাংলাদেশের জাতীয় অর্জন ও নিদর্শন': 'National achievements and symbols',
  বিবিধ: 'Miscellaneous',
  'বৈশ্বিক ইতিহাস': 'World history',
  'আঞ্চলিক ও আন্তর্জাতিক ব্যবস্থা': 'Regional and international systems',
  'আন্তর্জাতিক নিরাপত্তা ও আন্তঃরাষ্ট্রীয় ক্ষমতা': 'International security and interstate power',
  'আন্তর্জাতিক পরিবেশগত ইস্যু ও কূটনীতি': 'International environmental issues and diplomacy',
  'জাতিসংঘ ও এর অঙ্গসংগঠনসমূহ': 'United Nations and its organs',
  'আন্তর্জাতিক সংগঠনসমূহ': 'International organizations',
  'বৈশ্বিক অর্থনৈতিক প্রতিষ্ঠানাদি': 'Global economic institutions',
  'চুক্তি, সনদ, সম্মেলন ও সূচক': 'Treaties, charters, conferences and indices',
  'সাম্প্রতিক ও অন্যান্য': 'Current and miscellaneous',
  'বাংলাদেশ ও আন্তর্জাতিক ভৌগোলিক অবস্থান ও ভূ-রাজনীতি': 'Geographic location and geopolitics',
  'ভূ-প্রকৃতি ও প্রাকৃতিক সম্পদের বণ্টন': 'Landforms and distribution of natural resources',
  'বাংলাদেশের পরিবেশ: প্রকৃতি ও প্রধান চ্যালেঞ্জসমূহ': 'Environment of Bangladesh and major challenges',
  'বাংলাদেশ ও বৈশ্বিক পরিবেশ পরিবর্তন: আবহাওয়া': 'Climate and environmental change',
  'প্রাকৃতিক দুর্যোগ ও ব্যবস্থাপনা: দুর্যোগ, পূর্বাভাস, প্রস্তুতি ও ব্যবস্থাপনা চক্র, দুর্যোগ-পরবর্তী পদক্ষেপ ও অন্যান্য':
    'Natural disasters, forecast, preparedness and recovery',
  'প্রাকৃতিক দুর্যোগ ও ব্যবস্থাপনা': 'Natural disaster management',
  'ভৌত পরিমাপ': 'Physical measurement',
  কার্বলিক: 'Carbolic / carbon-related',
  'এসিড, ক্ষার ও লবণ': 'Acid, alkali and salt',
  'ভৌত রাশি এবং এর পরিমাপ': 'Physical quantities and measurement',
  'চৌম্বক, তড়িৎ, চৌম্বক': 'Magnetism and electricity',
  'আলো-প্রকৃতি ও আলোর যন্ত্রপাতি': 'Light and optical instruments',
  'শক্তির উৎস ও ব্যবহার': 'Sources and uses of energy',
  'তরঙ্গ এবং শব্দ': 'Waves and sound',
  'তাপ ও তাপগতিবিদ্যা': 'Heat and thermodynamics',
  'আধুনিক পদার্থবিজ্ঞান': 'Modern physics',
  'স্থির এবং গতিশীল তড়িৎ': 'Static and current electricity',
  'রাসায়নিক পদার্থ': 'Chemical substances',
  'অধাতব পদার্থ': 'Non-metals',
  'টিস্যু, কোষ': 'Tissue and cell',
  জীববৈচিত্র্য: 'Biodiversity',
  'ভাইরাস, ব্যাকটেরিয়া': 'Virus and bacteria',
  প্রাণীজগৎ: 'Animal kingdom',
  'রক্ত ও রক্ত সঞ্চালন, রক্তচাপ': 'Blood, circulation and blood pressure',
  'হৃদপিণ্ড এবং হৃদরোগ': 'Heart and heart disease',
  'স্নায়ু এবং স্নায়ুরোগ': 'Nerves and nervous disease',
  'খাদ্য ও পুষ্টি, ভিটামিন': 'Food, nutrition and vitamins',
  উদ্ভিদজগৎ: 'Plant kingdom',
  'জীববিজ্ঞান পরিচিতি': 'Introduction to biology',
  'জীববিজ্ঞানের শাখা': 'Branches of biology',
  জীবনচক্র: 'Life cycle',
  'টেকটোনিক প্লেট, সাইক্লোন, সুনামি': 'Tectonic plates, cyclone and tsunami',
  'রোগের কারণ ও প্রতিকার': 'Causes and prevention of disease',
  'গ্রিন হাউস গ্যাস': 'Greenhouse gases',
  আবহাওয়া: 'Weather',
  'পৃথিবী সৃষ্টির ইতিহাস': "History of Earth's origin",
  বারিমণ্ডল: 'Hydrosphere',
  'মা ও শিশু স্বাস্থ্য': 'Maternal and child health',
  বায়ুমণ্ডল: 'Atmosphere',
  'এপিকা, লচার': 'EPICA and related science',
  'কম্পিউটার পরিচিতি, ভৌত কাঠামো': 'Computer introduction and physical structure',
  'কম্পিউটারের ইতিহাস': 'History of computers',
  'অপারেটিং সিস্টেম': 'Operating system',
  'কম্পিউটার অভ্যন্তরীণ গঠন: সিপিইউ, এএলইউ, হার্ড ডিস্ক': 'Internal computer structure: CPU, ALU, hard disk',
  'কম্পিউটার প্রোগ্রামিং': 'Computer programming',
  'কম্পিউটার নেটওয়ার্ক': 'Computer network',
  'কম্পিউটার ভাইরাস': 'Computer virus',
  ইন্টারনেট: 'Internet',
  স্মার্টফোন: 'Smartphone',
  'ইন্টারনেট নিরাপত্তা': 'Internet security',
  'কমিউনিকেশন মাধ্যম': 'Communication media',
  'ডাটাবেজ ম্যানেজমেন্ট': 'Database management',
  'সাইবার নিরাপত্তা': 'Cyber security',
  ক্লাউড: 'Cloud',
  'কৃত্রিম বুদ্ধিমত্তা': 'Artificial intelligence',
  'বাস্তব সংখ্যা': 'Real numbers',
  'ল.সা.গু ও গ.সা.গু.': 'LCM and GCD',
  শতকরা: 'Percentage',
  'সরল ও যৌগিক মুনাফা': 'Simple and compound interest',
  'লাভ-ক্ষতি': 'Profit and loss',
  অনুপাত: 'Ratio',
  'বীজগাণিতিক সূত্রাবলি': 'Algebraic formulae',
  'বহুপদী উৎপাদক': 'Polynomial factorization',
  'সরল ও দ্বিঘাত সমীকরণ': 'Linear and quadratic equations',
  'সরল ও দ্বিঘাত অসমতা': 'Linear and quadratic inequalities',
  'সূচক ও লগারিদম': 'Indices and logarithms',
  'সমান্তর ও গুণোত্তর অনুক্রম': 'Arithmetic and geometric sequences',
  'রেখা, কোণ ও ত্রিভুজ': 'Lines, angles and triangles',
  চতুর্ভুজ: 'Quadrilaterals',
  বৃত্ত: 'Circle',
  'পরিমিতি: সরলক্ষেত্র ও ঘনবস্তু': 'Mensuration',
  সেট: 'Set',
  বিন্যাস: 'Permutation',
  সমাবেশ: 'Combination',
  পরিসংখ্যান: 'Statistics',
  সম্ভাবনা: 'Probability',
  'পরিসংখ্যান ও সম্ভাবনা': 'Statistics and probability',
  'অজানা সংখ্যা': 'Unknown numbers',
  ত্রিকোণমিতি: 'Trigonometry',
  'ভাষাগত যৌক্তিক বিচার': 'Verbal reasoning',
  'কোডিং ডিকোডিং': 'Coding decoding',
  'ছোট বড় নির্ধারণ': 'Small and large determination',
  'রক্তের সম্পর্ক নির্ধারণ': 'Blood relation',
  'সাদৃশ্য (Analogy)': 'Analogy',
  'শূন্যস্থান পূরণ করা': 'Fill in the blank',
  'অসঙ্গতি বা ভিন্নতা বিচার': 'Odd one out',
  'সিদ্ধান্ত গ্রহণ সামর্থ্য': 'Decision making',
  বর্ণক্রম: 'Alphabetical order',
}

function topicName(topic) {
  if (typeof topic === 'string') {
    return { nameBn: topic, nameEn: englishNames[topic] || topic }
  }
  const nameBn = topic.nameBn || topic.nameEn
  const nameEn = topic.nameEn || englishNames[nameBn] || nameBn
  return {
    nameBn,
    nameEn,
    appearedIn: topic.appearedIn,
  }
}

function uniqueSlug(base, used) {
  let slug = base || 'topic'
  let i = 2
  while (used.has(slug)) {
    slug = `${base}-${i}`
    i += 1
  }
  used.add(slug)
  return slug
}

const subjects = subjectMeta.map((meta, subjectIndex) => {
  const fb = facebookSubject(meta.facebookName)
  const usedTopicSlugs = new Set()
  const topics = meta.topics.map((topicMeta, topicIndex) => {
    const usedSubSlugs = new Set()
    const subtopics = []

    if (topicMeta.subtopics) {
      topicMeta.subtopics.forEach(([nameBn, nameEn], index) => {
        const id = `${topicMeta.id}-${index + 1}`
        subtopics.push(
          subtopic(id, nameBn, nameEn, {
            slug: uniqueSlug(makeSlug(nameEn, nameBn, id), usedSubSlugs),
            source: 'syllabus',
          }),
        )
      })
    } else if (topicMeta.facebookSection) {
      const section = facebookSection(fb, topicMeta.facebookSection)
      ;(section?.topics || []).forEach((topic, index) => {
        const parsed = topicName(topic)
        const id = `${topicMeta.id}-fb-${index + 1}`
        subtopics.push(
          subtopic(id, parsed.nameBn, parsed.nameEn, {
            slug: uniqueSlug(makeSlug(parsed.nameEn, parsed.nameBn, id), usedSubSlugs),
            source: 'facebook',
            appearedIn: parsed.appearedIn,
          }),
        )
      })
      ;(section?.otherTopics || []).forEach((topic, index) => {
        const id = `${topicMeta.id}-other-${index + 1}`
        subtopics.push(
          subtopic(id, topic.nameBn, englishNames[topic.nameBn] || topic.nameBn, {
            slug: uniqueSlug(makeSlug('', topic.nameBn, id), usedSubSlugs),
            source: 'facebook',
            appearedIn: topic.appearedIn,
          }),
        )
      })
    } else if (topicMeta.facebookTopics) {
      const section = fb?.sections[0]
      topicMeta.facebookTopics.forEach((topicIndex) => {
        const parsed = topicName(section.topics[topicIndex])
        const id = `${topicMeta.id}-fb-${topicIndex + 1}`
        subtopics.push(
          subtopic(id, parsed.nameBn, parsed.nameEn, {
            slug: uniqueSlug(makeSlug(parsed.nameEn, parsed.nameBn, id), usedSubSlugs),
            source: 'facebook',
          }),
        )
      })
    }

    const extras = syllabusExtras[meta.id]?.[topicMeta.id] || []
    extras.forEach(([nameBn, nameEn], index) => {
      const already = subtopics.some((item) => item.nameBn === nameBn || item.nameEn === nameEn)
      if (already) return
      const id = `${topicMeta.id}-syl-${index + 1}`
      subtopics.push(
        subtopic(id, nameBn, nameEn, {
          slug: uniqueSlug(makeSlug(nameEn, nameBn, id), usedSubSlugs),
          source: 'syllabus',
        }),
      )
    })

    return {
      id: topicMeta.id,
      slug: uniqueSlug(topicMeta.slug, usedTopicSlugs),
      nameBn: topicMeta.nameBn,
      nameEn: topicMeta.nameEn,
      marks: topicMeta.marks,
      subtopics,
    }
  })

  if (meta.extraSubtopics?.length) {
    const usedSubSlugs = new Set()
    topics.push({
      id: `${meta.id}-syllabus-extra`,
      slug: uniqueSlug('syllabus-extra', usedTopicSlugs),
      nameBn: 'সিলেবাসের অতিরিক্ত টপিক',
      nameEn: 'Additional syllabus topics',
      subtopics: meta.extraSubtopics.map(([nameBn, nameEn], index) => {
        const id = `${meta.id}-extra-${index + 1}`
        return subtopic(id, nameBn, nameEn, {
          slug: uniqueSlug(makeSlug(nameEn, nameBn, id), usedSubSlugs),
          source: 'syllabus',
        })
      }),
    })
  }

  return {
    id: meta.id,
    slug: meta.slug,
    order: subjectIndex + 1,
    nameBn: meta.nameBn,
    nameEn: meta.nameEn,
    marks: meta.marks,
    language: meta.language,
    sourceNote: meta.sourceNote,
    topics,
  }
})

const roadmap = {
  id: 'bcs-preliminary',
  basePath: '/bcs',
  examName: 'BCS Preliminary',
  titleBn: 'বিসিএস প্রিলিমিনারি রোডম্যাপ',
  titleEn: 'BCS Preliminary Roadmap',
  summaryBn:
    '৫০তম বিসিএস থেকে কার্যকর ২০০ নম্বরের প্রিলিমিনারি সিলেবাস এবং ৩৫-৫০তম বিসিএস প্রিলির প্রশ্ন বিশ্লেষণ অনুসারে সাজানো ধাপে ধাপে পড়ার পথ।',
  summaryEn:
    'A step-by-step BCS preliminary path based on the 200-mark syllabus from the 50th BCS and the 35th-50th BCS question analysis.',
  exam: {
    nameBn: 'বিসিএস প্রিলিমিনারি',
    nameEn: 'BCS Preliminary',
    marks: 200,
    durationMinutes: 120,
    negativeMark: 0.5,
    questionType: 'MCQ',
    syllabusFrom: '50th BCS',
    authority: 'Bangladesh Public Service Commission',
  },
  sources: [
    {
      id: 'bpsc-syllabus',
      title: 'BPSC BCS preliminary syllabus and mark distribution',
      url: 'https://bpsc.gov.bd',
    },
    {
      id: 'facebook-analysis',
      label: 'Topic analysis source:',
      title: facebook.source.title,
      group: facebook.source.group,
      author: facebook.source.author,
      url: facebook.source.url,
      imageCount: facebook.source.imageCount,
    },
  ],
  facebookAnalysisFile: 'bcs-facebook-analysis.json',
  subjects,
}

writeFileSync(join(root, 'src/data/bcs-roadmap.json'), `${JSON.stringify(roadmap, null, 2)}\n`)
const subtopicCount = subjects.reduce(
  (sum, subject) => sum + subject.topics.reduce((inner, topic) => inner + topic.subtopics.length, 0),
  0,
)
console.log(`Wrote ${subjects.length} subjects and ${subtopicCount} subtopics`)
