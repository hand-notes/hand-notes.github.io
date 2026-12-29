// Builds src/data/bcs-52-roadmap.json for the 52nd BCS (Special): administration and police.
// Marks, subjects and timing come from the BPSC circular of 29 December 2026.
// Topics come from a 60-day study routine, then matching topics from the 51 BCS roadmap.
// Run after build-bcs-roadmap.mjs: node scripts/build-bcs-52-roadmap.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const base = JSON.parse(readFileSync(join(root, 'src/data/bcs-roadmap.json'), 'utf8'))

// Routine topics: [Bangla, English, 51 BCS name when it is the same topic].
// Topics marked `more` list 51 BCS names only.
const subjectMeta = [
  {
    id: 'bangla',
    slug: 'bangla',
    nameBn: 'বাংলা',
    nameEn: 'Bangla',
    marks: 30,
    language: 'bn',
    topics: [
      {
        slug: 'grammar',
        nameBn: 'বাংলা ব্যাকরণ',
        nameEn: 'Bangla grammar',
        items: [
          ['বাংলা ব্যাকরণের আলোচ্য বিষয়', 'Scope of Bangla grammar'],
          ['ধ্বনি ও বর্ণ', 'Sounds and letters', 'ধ্বনি ও বর্ণ-প্রকরণ'],
          ['ধ্বনি পরিবর্তন', 'Sound change', 'ধ্বনির পরিবর্তন'],
          ['ণত্ব ও ষত্ব বিধান', 'Na-twa and Sha-twa rules', 'ণত্ব-ষত্ব বিধান'],
          ['বানান শুদ্ধিকরণ', 'Spelling correction', 'বানান ও বাক্যশুদ্ধি'],
          ['সন্ধি', 'Sandhi', 'সন্ধি'],
          ['লিঙ্গ', 'Gender', 'লিঙ্গ'],
          ['দ্বিরুক্ত শব্দ', 'Reduplicated words', 'দ্বিরুক্ত শব্দ'],
          ['বচন', 'Number', 'বচন'],
          ['সংখ্যাবাচক শব্দ', 'Numerals', 'সংখ্যাবাচক শব্দ'],
          ['সমাস', 'Compound words', 'সমাস'],
          ['উপসর্গ', 'Prefix', 'উপসর্গ'],
          ['ধাতু', 'Verb roots'],
          ['প্রকৃতি ও প্রত্যয়', 'Root and suffix', 'প্রত্যয়, ধাতু'],
          ['তদ্ধিত প্রত্যয়', 'Taddhita suffix'],
          ['শব্দ', 'Words', 'শব্দ, শব্দতত্ত্ব'],
          ['পদ প্রকরণ', 'Parts of speech', 'পদ'],
          ['অব্যয় ও ক্রিয়াপদ', 'Indeclinables and verbs'],
          ['কারক ও বিভক্তি', 'Case and inflection', 'কারক ও বিভক্তি'],
        ],
      },
      {
        slug: 'vocabulary',
        nameBn: 'শব্দভান্ডার',
        nameEn: 'Bangla vocabulary',
        items: [
          ['সমার্থক শব্দ', 'Synonyms', 'সমার্থক শব্দ'],
          ['বাগধারা', 'Idioms', 'বাগধারা'],
          ['পারিভাষিক শব্দ', 'Terminology', 'পরিভাষা'],
          ['এক কথায় প্রকাশ', 'One-word substitution', 'এক কথায় প্রকাশ'],
        ],
      },
      {
        slug: 'ancient-and-medieval-literature',
        nameBn: 'প্রাচীন ও মধ্যযুগের সাহিত্য',
        nameEn: 'Ancient and medieval literature',
        items: [
          ['প্রাচীন যুগ (চর্যাপদ)', 'Ancient period (Charyapada)', 'প্রাচীন যুগ (চর্যাপদ)'],
          ['অন্ধকার যুগ', 'Dark age'],
          ['শ্রীকৃষ্ণকীর্তন', 'Srikrishna Kirtan', 'শ্রীকৃষ্ণকীর্তন কাব্য'],
          ['বৈষ্ণব পদাবলি', 'Vaishnava padavali', 'বৈষ্ণব পদাবলি'],
          ['মঙ্গলকাব্য', 'Mangal Kavya', 'মঙ্গল কাব্য'],
          ['জীবনী সাহিত্য', 'Biographical literature', 'জীবনী সাহিত্য'],
          ['নাথ সাহিত্য', 'Nath literature'],
          ['মর্সিয়া সাহিত্য', 'Marsiya literature'],
          ['লোকসাহিত্য', 'Folk literature', 'পুথি ও লোকসাহিত্য'],
          ['অনুবাদ সাহিত্য', 'Translated literature', 'অনুবাদ সাহিত্য'],
          ['রোমান্টিক প্রণয়োপাখ্যান', 'Romantic narrative poems', 'রোমান্টিক প্রণয়োপাখ্যান'],
          ['আরাকান রাজসভা', 'Arakan royal court', 'আরাকান'],
          ['বাংলা সাহিত্যের পৃষ্ঠপোষক', 'Patrons of Bangla literature'],
          ['যুগসন্ধিক্ষণ', 'Transitional period', 'যুগসন্ধিক্ষণ'],
        ],
      },
      {
        slug: 'modern-literature',
        nameBn: 'আধুনিক যুগের সাহিত্য',
        nameEn: 'Modern literature',
        items: [
          ['বাংলা গদ্যসাহিত্য', 'Bangla prose literature'],
          ['ফোর্ট উইলিয়াম কলেজ', 'Fort William College', 'ফোর্ট উইলিয়াম কলেজ'],
          ['ঢাকা মুসলিম সাহিত্য সমাজ', 'Dhaka Muslim Sahitya Samaj', 'মুসলিম সাহিত্য সমাজ'],
          ['উপন্যাস', 'Novels'],
          ['নাটক', 'Plays'],
          ['পত্রিকা, সাময়িকী ও সম্পাদক', 'Journals, magazines and editors', 'পত্র-পত্রিকা'],
          ['সাহিত্যিকদের উপাধি ও ছদ্মনাম', 'Titles and pen names of writers', 'ছদ্মনাম, উপাধি'],
          ['প্রথম প্রকাশিত উপন্যাস, নাটক, গল্প ও কাব্য', 'First published novels, plays, stories and poems'],
          ['আধুনিক যুগের কবি ও সাহিত্যিক', 'Poets and writers of the modern period'],
        ],
      },
      {
        slug: 'major-writers',
        nameBn: 'প্রধান কবি ও লেখক',
        nameEn: 'Major poets and writers',
        more: [
          'ঈশ্বরচন্দ্র বিদ্যাসাগর',
          'মাইকেল মধুসূদন দত্ত',
          'বঙ্কিমচন্দ্র চট্টোপাধ্যায়',
          'দীনবন্ধু মিত্র',
          'মীর মশাররফ হোসেন',
          'রবীন্দ্রনাথ ঠাকুর',
          'কাজী নজরুল ইসলাম',
          'শরৎচন্দ্র চট্টোপাধ্যায়',
          'রোকেয়া সাখাওয়াত হোসেন',
          'জীবনানন্দ দাশ',
          'জসীমউদ্দীন',
          'ফররুখ আহমদ',
          'সৈয়দ ওয়ালীউল্লাহ',
          'মুনীর চৌধুরী',
          'শামসুর রাহমান',
          'ভাষা আন্দোলন, মুক্তিযুদ্ধ বিষয়ক সাহিত্য',
        ],
      },
      {
        slug: 'more-grammar',
        nameBn: 'ব্যাকরণের আরও টপিক',
        nameEn: 'More grammar topics',
        more: [
          'বিপরীতার্থক শব্দ',
          'প্রয়োগ-অপপ্রয়োগ',
          'বাক্যের প্রকারভেদ',
          'বাচ্য ও বাচ্য পরিবর্তন',
          'বাক্য ও উক্তির পরিবর্তন',
          'ক্রিয়ার কাল',
          'যতিচিহ্ন',
          'প্রবাদ-প্রবচন',
        ],
      },
    ],
  },
  {
    id: 'english',
    slug: 'english',
    nameBn: 'ইংরেজি',
    nameEn: 'English',
    marks: 30,
    language: 'en',
    topics: [
      {
        slug: 'grammar',
        nameBn: 'English Grammar',
        nameEn: 'English Grammar',
        items: [
          ['Right Form of Verb', 'Right Form of Verb'],
          ['Article', 'Article'],
          ['Preposition', 'Preposition', 'The Preposition'],
          ['Subject-Verb Agreement', 'Subject-Verb Agreement', 'Subject-Verb Agreement'],
          ['Conditionals', 'Conditionals'],
          ['Tense', 'Tense', 'Tense'],
          ['Voice', 'Voice', 'Voice'],
          ['Noun', 'Noun', 'The Noun'],
          ['Pronoun', 'Pronoun', 'The Pronoun'],
          ['Other Parts of Speech', 'Other Parts of Speech'],
          ['Transformation of Sentences', 'Transformation of Sentences', 'Sentences & Transformations'],
        ],
      },
      {
        slug: 'vocabulary',
        nameBn: 'Vocabulary',
        nameEn: 'Vocabulary',
        items: [
          ['Synonym and Antonym', 'Synonym and Antonym', 'Synonym and Antonym'],
          ['Idioms and Phrases', 'Idioms and Phrases', 'Idioms & phrases'],
          ['Correct Spelling', 'Correct Spelling', 'Spelling'],
        ],
      },
      {
        slug: 'literature',
        nameBn: 'English Literature',
        nameEn: 'English Literature',
        items: [
          ['The Elizabethan Period', 'The Elizabethan Period'],
          ['The Jacobean and Caroline Period', 'The Jacobean and Caroline Period'],
          ['The Commonwealth Period', 'The Commonwealth Period'],
          ['The Restoration Period', 'The Restoration Period'],
          ['The Augustan Period', 'The Augustan Period'],
          ['The Age of Sensibility', 'The Age of Sensibility'],
        ],
      },
      {
        slug: 'more-grammar',
        nameBn: 'More Grammar Topics',
        nameEn: 'More Grammar Topics',
        more: [
          'The Adjective',
          'The Verb',
          'The Adverb',
          'Conjunction',
          'Gerund',
          'Participle',
          'The Determiner',
          'Clause',
          'Narration',
          'Degree',
          'Correction',
          'One Word Substitution',
          'Prefix and Suffix',
          'Tag Questions',
        ],
      },
      {
        slug: 'more-literature',
        nameBn: 'More Literature Topics',
        nameEn: 'More Literature Topics',
        more: [
          'Periods of English Literature',
          'William Shakespeare',
          'John Milton',
          'William Wordsworth',
          'S.T Coleridge',
          'P.B Shelley',
          'John Keats',
          'Charles Dickens',
          'W.B Yeats',
          'T.S Eliot',
          'George Bernard Shaw',
          'George Orwell',
          'Literary Terms',
          'Quotation',
        ],
      },
    ],
  },
  {
    id: 'bangladesh-affairs',
    slug: 'bangladesh-affairs',
    nameBn: 'বাংলাদেশ বিষয়াবলি',
    nameEn: 'Bangladesh Affairs',
    marks: 30,
    language: 'bn',
    topics: [
      {
        slug: 'history',
        nameBn: 'ইতিহাস ও মুক্তিযুদ্ধ',
        nameEn: 'History and Liberation War',
        items: [
          ['বাংলাদেশ পরিচিতি', 'Introduction to Bangladesh'],
          ['বাঙালি জাতির উৎপত্তি', 'Origin of the Bengali people'],
          ['বাংলার প্রাচীন জনপদ', 'Ancient settlements of Bengal'],
          ['প্রাচীন যুগে বাংলা', 'Bengal in ancient times'],
          ['উপমহাদেশে মুসলিম শাসন', 'Muslim rule in the subcontinent'],
          ['সুবাদারি শাসন', 'Subadar rule'],
          ['ব্রিটিশ শাসনামলে বাংলা', 'Bengal under British rule'],
          ['ভারতের গভর্নর জেনারেলদের শাসন', 'Rule of the Governors-General of India'],
          ['পাকিস্তান আমল', 'Pakistan period'],
          [
            'মুক্তিযুদ্ধ ও বাংলাদেশের অভ্যুদয়',
            'Liberation War and the birth of Bangladesh',
            'বাংলাদেশের মুক্তিযুদ্ধ ও জাতীয় ইতিহাস',
          ],
          ['মুক্তিযুদ্ধভিত্তিক ভাস্কর্য', 'Liberation War sculptures'],
          ['বাংলাদেশের রাজনৈতিক পরিক্রমা', 'Political timeline of Bangladesh'],
          ['গুরুত্বপূর্ণ জাতীয় দিবস', 'Important national days'],
        ],
      },
      {
        slug: 'constitution-and-government',
        nameBn: 'সংবিধান ও সরকার',
        nameEn: 'Constitution and government',
        items: [
          ['বাংলাদেশের সংবিধান', 'Constitution of Bangladesh', 'বাংলাদেশের সংবিধান'],
          ['সংবিধানের অনুচ্ছেদ', 'Articles of the Constitution'],
          ['সংবিধানের সংশোধনী', 'Amendments to the Constitution'],
          ['আইন, শাসন ও বিচার বিভাগ', 'Legislature, executive and judiciary'],
        ],
      },
      {
        slug: 'geography',
        nameBn: 'বাংলাদেশের ভূগোল',
        nameEn: 'Geography of Bangladesh',
        items: [
          ['ভৌগোলিক অবস্থান ও সীমানা', 'Location and borders'],
          ['সীমান্তরক্ষা বাহিনী', 'Border forces'],
          ['ভূপ্রকৃতি', 'Landforms'],
          ['নদ-নদী', 'Rivers'],
          ['দ্বীপসমূহ', 'Islands'],
          ['হ্রদ, ভ্যালি ও জলপ্রপাত', 'Lakes, valleys and waterfalls'],
          ['পাহাড়-পর্বত', 'Hills and mountains'],
          ['বিল ও হাওর', 'Beels and haors'],
        ],
      },
      {
        slug: 'resources-and-agriculture',
        nameBn: 'সম্পদ ও কৃষি',
        nameEn: 'Resources and agriculture',
        items: [
          ['খনিজ সম্পদ', 'Mineral resources'],
          ['বনজ সম্পদ', 'Forest resources'],
          ['ধান, গম ও অর্থকরী ফসল', 'Rice, wheat and cash crops'],
          ['কৃষিজ ফসল', 'Agricultural crops', 'বাংলাদেশের কৃষিজ সম্পদ'],
          ['কৃষিভিত্তিক প্রতিষ্ঠান', 'Agricultural institutions'],
          ['উন্নত মানের ফসলের জাত', 'Improved crop varieties'],
          ['কৃষি মন্ত্রণালয়ের দপ্তর', 'Offices of the Ministry of Agriculture'],
        ],
      },
      {
        slug: 'society-and-culture',
        nameBn: 'সমাজ ও সংস্কৃতি',
        nameEn: 'Society and culture',
        items: [
          ['ক্ষুদ্র নৃ-গোষ্ঠী', 'Ethnic groups', 'জাতি, গোষ্ঠী ও উপজাতি সংক্রান্ত বিষয়াদি'],
          ['প্রত্নস্থল', 'Archaeological sites'],
          ['গণমাধ্যম', 'Mass media'],
          ['খেলাধুলা', 'Sports'],
          ['বিশ্বসাহিত্য কেন্দ্র', 'Bishwo Shahitto Kendro'],
        ],
      },
      {
        slug: 'more-topics',
        nameBn: 'আরও গুরুত্বপূর্ণ টপিক',
        nameEn: 'More important topics',
        more: [
          'ভাষা আন্দোলন',
          '১৯৫৪ সালের নির্বাচন',
          'ছয়-দফা আন্দোলন ১৯৬৬',
          'গণঅভ্যুত্থান ১৯৬৮-৬৯',
          '১৯৭০ সালের নির্বাচন',
          'অসহযোগ আন্দোলন ১৯৭১',
          'বাংলাদেশের জনসংখ্যা, আদমশুমারি',
          'উন্নয়ন পরিকল্পনা, প্রেক্ষিত ও পঞ্চবার্ষিকী',
          'অর্থনৈতিক সমীক্ষা',
          'বাজেট',
          'বাংলাদেশের শিল্প ও বাণিজ্য',
          'গার্মেন্টস শিল্প ও এর সার্বিক ব্যবস্থাপনা',
          'ব্যাংক-বীমা ব্যবস্থাপনা',
          'রাজনৈতিক দলসমূহ',
          'আইন-শৃঙ্খলা ও বিচার বিভাগসমূহ',
          'জাতীয় ও স্থানীয় প্রশাসনিক ব্যবস্থাপনা',
          'বাংলাদেশের জাতীয় অর্জন ও নিদর্শন',
          'জাতীয় পুরস্কার, পদক ও খেলাধুলা',
          'বাংলাদেশের সাম্প্রতিক বিষয়াবলি',
        ],
      },
    ],
  },
  {
    id: 'international-affairs',
    slug: 'international-affairs',
    nameBn: 'আন্তর্জাতিক বিষয়াবলি',
    nameEn: 'International Affairs',
    marks: 30,
    language: 'bn',
    topics: [
      {
        slug: 'continents',
        nameBn: 'মহাদেশ পরিচিতি',
        nameEn: 'Continents',
        items: [
          ['এশিয়া মহাদেশ', 'Asia'],
          ['ইউরোপ মহাদেশ', 'Europe'],
          ['আফ্রিকা মহাদেশ', 'Africa'],
          ['আমেরিকা মহাদেশ', 'The Americas'],
        ],
      },
      {
        slug: 'world-geography',
        nameBn: 'বিশ্ব ভূগোল',
        nameEn: 'World geography',
        items: [
          ['ভৌগোলিক উপনাম', 'Geographical nicknames'],
          ['ভৌগোলিক বৈচিত্র্য', 'Geographical diversity'],
          ['বিখ্যাত হ্রদ', 'Famous lakes'],
          ['আগ্নেয়গিরি', 'Volcanoes'],
          ['জলপ্রপাত', 'Waterfalls'],
          ['বিশ্বের নদ-নদী', 'Rivers of the world'],
        ],
      },
      {
        slug: 'organizations-and-treaties',
        nameBn: 'সংস্থা, চুক্তি ও দেশ',
        nameEn: 'Organizations, treaties and countries',
        items: [
          ['জাতিসংঘ', 'United Nations', 'জাতিসংঘ ও এর অঙ্গসংগঠনসমূহ'],
          ['গুরুত্বপূর্ণ চুক্তি', 'Important treaties', 'চুক্তি, সনদ, সম্মেলন ও সূচক'],
          ['বিভিন্ন দেশের মুদ্রা', 'Currencies'],
          ['বিভিন্ন দেশের রাজধানী', 'Capitals'],
        ],
      },
      {
        slug: 'more-topics',
        nameBn: 'আরও গুরুত্বপূর্ণ টপিক',
        nameEn: 'More important topics',
        more: [
          'বৈশ্বিক ইতিহাস',
          'যুদ্ধ ও বিপ্লব',
          'আঞ্চলিক ও আন্তর্জাতিক ব্যবস্থা',
          'আন্তর্জাতিক নিরাপত্তা ও আন্তঃরাষ্ট্রীয় ক্ষমতা',
          'আন্তর্জাতিক পরিবেশগত ইস্যু ও কূটনীতি',
          'আন্তর্জাতিক সংগঠনসমূহ',
          'বৈশ্বিক অর্থনৈতিক প্রতিষ্ঠানাদি',
          'ঐতিহাসিক ব্যক্তিত্ব ও ধর্মের ইতিহাস',
          'আন্তর্জাতিক পুরস্কার ও খেলাধুলা',
          'সংক্ষিপ্ত রূপ ও পূর্ণরূপ',
          'বিশ্ব ঐতিহ্য',
          'সাম্প্রতিক ও অন্যান্য',
        ],
      },
    ],
  },
  {
    id: 'math',
    slug: 'mathematical-reasoning',
    nameBn: 'গাণিতিক যুক্তি',
    nameEn: 'Mathematical Reasoning',
    marks: 30,
    language: 'bn',
    topics: [
      {
        slug: 'arithmetic',
        nameBn: 'পাটিগণিত',
        nameEn: 'Arithmetic',
        items: [
          ['বাস্তব সংখ্যা', 'Real numbers', 'বাস্তব সংখ্যা'],
          ['লসাগু ও গসাগু', 'LCM and GCD', 'ল.সা.গু ও গ.সা.গু.'],
          ['ভগ্নাংশ', 'Fractions'],
          ['দশমিক সংখ্যা ও ভগ্নাংশ', 'Decimal numbers and fractions'],
          ['লাভ-ক্ষতি', 'Profit and loss', 'লাভ-ক্ষতি'],
        ],
      },
      {
        slug: 'unitary-method',
        nameBn: 'ঐকিক নিয়ম',
        nameEn: 'Unitary method',
        items: [
          ['ঐকিক নিয়মের মূল ধারণা', 'Basics of the unitary method', 'ঐকিক নিয়ম'],
          ['সময় ও কাজ', 'Time and work'],
          ['অতিরিক্ত শ্রমিক', 'Additional workers'],
          ['যাওয়া-আসা', 'Going and returning'],
          ['MDH সূত্র', 'MDH formula'],
          ['চার ধাপের ঐকিক', 'Four-step unitary problems'],
          ['পুরুষ-মহিলা-বালক', 'Men, women and boys problems'],
        ],
      },
      {
        slug: 'algebra-and-geometry',
        nameBn: 'বীজগণিত ও জ্যামিতি',
        nameEn: 'Algebra and geometry',
        items: [
          ['মান নির্ণয় ও সূত্র প্রয়োগ', 'Finding values and using formulae', 'বীজগাণিতিক সূত্রাবলি'],
          ['ক্ষেত্রফল ও পরিমাপ', 'Area and measurement', 'পরিমিতি: সরলক্ষেত্র ও ঘনবস্তু'],
        ],
      },
      {
        slug: 'more-topics',
        nameBn: 'আরও গুরুত্বপূর্ণ টপিক',
        nameEn: 'More important topics',
        more: [
          'শতকরা',
          'সরল ও যৌগিক মুনাফা',
          'অনুপাত',
          'সমানুপাত ও অংশীদারি',
          'বয়স ও পরিমাপের সমস্যা',
          'সময়, দূরত্ব ও গতিবেগ',
          'কাজ, নল ও চৌবাচ্চা',
          'বহুপদী উৎপাদক',
          'সরল ও দ্বিঘাত সমীকরণ',
          'সরল ও দ্বিঘাত অসমতা',
          'সূচক ও লগারিদম',
          'সমান্তর ও গুণোত্তর অনুক্রম',
          'সেট',
          'বিন্যাস',
          'সমাবেশ',
          'পরিসংখ্যান',
          'সম্ভাবনা',
          'রেখা, কোণ ও ত্রিভুজ',
          'চতুর্ভুজ',
          'বৃত্ত',
          'ত্রিকোণমিতি',
        ],
      },
    ],
  },
  {
    id: 'intelligence',
    slug: 'intelligence-test',
    baseId: 'mental-ability',
    nameBn: 'বুদ্ধিমত্তা পরীক্ষা',
    nameEn: 'Intelligence Test',
    marks: 50,
    language: 'bn',
    sourceNote:
      'MCQ-এর ১৫০ নম্বরের বাইরে আলাদা পরীক্ষা, পাস নম্বর ২৫। টপিকগুলো ৫১ বিসিএসের মানসিক দক্ষতা থেকে নেওয়া।',
    topics: [
      {
        slug: 'verbal-reasoning',
        nameBn: 'ভাষাগত যৌক্তিক বিচার',
        nameEn: 'Verbal reasoning',
        more: [
          'ভাষাগত যৌক্তিক বিচার',
          'কোডিং ডিকোডিং',
          'ছোট বড় নির্ধারণ',
          'রক্তের সম্পর্ক নির্ধারণ',
          'সাদৃশ্য (Analogy)',
          'শূন্যস্থান পূরণ করা',
          'অসঙ্গতি বা ভিন্নতা বিচার',
          'বর্ণক্রম',
          'বানান ও ভাষা (Spelling and Language)',
        ],
      },
      {
        slug: 'reasoning-and-problem-solving',
        nameBn: 'যুক্তি ও সমস্যা সমাধান',
        nameEn: 'Reasoning and problem solving',
        more: [
          'সিদ্ধান্ত গ্রহণ সামর্থ্য',
          'সমস্যা সমাধান (Problem Solving)',
          'যান্ত্রিক দক্ষতা (Mechanical Reasoning)',
          'স্থানিক সম্পর্ক (Space Relation)',
          'সংখ্যাগত ক্ষমতা (Numerical Ability)',
          'বিমূর্ত যুক্তি (Abstract Reasoning)',
        ],
      },
    ],
  },
]

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-')
}

