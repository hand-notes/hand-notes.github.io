export type NoteStatus = 'published' | 'removed'
export type ReportStatus = 'open' | 'resolved' | 'dismissed'

export type Profile = {
  id: string
  display_name: string
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export type Category = {
  id: string
  name: string
  slug: string
  sort_order: number
}

export type Subject = {
  id: string
  category_id: string
  name: string
  slug: string
}

export type Note = {
  id: string
  user_id: string
  title: string
  description: string
  category_id: string
  subject_id: string
  storage_path: string
  file_name?: string | null
  file_size: number
  read_count?: number
  helpful_count?: number
  status: NoteStatus
  created_at: string
  updated_at: string
  categories?: Pick<Category, 'name' | 'slug'> | null
  subjects?: Pick<Subject, 'name' | 'slug'> | null
  profiles?: Pick<Profile, 'display_name' | 'avatar_url'> | null
}

export type AdminReport = {
  id: string
  note_id: string
  reporter_id: string
  reason: string
  details: string
  status: ReportStatus
  created_at: string
  updated_at: string
  note_title: string
  note_status: NoteStatus
  storage_path: string
  reporter_name: string
}

export type NoteComment = {
  id: string
  body: string
  created_at: string
  user_id: string
  display_name: string
}

export type NoteEngagement = {
  read_count: number
  helpful_count: number
  viewer_helpful: boolean
  comments: NoteComment[]
}

export type AdminSiteStats = {
  visit_count: number
  read_count: number
  helpful_count: number
  comment_count: number
}

export type ModerationLog = {
  id: string
  actor_id: string
  actor_name: string
  action: string
  note_id: string | null
  report_id: string | null
  reason: string | null
  created_at: string
}
