import fs from 'fs'
import path from 'path'

export interface SentEmailItem {
  id: string
  email: string
  businessName: string
  ownerName?: string
  city?: string
  category?: string
  status: 'SENT' | 'FAILED'
  error?: string
  sentAt: string
}

export interface CampaignRecord {
  id: string
  subject: string
  headline: string
  templateId?: string
  templateName?: string
  totalRecipients: number
  sentCount: number
  failedCount: number
  sentBy: string
  createdAt: string
  isTest?: boolean
  recipients: SentEmailItem[]
}

export interface CampaignAnalytics {
  totalCampaigns: number
  totalEmailsSent: number
  totalDelivered: number
  totalFailed: number
  deliveryRate: number
  uniqueBusinessesReached: number
  templateStats: Array<{ name: string; count: number; percentage: number }>
  recentCampaigns: CampaignRecord[]
  allSentEmails: SentEmailItem[]
}

const DATA_DIR = path.join(process.cwd(), 'data')
const LOG_FILE = path.join(DATA_DIR, 'campaign-logs.json')

function ensureStorage(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
  if (!fs.existsSync(LOG_FILE)) {
    // Initial sample record to provide immediate visual insights
    const sampleRecord: CampaignRecord = {
      id: 'camp_init_001',
      subject: 'Special Invitation: Feature Kaldi\'s Coffee on HelloET Ethiopia',
      headline: 'Welcome Kaldi\'s Coffee to HelloET Smart Discovery',
      templateId: 'invite_to_list',
      templateName: 'Official Invitation to List',
      totalRecipients: 4,
      sentCount: 4,
      failedCount: 0,
      sentBy: 'Admin (DevVoltz)',
      createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      isTest: false,
      recipients: [
        {
          id: 'rec_01',
          email: 'kaldis.bole@gmail.com',
          businessName: "Kaldi's Coffee Bole",
          ownerName: 'Ato Tadesse',
          city: 'Addis Ababa',
          category: 'Cafe & Restaurant',
          status: 'SENT',
          sentAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: 'rec_02',
          email: 'kuriftu.resorts@gmail.com',
          businessName: 'Kuriftu Resort & Spa Bishoftu',
          ownerName: 'W/ro Selam',
          city: 'Bishoftu',
          category: 'Hotel & Resort',
          status: 'SENT',
          sentAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: 'rec_03',
          email: 'careplus.clinic@gmail.com',
          businessName: 'CarePlus Specialty Clinic',
          ownerName: 'Dr. Henok',
          city: 'Addis Ababa',
          category: 'Health & Medical',
          status: 'SENT',
          sentAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: 'rec_04',
          email: 'ethio.safaris@gmail.com',
          businessName: 'Simien Highland Expeditions',
          ownerName: 'Ato Dawit',
          city: 'Gondar',
          category: 'Tours & Travel',
          status: 'SENT',
          sentAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        },
      ],
    }

    fs.writeFileSync(LOG_FILE, JSON.stringify([sampleRecord], null, 2), 'utf8')
  }
}

export function getCampaignLogs(): CampaignRecord[] {
  try {
    ensureStorage()
    const content = fs.readFileSync(LOG_FILE, 'utf8')
    return JSON.parse(content) || []
  } catch (error) {
    console.error('Failed to read campaign logs:', error)
    return []
  }
}

export function saveCampaignLog(record: CampaignRecord): void {
  try {
    ensureStorage()
    const current = getCampaignLogs()
    // Prepend latest campaign
    const updated = [record, ...current]
    fs.writeFileSync(LOG_FILE, JSON.stringify(updated, null, 2), 'utf8')
  } catch (error) {
    console.error('Failed to save campaign log:', error)
  }
}

export function getCampaignAnalytics(): CampaignAnalytics {
  const campaigns = getCampaignLogs()

  let totalEmailsSent = 0
  let totalDelivered = 0
  let totalFailed = 0
  const uniqueEmails = new Set<string>()
  const templateCounts: Record<string, number> = {}
  const allSentEmails: SentEmailItem[] = []

  for (const c of campaigns) {
    totalEmailsSent += c.totalRecipients
    totalDelivered += c.sentCount
    totalFailed += c.failedCount

    const tmplName = c.templateName || 'Custom Template'
    templateCounts[tmplName] = (templateCounts[tmplName] || 0) + c.sentCount

    if (Array.isArray(c.recipients)) {
      for (const r of c.recipients) {
        if (r.email) uniqueEmails.add(r.email.toLowerCase())
        allSentEmails.push(r)
      }
    }
  }

  const deliveryRate = totalEmailsSent > 0 ? Math.round((totalDelivered / totalEmailsSent) * 1000) / 10 : 100

  const templateStats = Object.entries(templateCounts).map(([name, count]) => ({
    name,
    count,
    percentage: totalDelivered > 0 ? Math.round((count / totalDelivered) * 100) : 0,
  }))

  return {
    totalCampaigns: campaigns.length,
    totalEmailsSent,
    totalDelivered,
    totalFailed,
    deliveryRate,
    uniqueBusinessesReached: uniqueEmails.size,
    templateStats,
    recentCampaigns: campaigns.slice(0, 15),
    allSentEmails: allSentEmails.slice(0, 200),
  }
}