const ids = new Set()

const subjects = subjectMeta.map((meta, index) => {
  const baseId = meta.baseId ?? meta.id
  const baseSubtopics = base.subjects
    .find((subject) => subject.id === baseId)
    .topics.flatMap((topic) => topic.subtopics)
  const usedNames = new Set()

  function findBase(nameBn) {
    // Letters such as য় can be stored in two ways, so compare the normalized text.
    const match = baseSubtopics.find((item) => item.nameBn.normalize() === nameBn.normalize())
    if (!match) throw new Error(`No 51 BCS topic called "${nameBn}" in ${baseId}`)
    if (usedNames.has(nameBn)) throw new Error(`"${nameBn}" is used twice in ${meta.id}`)
    usedNames.add(nameBn)
    return match
  }

  return {
    id: `s52-${meta.id}`,
    slug: meta.slug,
    order: index + 1,
    nameBn: meta.nameBn,
    nameEn: meta.nameEn,
    marks: meta.marks,
    language: meta.language,
    sourceNote: meta.sourceNote,
    topics: meta.topics.map((topic) => ({
      id: `s52-${meta.id}-${topic.slug}`,
      slug: topic.slug,
      nameBn: topic.nameBn,
      nameEn: topic.nameEn,
      subtopics: (topic.items ?? topic.more).map((item) => {
        const shared = topic.more ? findBase(item) : item[2] ? findBase(item[2]) : null
        const nameBn = topic.more ? shared.nameBn : item[0]
        const nameEn = topic.more ? shared.nameEn : item[1]
        const slug = slugify(nameEn)
        const id = `s52-${meta.id}-${slug}`
        // Resource links and saved progress depend on these IDs, so they must stay valid and unique.
        if (!/^[a-z0-9-]{1,80}$/.test(id) || ids.has(id)) throw new Error(`Bad or repeated ID: ${id}`)
        ids.add(id)
        return {
          id,
          slug,
          nameBn,
          nameEn,
          resources: shared?.resources ?? [],
          source: topic.more ? '51 BCS topics' : '60-day routine',
          // Links added to either exam's copy of this topic show on both.
          sharedId: shared?.id,
        }
      }),
    })),
  }
})

