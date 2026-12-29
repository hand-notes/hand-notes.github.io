// Search titles and descriptions, shared by the app and the build-time page generator.
// Keep this file free of imports and browser APIs so the build script can load it.

export type PageMeta = { title: string; description: string }

const SITE = 'hand notes'

export const PAGE_META = {
  home: {
    title: 'Free Handwritten Study Notes PDF · hand notes',
    description:
      'A free public library of handwritten study notes. Browse, read, and download PDF notes for Bangla, English, CSE, EEE, Economics, BCS, and more.',
  },
  explore: {
    title: 'Handwritten Notes Library: Read and Download PDFs · hand notes',
    description:
      'Browse free handwritten study notes by category and topic. Read them online or download the PDF.',
  },
  bcs: {
    title: 'BCS Preliminary Syllabus and Roadmap (বিসিএস প্রিলিমিনারি সিলেবাস) · hand notes',
    description:
      'BCS preliminary syllabus as a step-by-step roadmap: 10 subjects, 200 marks, every topic and subtopic in Bangla and English, with free progress tracking.',
  },
  bcs52: {
    title: '52nd BCS Special Syllabus and Roadmap (৫২তম বিশেষ বিসিএস) · hand notes',
    description:
      '52nd BCS special roadmap for administration and police: 150-mark MCQ and intelligence test topics in Bangla and English, with free progress tracking.',
  },
  terms: {
    title: 'Terms of Service · hand notes',
    description: 'Terms for sharing and using handwritten study notes on hand notes.',
  },
  privacy: {
    title: 'Privacy Policy · hand notes',
    description: 'How hand notes stores account details, notes, and visit analytics.',
  },
} satisfies Record<string, PageMeta>

function shorten(text: string, max = 160) {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…`
}

export function noteMeta(note: {
  title: string
  description?: string | null
  category?: string | null
}): PageMeta {
  const title = note.title.trim()
  const category = note.category?.trim()
  return {
    title: `${title} | ${category ? `${category} handwritten` : 'Handwritten'} notes PDF · ${SITE}`,
    description: shorten(
      note.description?.trim() ||
        `Read and download ${title}: free handwritten ${category ? `${category} ` : ''}notes in PDF.`,
    ),
  }
}

export function bcsTopicMeta(input: {
  nameBn: string
  nameEn: string
  subjectEn: string
  examName: string
}): PageMeta {
  const name = input.nameBn === input.nameEn ? input.nameEn : `${input.nameBn} (${input.nameEn})`
  return {
    title: `${name} · ${input.examName} · ${SITE}`,
    description: shorten(
      `Study resources for ${name}, part of ${input.subjectEn} in the ${input.examName} syllabus.`,
    ),
  }
}

export function profileMeta(displayName: string): PageMeta {
  return {
    title: `${displayName} · ${SITE}`,
    description: `Handwritten study notes shared by ${displayName} on hand notes.`,
  }
}