const roadmap = {
  id: 'bcs-52-special',
  basePath: '/bcs/52',
  examName: '52nd BCS Special',
  titleBn: '৫২তম বিশেষ বিসিএস রোডম্যাপ',
  titleEn: '52nd BCS (Special) Roadmap: Administration and Police',
  summaryBn:
    'প্রশাসন ও পুলিশ ক্যাডারের জন্য ১৫০ নম্বরের MCQ পরীক্ষা: পাঁচ বিষয়ে ৩০ করে নম্বর। এরপর আলাদা বুদ্ধিমত্তা পরীক্ষা ৫০ ও মৌখিক পরীক্ষা ১০০ নম্বর।',
  summaryEn:
    'A 150-mark MCQ for the administration and police cadres, 30 marks in each of five subjects, followed by a separate 50-mark intelligence test and a 100-mark viva.',
  exam: {
    nameBn: '৫২তম বিসিএস (বিশেষ)',
    nameEn: '52nd BCS (Special)',
    marks: 150,
    durationMinutes: 90,
    negativeMark: 0.5,
    questionType: 'MCQ',
    syllabusFrom: '52nd BCS (Special)',
    authority: 'Bangladesh Public Service Commission',
  },
  sources: [
    { id: 'routine', title: '60-day study routine for the 52nd BCS (Special)', url: '' },
    {
      id: 'bpsc-circular',
      label: 'Subjects and marks source:',
      title: 'BPSC circular, 52nd BCS (Special) Examination 2026',
      url: 'https://bpsc.gov.bd/pages/psc-exams/',
    },
  ],
  subjects,
}

const mcqMarks = subjects.slice(0, 5).reduce((sum, subject) => sum + subject.marks, 0)
if (mcqMarks !== roadmap.exam.marks) throw new Error(`MCQ marks add up to ${mcqMarks}`)

writeFileSync(join(root, 'src/data/bcs-52-roadmap.json'), `${JSON.stringify(roadmap, null, 2)}\n`)
for (const subject of subjects) {
  const all = subject.topics.flatMap((topic) => topic.subtopics)
  const routine = all.filter((item) => item.source === '60-day routine').length
  console.log(`${subject.order}. ${subject.nameEn}: ${all.length} (${routine} from the routine)`)
}
console.log(`Wrote ${subjects.length} subjects and ${ids.size} subtopics`)
