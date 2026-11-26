'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { useSession } from 'next-auth/react'
import Image from 'next/image'
import {
  Send,
  Mail,
  Users,
  Building2,
  CheckCircle2,
  AlertCircle,
  Upload,
  RefreshCw,
  Sparkles,
  Smartphone,
  Laptop,
  HelpCircle,
  Copy,
  Trash2,
  Search,
  ExternalLink,
  Flame,
  Award,
  Layers,
  ArrowRight,
  Filter,
  Check,
  X,
  BarChart3,
  Download,
  TrendingUp,
  Calendar,
  CheckCheck,
  Inbox,
  PieChart,
  ShieldCheck
} from 'lucide-react'

interface RecipientItem {
  email: string
  businessName?: string
  ownerName?: string
  city?: string
  category?: string
  source?: 'manual' | 'csv' | 'db'
}

interface DbBusinessItem {
  id: string
  name: string
  slug: string
  email: string
  phone: string
  cityName: string
  categoryName: string
  isVerified: boolean
  isClaimed: boolean
}

interface SentEmailRecord {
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

interface AnalyticsData {
  totalCampaigns: number
  totalEmailsSent: number
  totalDelivered: number
  totalFailed: number
  deliveryRate: number
  uniqueBusinessesReached: number
  templateStats: Array<{ name: string; count: number; percentage: number }>
  recentCampaigns: Array<{
    id: string
    subject: string
    headline: string
    templateName?: string
    totalRecipients: number
    sentCount: number
    failedCount: number
    sentBy: string
    createdAt: string
    isTest?: boolean
    recipients: SentEmailRecord[]
  }>
  allSentEmails: SentEmailRecord[]
}

const COMMON_MASSIVE_PRESETS = [
  {
    id: 'common_massive_invite',
    name: 'Universal Invitation (For Any Business)',
    description: 'Universal broadcast invitation suitable for any business without personalized tokens.',
    badge: 'Massive Send',
    badgeColor: 'bg-[#DCFCE7] text-[#16A34A]',
    subject: 'Special Invitation: Feature Your Business on HelloET Ethiopia (100% Free)',
    headline: 'Grow Your Business Across Ethiopia with HelloET',
    ctaText: 'Add Your Business Free',
    ctaUrl: '/auth/register?ref=campaign',
    body: `Hello Business Owner / Manager,

Every day, thousands of consumers, locals, and travelers across Ethiopia use HelloET to discover top-rated cafes, hotels, clinics, stores, and professional services.

We warmly invite you to feature your business on our platform today.

When you list on HelloET, your business gets:
• 100% Free Listing — Zero commission or hidden fees on your customer inquiries.
• Direct Customer Calls — Customers call your phone or message via Telegram directly.
• Interactive Map Pin & Hours — Pin your exact location and verified operating hours.
• HelloET AI Assistant — Recommended automatically when users search for services like yours.

Listing takes less than 2 minutes with no credit card or paperwork required. Click below to add your business now:`,
  },
  {
    id: 'common_massive_promo',
    name: '0% Commission Launch Offer',
    description: 'Special 0% commission launch promotion message to drive quick merchant signups.',
    badge: 'High Response',
    badgeColor: 'bg-[#FEF3C7] text-[#D97706]',
    subject: 'Exclusive: 0% Commission & Free Featured Discovery on HelloET Ethiopia',
    headline: 'Reach More Customers Across Ethiopia at Zero Cost',
    ctaText: 'Activate Free Placement',
    ctaUrl: '/auth/register?ref=promo_campaign',
    body: `Dear Merchant / Service Provider,

Are you looking to attract more customers across Addis Ababa and Ethiopia without paying hefty agency fees or advertising costs?

HelloET is offering complimentary priority discovery for top-tier local businesses and service providers.

With your free profile:
• Customers find your services, location, and photos effortlessly.
• Zero middlemen: customers connect directly via phone or Telegram.
• Join hundreds of verified businesses already thriving on HelloET.

Take advantage of this limited launch placement:`,
  },
  {
    id: 'common_massive_blank',
    name: 'Quick Copy & Paste (Custom Text)',
    description: 'Clean concise template designed for pasting your own custom broadcast message.',
    badge: 'Direct Paste',
    badgeColor: 'bg-[#F1F5F9] text-[#475569]',
    subject: 'Opportunity to Expand Your Business with HelloET Ethiopia',
    headline: 'Connect with Customers Across Ethiopia',
    ctaText: 'Add Your Business Now',
    ctaUrl: '/auth/register?ref=campaign',
    body: `Hello,

We are reaching out to invite your business to join HelloET — Ethiopia's premier smart local discovery platform.

Every month, thousands of users search HelloET to find verified local businesses, restaurants, hotels, healthcare facilities, and specialized services.

Add your profile today to get discovered with zero commission and receive direct customer calls.

Click below to get started:`,
  },
]

const TEMPLATE_PRESETS = [
  {
    id: 'invite_to_list',
    name: 'Official Invitation to List',
    badge: 'High Conversion',
    badgeColor: 'bg-[#DCFCE7] text-[#16A34A]',
    subject: 'Special Invitation: Feature {{business_name}} on HelloET Ethiopia',
    headline: 'Welcome {{business_name}} to HelloET Smart Discovery',
    ctaText: 'Add Your Business Free',
    ctaUrl: '/auth/register?ref=campaign',
    body: `Hello {{owner_name}},

Every day, thousands of consumers, locals, and visitors across {{city}} and Ethiopia turn to HelloET to find the best cafes, hotels, clinics, and local services.

We noticed {{business_name}} and would be delighted to invite you to join our platform today.

When you list on HelloET, your business gets:
• Prominent visibility on Ethiopia's modern smart discovery platform.
• Direct phone calls, inquiries, and customer walk-ins.
• An interactive map pin and verified opening hours.
• Automatic inclusion in the HelloET AI Assistant recommendations.

Listing is 100% free with 0% commission on your discovery. Click below to add your business in less than 2 minutes:`,
  },
  {
    id: 'claim_profile',
    name: 'Claim Your Listing Profile',
    badge: 'For Existing Records',
    badgeColor: 'bg-[#E0F2FE] text-[#0284C7]',
    subject: 'Action Required: Claim your official profile for {{business_name}}',
    headline: 'Claim & Verify {{business_name}} on HelloET',
    ctaText: 'Claim Your Profile Now',
    ctaUrl: '/auth/register?ref=claim_campaign',
    body: `Dear Owner / Manager of {{business_name}},

A profile for {{business_name}} is currently listed on HelloET Ethiopia's discovery network.

To take full control of your listing, update your operating hours, upload photos, and respond to customer reviews, please claim and verify your profile today.

Why claim your listing?
• Add your official contact numbers and social media links.
• Get an official "Verified Business" badge for maximum customer trust.
• Track how many customers view and call your business every week.

Claiming takes just 60 seconds:`,
  },
  {
    id: 'launch_promo',
    name: '0% Commission Launch Promo',
    badge: 'Promo Offer',
    badgeColor: 'bg-[#FEF3C7] text-[#D97706]',
    subject: 'Exclusive: 0% Commission & Free Featured Discovery on HelloET',
    headline: 'Reach More Customers in {{city}} at Zero Cost',
    ctaText: 'Activate Free Placement',
    ctaUrl: '/auth/register?ref=promo_campaign',
    body: `Greetings from HelloET Ethiopia!

Are you looking to attract more customers in {{city}} without paying hefty agency fees or advertising costs?

HelloET is offering complimentary priority discovery for top-tier local businesses like {{business_name}}.

With your free account:
• Customers find your menu, services, and location effortlessly.
• Zero middlemen: customers contact you directly via phone or Telegram.
• Join hundreds of verified businesses already thriving on HelloET.

Take advantage of this limited launch placement:`,
  },
]

export default function AdminCampaignsPage() {
  const { data: session } = useSession()

  // Audience State
  const [audienceMode, setAudienceMode] = useState<'manual' | 'csv' | 'db'>('manual')
  const [manualInput, setManualInput] = useState('')
  const [csvFileName, setCsvFileName] = useState<string | null>(null)
  const [recipients, setRecipients] = useState<RecipientItem[]>([])
  
  // DB Recipient Loading
  const [dbBusinesses, setDbBusinesses] = useState<DbBusinessItem[]>([])
  const [dbLoading, setDbLoading] = useState(false)
  const [dbSearch, setDbSearch] = useState('')
  const [unclaimedOnly, setUnclaimedOnly] = useState(true)
  const [selectedDbIds, setSelectedDbIds] = useState<Set<string>>(new Set())

  // Template & Composer State
  const [contentMode, setContentMode] = useState<'common' | 'personalized'>('common')
  const [selectedCommonPresetId, setSelectedCommonPresetId] = useState<string>('common_massive_invite')
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('invite_to_list')
  const [subject, setSubject] = useState(COMMON_MASSIVE_PRESETS[0].subject)
  const [headline, setHeadline] = useState(COMMON_MASSIVE_PRESETS[0].headline)
  const [bodyText, setBodyText] = useState(COMMON_MASSIVE_PRESETS[0].body)
  const [ctaText, setCtaText] = useState(COMMON_MASSIVE_PRESETS[0].ctaText)
  const [ctaUrl, setCtaUrl] = useState(COMMON_MASSIVE_PRESETS[0].ctaUrl)

  // Preview Simulator Mode
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop')
  const [previewRecipientIndex, setPreviewRecipientIndex] = useState(0)

  // Sending & Test State
  const [testEmail, setTestEmail] = useState('')
  const [isSendingTest, setIsSendingTest] = useState(false)
  const [testSuccessMessage, setTestSuccessMessage] = useState<string | null>(null)
  const [testErrorMessage, setTestErrorMessage] = useState<string | null>(null)

  // Batch Broadcast State
  const [isBroadcasting, setIsBroadcasting] = useState(false)
  const [broadcastProgress, setBroadcastProgress] = useState(0)
  const [broadcastSummary, setBroadcastSummary] = useState<{
    total: number
    sent: number
    failed: number
    results: Array<{ email: string; success: boolean; error?: string }>
  } | null>(null)
  const [showLogModal, setShowLogModal] = useState(false)
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [showClearConfirmModal, setShowClearConfirmModal] = useState(false)

  // Analytics & View State
  const [activeMainTab, setActiveMainTab] = useState<'studio' | 'analytics'>('studio')
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [sentLogSearch, setSentLogSearch] = useState('')
  const [sentLogStatusFilter, setSentLogStatusFilter] = useState<'ALL' | 'SENT' | 'FAILED'>('ALL')

  // CSV File Input Ref
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Set default test email from session
  useEffect(() => {
    if (session?.user?.email && !testEmail) {
      setTestEmail(session.user.email)
    }
  }, [session, testEmail])

  // Common Massive Preset Selection Handler
  const handleSelectCommonPreset = (presetId: string) => {
    setSelectedCommonPresetId(presetId)
    const preset = COMMON_MASSIVE_PRESETS.find((p) => p.id === presetId)
    if (preset) {
      setSubject(preset.subject)
      setHeadline(preset.headline)
      setBodyText(preset.body)
      setCtaText(preset.ctaText)
      setCtaUrl(preset.ctaUrl)
    }
  }

  // Paste from Clipboard Helper
  const handlePasteClipboard = async (target: 'subject' | 'headline' | 'body') => {
    try {
      const text = await navigator.clipboard.readText()
      if (text) {
        if (target === 'subject') setSubject(text)
        else if (target === 'headline') setHeadline(text)
        else if (target === 'body') setBodyText(text)
        setTestSuccessMessage(`Pasted text from clipboard into ${target}!`)
      }
    } catch (err) {
      setTestErrorMessage('Please use Ctrl+V / Cmd+V to paste.')
    }
  }

  // Template selection handler
  const handleSelectTemplate = (tmplId: string) => {
    setSelectedTemplateId(tmplId)
    const tmpl = TEMPLATE_PRESETS.find((t) => t.id === tmplId)
    if (tmpl) {
      setSubject(tmpl.subject)
      setHeadline(tmpl.headline)
      setBodyText(tmpl.body)
      setCtaText(tmpl.ctaText)
      setCtaUrl(tmpl.ctaUrl)
    }
  }

  // Parse Manual Emails
  const handleParseManualInput = () => {
    if (!manualInput.trim()) return

    const rawTokens = manualInput
      .split(/[\n,;]+/)
      .map((item) => item.trim())
      .filter(Boolean)

    const newItems: RecipientItem[] = []
    const existingEmails = new Set(recipients.map((r) => r.email.toLowerCase()))

    for (const token of rawTokens) {
      // Check if format is "Name <email@domain.com>" or just "email@domain.com"
      const match = token.match(/<([^>]+)>/)
      let email = match ? match[1].trim() : token
      let businessName = match ? token.replace(/<[^>]+>/, '').trim() : ''

      if (email.includes('@') && !existingEmails.has(email.toLowerCase())) {
        existingEmails.add(email.toLowerCase())
        newItems.push({
          email,
          businessName: businessName || email.split('@')[0].replace(/[._-]/g, ' '),
          ownerName: 'Business Owner',
          city: 'Addis Ababa',
          source: 'manual',
        })
      }
    }

    if (newItems.length > 0) {
      setRecipients((prev) => [...prev, ...newItems])
      setManualInput('')
    }
  }

  // Handle CSV Upload
  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setCsvFileName(file.name)
    const reader = new FileReader()

    reader.onload = (event) => {
      const content = event.target?.result as string
      if (!content) return

      const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0)
      if (lines.length < 2) return

      // Determine header columns
      const headers = lines[0].toLowerCase().split(',').map((h) => h.trim().replace(/^["']|["']$/g, ''))
      const emailIdx = headers.findIndex((h) => h.includes('email') || h.includes('mail'))
      const nameIdx = headers.findIndex((h) => h.includes('name') || h.includes('business') || h.includes('company'))
      const ownerIdx = headers.findIndex((h) => h.includes('owner') || h.includes('manager') || h.includes('contact'))
      const cityIdx = headers.findIndex((h) => h.includes('city') || h.includes('location'))
      const catIdx = headers.findIndex((h) => h.includes('cat') || h.includes('type'))

      if (emailIdx === -1) {
        setTestErrorMessage('Could not find an "email" column in the uploaded CSV. Please ensure your CSV header row includes an "email" column.')
        return
      }

      const newRecipients: RecipientItem[] = []
      const existing = new Set(recipients.map((r) => r.email.toLowerCase()))

      for (let i = 1; i < lines.length; i++) {
        // Simple CSV comma splitter handling quotes
        const row = lines[i].split(',').map((cell) => cell.trim().replace(/^["']|["']$/g, ''))
        const email = row[emailIdx]?.trim()

        if (email && email.includes('@') && !existing.has(email.toLowerCase())) {
          existing.add(email.toLowerCase())
          newRecipients.push({
            email,
            businessName: nameIdx !== -1 && row[nameIdx] ? row[nameIdx] : email.split('@')[0],
            ownerName: ownerIdx !== -1 && row[ownerIdx] ? row[ownerIdx] : 'Business Owner',
            city: cityIdx !== -1 && row[cityIdx] ? row[cityIdx] : 'Addis Ababa',
            category: catIdx !== -1 && row[catIdx] ? row[catIdx] : 'Local Business',
            source: 'csv',
          })
        }
      }

      setRecipients((prev) => [...prev, ...newRecipients])
    }

    reader.readAsText(file)
  }

  // Fetch Database Businesses
  const fetchDbBusinesses = async () => {
    setDbLoading(true)
    try {
      const url = `/api/admin/campaigns/recipients?unclaimed=${unclaimedOnly}&search=${encodeURIComponent(dbSearch)}`
      const res = await fetch(url)
      const data = await res.json()
      if (data.success && Array.isArray(data.data)) {
        setDbBusinesses(data.data)
        // By default select all
        setSelectedDbIds(new Set(data.data.map((b: DbBusinessItem) => b.id)))
      }
    } catch (err) {
      console.error('Failed to fetch businesses:', err)
    } finally {
      setDbLoading(false)
    }
  }

  // Add Selected DB Businesses to Recipients
  const handleAddSelectedFromDb = () => {
    const selected = dbBusinesses.filter((b) => selectedDbIds.has(b.id))
    const existing = new Set(recipients.map((r) => r.email.toLowerCase()))
    const newItems: RecipientItem[] = []

    for (const b of selected) {
      if (b.email && b.email.includes('@') && !existing.has(b.email.toLowerCase())) {
        existing.add(b.email.toLowerCase())
        newItems.push({
          email: b.email,
          businessName: b.name,
          ownerName: 'Business Owner',
          city: b.cityName,
          category: b.categoryName,
          source: 'db',
        })
      }
    }

    if (newItems.length > 0) {
      setRecipients((prev) => [...prev, ...newItems])
    }
  }

  // Remove single recipient
  const handleRemoveRecipient = (email: string) => {
    setRecipients((prev) => prev.filter((r) => r.email !== email))
    if (previewRecipientIndex >= recipients.length - 1) {
      setPreviewRecipientIndex(Math.max(0, recipients.length - 2))
    }
  }

  // Clear all recipients (opens custom modal)
  const handleClearRecipients = () => {
    setShowClearConfirmModal(true)
  }

  // Insert token helper
  const handleInsertToken = (token: string, targetField: 'subject' | 'body') => {
    if (targetField === 'subject') {
      setSubject((prev) => `${prev} {{${token}}}`)
    } else {
      setBodyText((prev) => `${prev} {{${token}}}`)
    }
  }

  // Selected sample recipient for preview
  const activePreviewRecipient = useMemo(() => {
    if (recipients.length > 0 && recipients[previewRecipientIndex]) {
      return recipients[previewRecipientIndex]
    }
    return {
      email: 'manager@examplebole.et',
      businessName: "Kaldi's Cafe & Bistro Bole",
      ownerName: 'Ato Abebe',
      city: 'Addis Ababa',
      category: 'Cafe & Restaurant',
    }
  }, [recipients, previewRecipientIndex])

  // Computed Token Replacements for Preview
  const previewData = useMemo(() => {
    const tokens = {
      businessName: activePreviewRecipient.businessName || 'Your Business',
      ownerName: activePreviewRecipient.ownerName || 'Business Owner',
      city: activePreviewRecipient.city || 'Addis Ababa',
      category: activePreviewRecipient.category || 'Local Business',
      actionUrl: ctaUrl?.startsWith('http')
        ? ctaUrl
        : `https://helloet.devvoltz.com${ctaUrl || '/auth/register?ref=campaign'}`,
    }

    const replace = (text: string) =>
      text
        .replace(/\{\{\s*business_name\s*\}\}/gi, tokens.businessName)
        .replace(/\{\{\s*owner_name\s*\}\}/gi, tokens.ownerName)
        .replace(/\{\{\s*city\s*\}\}/gi, tokens.city)
        .replace(/\{\{\s*category\s*\}\}/gi, tokens.category)
        .replace(/\{\{\s*action_url\s*\}\}/gi, tokens.actionUrl)

    return {
      subject: replace(subject),
      headline: replace(headline),
      body: replace(bodyText),
      ctaText: ctaText || 'Add Your Business Free',
      ctaUrl: tokens.actionUrl,
    }
  }, [activePreviewRecipient, subject, headline, bodyText, ctaText, ctaUrl])

  // Fetch Campaign Analytics
  const fetchAnalytics = async () => {
    setAnalyticsLoading(true)
    try {
      const res = await fetch('/api/admin/campaigns/analytics')
      const data = await res.json()
      if (data.success && data.data) {
        setAnalyticsData(data.data)
      }
    } catch (err) {
      console.error('Failed to load campaign analytics:', err)
    } finally {
      setAnalyticsLoading(false)
    }
  }

  // Load analytics on component mount
  useEffect(() => {
    fetchAnalytics()
  }, [])

  // Export Sent Logs as CSV
  const handleExportSentLogs = () => {
    if (!analyticsData || !analyticsData.allSentEmails.length) {
      setTestErrorMessage('No sent email logs available to export.')
      return
    }

    const headers = ['Email', 'Business Name', 'Owner Name', 'City', 'Category', 'Status', 'Sent Date', 'Error']
    const rows = analyticsData.allSentEmails.map((item) => [
      `"${item.email}"`,
      `"${item.businessName || ''}"`,
      `"${item.ownerName || ''}"`,
      `"${item.city || ''}"`,
      `"${item.category || ''}"`,
      `"${item.status}"`,
      `"${new Date(item.sentAt).toLocaleString()}"`,
      `"${item.error || ''}"`,
    ])

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `helloet-campaign-sent-emails-${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // Filtered Sent Emails for Analytics Table
  const filteredSentEmails = useMemo(() => {
    if (!analyticsData?.allSentEmails) return []
    return analyticsData.allSentEmails.filter((item) => {
      const q = sentLogSearch.toLowerCase().trim()
      const matchSearch =
        !q ||
        item.email.toLowerCase().includes(q) ||
        (item.businessName && item.businessName.toLowerCase().includes(q)) ||
        (item.city && item.city.toLowerCase().includes(q)) ||
        (item.category && item.category.toLowerCase().includes(q))

      const matchStatus =
        sentLogStatusFilter === 'ALL' || item.status === sentLogStatusFilter

      return matchSearch && matchStatus
    })
  }, [analyticsData, sentLogSearch, sentLogStatusFilter])

  // Handle Send Test Email
  const handleSendTestEmail = async () => {
    if (!testEmail || !testEmail.includes('@')) {
      setTestErrorMessage('Please enter a valid email address to receive the test preview.')
      return
    }

    setIsSendingTest(true)
    setTestSuccessMessage(null)
    setTestErrorMessage(null)

    try {
      const res = await fetch('/api/admin/campaigns/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testEmail,
          subject,
          headline,
          bodyText,
          ctaText,
          ctaUrl,
          templateId: selectedTemplateId,
          templateName: TEMPLATE_PRESETS.find((t) => t.id === selectedTemplateId)?.name || 'Test Preview',
        }),
      })

      const data = await res.json()
      if (data.success) {
        setTestSuccessMessage(data.message || `Test email successfully dispatched to ${testEmail}!`)
        fetchAnalytics()
      } else {
        setTestErrorMessage(data.error || 'Failed to dispatch test email.')
      }
    } catch (err: any) {
      setTestErrorMessage(err.message || 'Network error sending test email.')
    } finally {
      setIsSendingTest(false)
    }
  }

  // Handle Launch Campaign Button Click
  const handleStartBroadcast = () => {
    if (recipients.length === 0) {
      setTestErrorMessage('Please add at least one recipient to the campaign audience first.')
      return
    }
    setShowConfirmModal(true)
  }

  // Execute Bulk Broadcast after modal confirmation
  const executeBroadcast = async () => {
    setIsBroadcasting(true)
    setBroadcastProgress(10)
    setBroadcastSummary(null)

    try {
      const res = await fetch('/api/admin/campaigns/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipients,
          subject,
          headline,
          bodyText,
          ctaText,
          ctaUrl,
          templateId: selectedTemplateId,
          templateName: TEMPLATE_PRESETS.find((t) => t.id === selectedTemplateId)?.name || 'Custom Broadcast',
        }),
      })

      const data = await res.json()
      if (data.success) {
        setBroadcastProgress(100)
        setBroadcastSummary(data)
        setShowLogModal(true)
        fetchAnalytics()
      } else {
        setTestErrorMessage(`Campaign dispatch error: ${data.error || 'Unknown error'}`)
      }
    } catch (err: any) {
      setTestErrorMessage(`Network error during campaign dispatch: ${err.message}`)
    } finally {
      setIsBroadcasting(false)
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#DCFCE7] text-[#16A34A]">
              <Send className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
              Business Outreach & Email Campaigns
            </h1>
          </div>
          <p className="text-sm text-[#64748B] mt-1.5">
            Invite Ethiopian business owners to register, claim their listing, and get discovered on HelloET.
          </p>
        </div>

        {/* Global Action Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-1.5">
            <Mail className="w-4 h-4 text-[#64748B]" />
            <input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="Test email address"
              className="text-xs bg-transparent border-none outline-none text-[#0F172A] w-44 placeholder:text-[#94A3B8]"
            />
            <button
              onClick={handleSendTestEmail}
              disabled={isSendingTest}
              className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#E2E8F0] hover:bg-[#CBD5E1] text-[#334155] transition-colors disabled:opacity-50 flex items-center gap-1.5"
            >
              {isSendingTest ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
              Send Test
            </button>
          </div>

          {/* Analytics Button */}
          <button
            onClick={() => {
              setActiveMainTab(activeMainTab === 'analytics' ? 'studio' : 'analytics')
              if (activeMainTab !== 'analytics') fetchAnalytics()
            }}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 border ${
              activeMainTab === 'analytics'
                ? 'bg-[#0F172A] text-white border-[#0F172A] shadow-sm'
                : 'bg-white hover:bg-[#F8FAFC] text-[#334155] border-[#CBD5E1]'
            }`}
          >
            <BarChart3 className={`w-4 h-4 ${activeMainTab === 'analytics' ? 'text-[#4ADE80]' : 'text-[#16A34A]'}`} />
            <span>Analytics</span>
            {analyticsData && (
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  activeMainTab === 'analytics' ? 'bg-white/20 text-white' : 'bg-[#DCFCE7] text-[#16A34A]'
                }`}
              >
                {analyticsData.totalDelivered} sent
              </span>
            )}
          </button>

          <button
            onClick={handleStartBroadcast}
            disabled={isBroadcasting || recipients.length === 0}
            className="px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold shadow-sm shadow-[#16A34A]/25 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isBroadcasting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Broadcasting...
              </>
            ) : (
              <>
                <Flame className="w-4 h-4 text-[#FEF08A]" />
                Launch Campaign ({recipients.length})
              </>
            )}
          </button>
        </div>
      </div>

      {/* Sub-Navigation View Switcher Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2">
        <button
          onClick={() => setActiveMainTab('studio')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeMainTab === 'studio'
              ? 'bg-[#16A34A] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
          }`}
        >
          <Send className="w-3.5 h-3.5" />
          Campaign Studio
        </button>
        <button
          onClick={() => {
            setActiveMainTab('analytics')
            fetchAnalytics()
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeMainTab === 'analytics'
              ? 'bg-[#16A34A] text-white shadow-xs'
              : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Analytics & Sent History
          {analyticsData && (
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
                activeMainTab === 'analytics' ? 'bg-white/20 text-white' : 'bg-[#DCFCE7] text-[#16A34A]'
              }`}
            >
              {analyticsData.totalDelivered} sent
            </span>
          )}
        </button>
      </div>

      {/* Notification Alerts */}
      {testSuccessMessage && (
        <div className="bg-[#DCFCE7] border border-[#86EFAC] rounded-xl p-4 flex items-center justify-between text-sm text-[#166534]">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-[#16A34A]" />
            <span>{testSuccessMessage}</span>
          </div>
          <button onClick={() => setTestSuccessMessage(null)} className="text-[#166534] hover:text-[#14532D]">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {testErrorMessage && (
        <div className="bg-[#FEE2E2] border border-[#FCA5A5] rounded-xl p-4 flex items-center justify-between text-sm text-[#991B1B]">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-[#DC2626]" />
            <span>{testErrorMessage}</span>
          </div>
          <button onClick={() => setTestErrorMessage(null)} className="text-[#991B1B] hover:text-[#7F1D1D]">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {activeMainTab === 'studio' ? (
        /* Main Studio 3-Column / Grid Layout */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Audience Management (lg:col-span-4) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#16A34A]" />
                <h2 className="text-base font-bold text-[#0F172A]">Target Audience</h2>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#16A34A]">
                {recipients.length} Recipient{recipients.length !== 1 ? 's' : ''}
              </span>
            </div>

            {/* Sourcing Tabs */}
            <div className="grid grid-cols-3 gap-1 bg-[#F1F5F9] p-1 rounded-xl text-xs font-semibold text-[#64748B]">
              <button
                onClick={() => setAudienceMode('manual')}
                className={`py-1.5 rounded-lg transition-all ${
                  audienceMode === 'manual' ? 'bg-white text-[#0F172A] shadow-xs' : 'hover:text-[#0F172A]'
                }`}
              >
                Paste Emails
              </button>
              <button
                onClick={() => setAudienceMode('csv')}
                className={`py-1.5 rounded-lg transition-all ${
                  audienceMode === 'csv' ? 'bg-white text-[#0F172A] shadow-xs' : 'hover:text-[#0F172A]'
                }`}
              >
                Upload CSV
              </button>
              <button
                onClick={() => {
                  setAudienceMode('db')
                  if (dbBusinesses.length === 0) fetchDbBusinesses()
                }}
                className={`py-1.5 rounded-lg transition-all ${
                  audienceMode === 'db' ? 'bg-white text-[#0F172A] shadow-xs' : 'hover:text-[#0F172A]'
                }`}
              >
                From DB
              </button>
            </div>

            {/* TAB 1: Manual Input */}
            {audienceMode === 'manual' && (
              <div className="space-y-3">
                <p className="text-xs text-[#64748B]">
                  Paste multiple emails separated by commas or newlines. Format: <code className="text-[#16A34A]">hotel@gmail.com</code> or <code className="text-[#16A34A]">Kaldis &lt;kaldis@gmail.com&gt;</code>
                </p>
                <textarea
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder="cafe@ethio.et&#10;Bole Hotel &lt;bolehotel@gmail.com&gt;&#10;clinica@yahoo.com"
                  rows={4}
                  className="w-full text-xs font-mono p-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl outline-none focus:border-[#16A34A] focus:ring-1 focus:ring-[#16A34A] resize-none"
                />
                <button
                  onClick={handleParseManualInput}
                  disabled={!manualInput.trim()}
                  className="w-full py-2 bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold rounded-xl transition-colors disabled:opacity-50"
                >
                  Add to Campaign List
                </button>
              </div>
            )}

            {/* TAB 2: CSV Upload */}
            {audienceMode === 'csv' && (
              <div className="space-y-3">
                <p className="text-xs text-[#64748B]">
                  Upload a spreadsheet (.csv) containing at least an <strong>email</strong> column. Optional columns: <code>business_name</code>, <code>owner_name</code>, <code>city</code>.
                </p>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".csv,text/csv"
                  onChange={handleCsvUpload}
                  className="hidden"
                />
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-[#CBD5E1] hover:border-[#16A34A] bg-[#F8FAFC] hover:bg-[#F0FDF4] rounded-xl p-5 text-center cursor-pointer transition-colors"
                >
                  <Upload className="w-6 h-6 text-[#16A34A] mx-auto mb-2" />
                  <span className="text-xs font-semibold text-[#0F172A] block">
                    {csvFileName || 'Click to choose .CSV file'}
                  </span>
                  <span className="text-[11px] text-[#94A3B8] mt-1 block">Supports export from Excel or Google Sheets</span>
                </div>
              </div>
            )}

            {/* TAB 3: Database Directory Listings */}
            {audienceMode === 'db' && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={dbSearch}
                      onChange={(e) => setDbSearch(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && fetchDbBusinesses()}
                      placeholder="Search DB..."
                      className="w-full text-xs pl-8 pr-2 py-1.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg outline-none focus:border-[#16A34A]"
                    />
                  </div>
                  <button
                    onClick={fetchDbBusinesses}
                    disabled={dbLoading}
                    className="p-1.5 rounded-lg bg-[#E2E8F0] hover:bg-[#CBD5E1] text-[#334155] transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${dbLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs text-[#64748B]">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={unclaimedOnly}
                      onChange={(e) => setUnclaimedOnly(e.target.checked)}
                      className="rounded text-[#16A34A] focus:ring-[#16A34A]"
                    />
                    <span>Unclaimed only</span>
                  </label>
                  <span>{dbBusinesses.length} found</span>
                </div>

                {/* Businesses list scrollable */}
                <div className="max-h-48 overflow-y-auto border border-[#E2E8F0] rounded-xl divide-y divide-[#F1F5F9] bg-[#F8FAFC]">
                  {dbBusinesses.length === 0 ? (
                    <div className="p-4 text-center text-xs text-[#94A3B8]">
                      {dbLoading ? 'Loading businesses...' : 'No businesses with emails found.'}
                    </div>
                  ) : (
                    dbBusinesses.map((b) => (
                      <label
                        key={b.id}
                        className="p-2.5 flex items-start gap-2 text-xs hover:bg-white cursor-pointer transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={selectedDbIds.has(b.id)}
                          onChange={(e) => {
                            const next = new Set(selectedDbIds)
                            if (e.target.checked) next.add(b.id)
                            else next.delete(b.id)
                            setSelectedDbIds(next)
                          }}
                          className="mt-0.5 rounded text-[#16A34A] focus:ring-[#16A34A]"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-[#0F172A] truncate">{b.name}</div>
                          <div className="text-[11px] text-[#64748B] truncate">{b.email}</div>
                          <div className="flex items-center gap-2 mt-0.5 text-[10px] text-[#94A3B8]">
                            <span>{b.cityName}</span>
                            <span>•</span>
                            <span>{b.categoryName}</span>
                          </div>
                        </div>
                      </label>
                    ))
                  )}
                </div>

                <button
                  onClick={handleAddSelectedFromDb}
                  disabled={selectedDbIds.size === 0}
                  className="w-full py-2 bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold rounded-xl transition-colors disabled:opacity-50"
                >
                  Import {selectedDbIds.size} Selected from DB
                </button>
              </div>
            )}

            {/* Audience List Preview & Clear */}
            {recipients.length > 0 && (
              <div className="pt-3 border-t border-[#F1F5F9] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#334155]">Campaign Audience ({recipients.length})</span>
                  <button
                    onClick={handleClearRecipients}
                    className="text-[#EF4444] hover:text-[#DC2626] font-semibold flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Clear
                  </button>
                </div>

                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {recipients.map((r, idx) => (
                    <div
                      key={`${r.email}-${idx}`}
                      className={`p-2 rounded-lg border text-xs flex items-center justify-between gap-2 transition-colors ${
                        previewRecipientIndex === idx
                          ? 'bg-[#F0FDF4] border-[#86EFAC]'
                          : 'bg-white border-[#E2E8F0]'
                      }`}
                    >
                      <button
                        onClick={() => setPreviewRecipientIndex(idx)}
                        className="text-left flex-1 min-w-0"
                      >
                        <div className="font-semibold text-[#0F172A] truncate">
                          {r.businessName || 'Business'}
                        </div>
                        <div className="text-[11px] text-[#64748B] truncate">{r.email}</div>
                      </button>
                      <button
                        onClick={() => handleRemoveRecipient(r.email)}
                        className="text-[#94A3B8] hover:text-[#EF4444] p-1 rounded-md"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center Column: Template & Message Composer (lg:col-span-4) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#16A34A]" />
                <h2 className="text-base font-bold text-[#0F172A]">Email Content & Preset</h2>
              </div>
            </div>

            {/* Mode Switcher: Common Massive Email vs Personalized Tokens */}
            <div className="grid grid-cols-2 gap-1 bg-[#F1F5F9] p-1 rounded-xl text-xs font-semibold text-[#64748B]">
              <button
                type="button"
                onClick={() => {
                  setContentMode('common')
                  handleSelectCommonPreset('common_massive_invite')
                }}
                className={`py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  contentMode === 'common'
                    ? 'bg-white text-[#0F172A] shadow-xs font-bold'
                    : 'hover:text-[#0F172A]'
                }`}
              >
                <Copy className="w-3.5 h-3.5 text-[#16A34A]" />
                <span>Common (Massive)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setContentMode('personalized')
                  handleSelectTemplate(TEMPLATE_PRESETS[0].id)
                }}
                className={`py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  contentMode === 'personalized'
                    ? 'bg-white text-[#0F172A] shadow-xs font-bold'
                    : 'hover:text-[#0F172A]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-[#0284C7]" />
                <span>Personalized</span>
              </button>
            </div>

            {/* Mode-Specific Presets & Helpers */}
            {contentMode === 'common' ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#334155] block">Choose Massive Broadcast Preset:</label>
                  <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                    Universal / Copy-Paste
                  </span>
                </div>
                <div className="space-y-1.5">
                  {COMMON_MASSIVE_PRESETS.map((tmpl) => (
                    <button
                      key={tmpl.id}
                      type="button"
                      onClick={() => handleSelectCommonPreset(tmpl.id)}
                      className={`w-full p-2.5 rounded-xl border text-left text-xs transition-all flex items-center justify-between ${
                        selectedCommonPresetId === tmpl.id
                          ? 'border-[#16A34A] bg-[#F0FDF4] text-[#166534] shadow-xs'
                          : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#334155]'
                      }`}
                    >
                      <div className="pr-2">
                        <div className="font-semibold text-[#0F172A]">{tmpl.name}</div>
                        <div className="text-[10px] text-gray-500 font-normal line-clamp-1">{tmpl.description}</div>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${tmpl.badgeColor}`}>
                        {tmpl.badge}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-800 text-[11px] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    <strong>Common / Massive Mode:</strong> Standardized copy ready to send to hundreds of emails at once without requiring recipient names or city variables. Select a preset above or paste your custom copy below!
                  </span>
                </div>
              </div>
            ) : (
              <>
                {/* Template Presets */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-[#334155] block">Choose High-Converting Template:</label>
                  <div className="space-y-1.5">
                    {TEMPLATE_PRESETS.map((tmpl) => (
                      <button
                        key={tmpl.id}
                        type="button"
                        onClick={() => handleSelectTemplate(tmpl.id)}
                        className={`w-full p-2.5 rounded-xl border text-left text-xs transition-all flex items-center justify-between ${
                          selectedTemplateId === tmpl.id
                            ? 'border-[#16A34A] bg-[#F0FDF4] text-[#166534] shadow-xs'
                            : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#334155]'
                        }`}
                      >
                        <span className="font-semibold text-[#0F172A]">{tmpl.name}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${tmpl.badgeColor}`}>
                          {tmpl.badge}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Token Tags Bar */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-[#64748B] block">Personalization Tokens:</label>
                  <div className="flex flex-wrap gap-1.5">
                    {['business_name', 'owner_name', 'city', 'category', 'action_url'].map((tok) => (
                      <button
                        key={tok}
                        type="button"
                        onClick={() => handleInsertToken(tok, 'body')}
                        className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#334155] transition-colors"
                      >
                        + &#123;&#123;{tok}&#125;&#125;
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Subject Line */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#334155] block">Email Subject:</label>
                <button
                  type="button"
                  onClick={() => handlePasteClipboard('subject')}
                  className="text-[10px] font-medium text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded-md flex items-center gap-1 transition-colors"
                  title="Paste from clipboard"
                >
                  <Copy className="w-3 h-3" />
                  <span>Paste</span>
                </button>
              </div>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Enter email subject line..."
                className="w-full text-xs font-medium p-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl outline-none focus:border-[#16A34A] focus:ring-1 focus:ring-[#16A34A]"
              />
            </div>

            {/* Headline */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#334155] block">Email Headline:</label>
                <button
                  type="button"
                  onClick={() => handlePasteClipboard('headline')}
                  className="text-[10px] font-medium text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded-md flex items-center gap-1 transition-colors"
                  title="Paste from clipboard"
                >
                  <Copy className="w-3 h-3" />
                  <span>Paste</span>
                </button>
              </div>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Enter email banner headline..."
                className="w-full text-xs font-medium p-2.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl outline-none focus:border-[#16A34A] focus:ring-1 focus:ring-[#16A34A]"
              />
            </div>

            {/* Body Text */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#334155] block">Message Body:</label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handlePasteClipboard('body')}
                    className="text-[10px] font-medium text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded-md flex items-center gap-1 transition-colors"
                    title="Paste from clipboard"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Paste</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(bodyText)
                      setTestSuccessMessage('Copied body text to clipboard!')
                    }}
                    className="text-[10px] font-medium text-gray-600 hover:text-gray-800 bg-gray-100 hover:bg-gray-200 px-2 py-0.5 rounded-md flex items-center gap-1 transition-colors"
                    title="Copy current body to clipboard"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </button>
                </div>
              </div>
              <textarea
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                rows={9}
                placeholder="Enter or paste full email message body..."
                className="w-full text-xs font-normal p-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl outline-none focus:border-[#16A34A] focus:ring-1 focus:ring-[#16A34A] resize-none leading-relaxed"
              />
            </div>

            {/* CTA Settings */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#F1F5F9]">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#64748B] block">Button Text:</label>
                <input
                  type="text"
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  className="w-full text-xs p-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg outline-none focus:border-[#16A34A]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#64748B] block">Button Target URL:</label>
                <input
                  type="text"
                  value={ctaUrl}
                  onChange={(e) => setCtaUrl(e.target.value)}
                  className="w-full text-xs p-2 bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg outline-none focus:border-[#16A34A]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Interactive Email Simulator (lg:col-span-4) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Laptop className="w-4 h-4 text-[#16A34A]" />
                <h2 className="text-base font-bold text-[#0F172A]">Live Email Simulator</h2>
              </div>

              {/* Viewport Toggle */}
              <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-lg">
                <button
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1 rounded-md transition-all ${
                    previewDevice === 'desktop' ? 'bg-white text-[#16A34A] shadow-xs' : 'text-[#64748B]'
                  }`}
                  title="Desktop View"
                >
                  <Laptop className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1 rounded-md transition-all ${
                    previewDevice === 'mobile' ? 'bg-white text-[#16A34A] shadow-xs' : 'text-[#64748B]'
                  }`}
                  title="Mobile View"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Email Meta Info Card */}
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3 text-[11px] space-y-1">
              <div className="flex gap-2">
                <span className="text-[#64748B] font-semibold w-12">From:</span>
                <span className="text-[#0F172A]">HelloET Platform &lt;devvoltzcompany@gmail.com&gt;</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex gap-2">
                  <span className="text-[#64748B] font-semibold w-12">To:</span>
                  <span className="text-[#0F172A] font-medium">{activePreviewRecipient.email}</span>
                </div>
                {contentMode === 'common' && (
                  <span className="text-[9px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full border border-emerald-200 shrink-0">
                    Common Mode
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <span className="text-[#64748B] font-semibold w-12">Subject:</span>
                <span className="text-[#16A34A] font-bold truncate">{previewData.subject}</span>
              </div>
            </div>

            {/* Simulated Frame */}
            <div className="flex justify-center bg-[#F1F5F9] p-3 rounded-2xl border border-[#E2E8F0] overflow-hidden">
              <div
                className={`transition-all duration-300 bg-white rounded-xl shadow-md border border-[#E2E8F0] overflow-hidden ${
                  previewDevice === 'mobile' ? 'w-[320px]' : 'w-full'
                }`}
              >
                {/* Brand Banner with Real HelloET Logo */}
                <div className="bg-gradient-to-br from-[#16A34A] to-[#15803D] p-5 text-center text-white">
                  <div className="flex justify-center mb-2">
                    <Image
                      src="/HELLOTLOGO.png"
                      alt="HelloET Platform Logo"
                      width={65}
                      height={79}
                      className="h-16 w-auto object-contain drop-shadow-md"
                    />
                  </div>
                  <h3 className="font-extrabold text-sm tracking-tight text-white m-0">
                    HelloET Platform
                  </h3>
                  <p className="text-[9px] font-semibold text-[#DCFCE7] uppercase tracking-wider mt-0.5">
                    Ethiopia's Smart Local Discovery
                  </p>
                </div>

                {/* Email Body Content */}
                <div className="p-4 space-y-3.5 text-xs text-[#334155] leading-relaxed">
                  <h4 className="font-bold text-sm text-[#0F172A] leading-snug">
                    {previewData.headline}
                  </h4>

                  <div className="whitespace-pre-line text-xs text-[#475569] leading-relaxed">
                    {previewData.body}
                  </div>

                  {/* Primary CTA Button */}
                  <div className="py-2 text-center">
                    <a
                      href={previewData.ctaUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 bg-[#16A34A] text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md shadow-[#16A34A]/30 hover:bg-[#15803D] transition-colors"
                    >
                      {previewData.ctaText}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  {/* Value Proposition Box */}
                  <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl p-3 text-[11px] text-[#166534] space-y-1.5">
                    <div className="font-bold uppercase tracking-wider text-[10px]">
                      Why Join HelloET Today?
                    </div>
                    <div>✓ <strong>100% Free Listing:</strong> 0% commission on discovery.</div>
                    <div>✓ <strong>Direct Calls:</strong> Customers call your phone or message via Telegram.</div>
                    <div>✓ <strong>Maps & Hours:</strong> Pin exact location in Addis Ababa.</div>
                    <div>✓ <strong>AI Recommendations:</strong> Auto-featured in HelloET AI answers.</div>
                  </div>

                  <p className="text-[10px] text-[#94A3B8] text-center pt-1">
                    Takes less than 2 minutes • No paperwork required
                  </p>
                </div>

                {/* Footer with Real DevVoltz Logo */}
                <div className="bg-[#F8FAFC] border-t border-[#E2E8F0] p-4 text-center text-[10px] text-[#94A3B8] space-y-1.5">
                  <div className="flex justify-center mb-1">
                    <Image
                      src="/devvoltz-logo.jpg"
                      alt="DevVoltz Technology Logo"
                      width={48}
                      height={48}
                      className="w-12 h-12 rounded-xl border border-[#E2E8F0] shadow-xs object-cover"
                    />
                  </div>
                  <div className="font-bold text-[#1E293B] text-xs">DevVoltz Technology</div>
                  <div className="text-[9px] font-semibold text-[#2563EB] tracking-wider uppercase">
                    Where Ideas Become Digital Reality
                  </div>
                  <div>Addis Ababa, Ethiopia • Support: <span className="text-[#16A34A]">devvoltzcompany@gmail.com</span></div>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
      ) : (
        /* Analytics View */
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Analytics Header Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm">
            <div>
              <h2 className="text-lg font-bold text-[#0F172A]">Campaign Delivery & Outreach Intelligence</h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Track sent email history, delivery health, and merchant acquisition metrics in real-time.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                onClick={fetchAnalytics}
                disabled={analyticsLoading}
                className="px-3 py-2 rounded-xl border border-[#CBD5E1] hover:bg-[#F8FAFC] text-xs font-semibold text-[#334155] transition-colors flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${analyticsLoading ? 'animate-spin text-[#16A34A]' : ''}`} />
                Refresh Data
              </button>
              <button
                onClick={handleExportSentLogs}
                className="px-3.5 py-2 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <Download className="w-3.5 h-3.5 text-[#4ADE80]" />
                Export CSV Logs
              </button>
            </div>
          </div>

          {/* 4 Metric KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1 */}
            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider">Total Delivered</span>
                <span className="w-8 h-8 rounded-xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
                  <Mail className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-extrabold text-[#0F172A]">
                {analyticsData?.totalDelivered ?? 0}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[#16A34A] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{analyticsData?.totalEmailsSent ?? 0} Total Attempted</span>
              </div>
            </div>

            {/* Card 2 */}
            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider">Delivery Rate</span>
                <span className="w-8 h-8 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-extrabold text-[#0F172A]">
                {analyticsData?.deliveryRate ?? 100}%
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[#0284C7] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>High SMTP Deliverability</span>
              </div>
            </div>

            {/* Card 3 */}
            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider">Unique Merchants</span>
                <span className="w-8 h-8 rounded-xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-extrabold text-[#0F172A]">
                {analyticsData?.uniqueBusinessesReached ?? 0}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[#D97706] font-semibold">
                <Users className="w-3.5 h-3.5" />
                <span>Addis Ababa & Regions</span>
              </div>
            </div>

            {/* Card 4 */}
            <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider">Broadcast Batches</span>
                <span className="w-8 h-8 rounded-xl bg-[#F3E8FF] text-[#9333EA] flex items-center justify-center">
                  <BarChart3 className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-extrabold text-[#0F172A]">
                {analyticsData?.totalCampaigns ?? 0}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-[#9333EA] font-semibold">
                <Flame className="w-3.5 h-3.5" />
                <span>Active Growth Pipeline</span>
              </div>
            </div>
          </div>

          {/* Row 2: Template Breakdown & Recent Batches */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Template Distribution (lg:col-span-5) */}
            <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-[#16A34A]" />
                  <h3 className="text-sm font-bold text-[#0F172A]">Template Distribution</h3>
                </div>
                <span className="text-xs text-[#64748B]">By Volume</span>
              </div>

              <div className="space-y-3 pt-1">
                {analyticsData?.templateStats && analyticsData.templateStats.length > 0 ? (
                  analyticsData.templateStats.map((tmpl, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#334155]">{tmpl.name}</span>
                        <span className="font-mono text-[#64748B]">{tmpl.count} sent ({tmpl.percentage}%)</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#16A34A] to-[#22C55E] rounded-full transition-all duration-500"
                          style={{ width: `${tmpl.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-4 text-center text-xs text-[#94A3B8]">
                    No template data recorded yet.
                  </div>
                )}
              </div>
            </div>

            {/* Recent Campaigns Batches (lg:col-span-7) */}
            <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#16A34A]" />
                  <h3 className="text-sm font-bold text-[#0F172A]">Recent Broadcast Batches</h3>
                </div>
                <span className="text-xs text-[#64748B]">{analyticsData?.recentCampaigns.length ?? 0} batches</span>
              </div>

              <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                {analyticsData?.recentCampaigns && analyticsData.recentCampaigns.length > 0 ? (
                  analyticsData.recentCampaigns.map((camp) => (
                    <div
                      key={camp.id}
                      className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-[#0F172A] truncate">{camp.subject}</div>
                        <div className="text-[11px] text-[#64748B] mt-0.5 flex items-center gap-2">
                          <span className="text-[#16A34A] font-medium">{camp.templateName || 'Campaign'}</span>
                          <span>•</span>
                          <span>{new Date(camp.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className="font-bold text-[#16A34A]">{camp.sentCount} delivered</span>
                        {camp.failedCount > 0 && (
                          <div className="text-[10px] text-[#DC2626] font-semibold">{camp.failedCount} failed</div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-4 text-center text-xs text-[#94A3B8]">
                    No recent campaign broadcasts recorded.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Row 3: Sent Emails Directory Table */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">Sent Outreach Directory</h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Detailed inspection of every merchant email dispatched from HelloET.
                </p>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={sentLogSearch}
                    onChange={(e) => setSentLogSearch(e.target.value)}
                    placeholder="Search by business, email, city..."
                    className="text-xs pl-8 pr-3 py-1.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl outline-none focus:border-[#16A34A] w-60"
                  />
                </div>

                <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-xl text-xs font-semibold text-[#64748B]">
                  {(['ALL', 'SENT', 'FAILED'] as const).map((st) => (
                    <button
                      key={st}
                      onClick={() => setSentLogStatusFilter(st)}
                      className={`px-2.5 py-1 rounded-lg transition-all ${
                        sentLogStatusFilter === st
                          ? 'bg-white text-[#0F172A] shadow-xs'
                          : 'hover:text-[#0F172A]'
                      }`}
                    >
                      {st === 'ALL' ? 'All' : st === 'SENT' ? 'Delivered' : 'Failed'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Sent Emails Table */}
            <div className="border border-[#E2E8F0] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B] font-semibold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Business & Recipient</th>
                      <th className="py-3 px-4">City / Category</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Dispatch Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {filteredSentEmails.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-[#94A3B8]">
                          No sent email records match your filter criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredSentEmails.map((item) => (
                        <tr key={item.id} className="hover:bg-[#F8FAFC] transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-[#0F172A]">{item.businessName}</div>
                            <div className="font-mono text-[11px] text-[#64748B]">{item.email}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-[#334155]">{item.city || 'Ethiopia'}</div>
                            <div className="text-[11px] text-[#94A3B8]">{item.category || 'Local Business'}</div>
                          </td>
                          <td className="py-3 px-4">
                            {item.status === 'SENT' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#DCFCE7] text-[#16A34A] border border-[#86EFAC]">
                                <Check className="w-3 h-3" /> Delivered
                              </span>
                            ) : (
                              <span
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FEE2E2] text-[#DC2626] border border-[#FCA5A5]"
                                title={item.error}
                              >
                                Failed: {item.error || 'Bounce'}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-[#64748B] font-mono text-[11px]">
                            {new Date(item.sentAt).toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[#64748B] pt-1">
              <span>Showing {filteredSentEmails.length} of {analyticsData?.allSentEmails.length ?? 0} dispatched emails</span>
              <button
                onClick={handleExportSentLogs}
                className="text-[#16A34A] hover:text-[#15803D] font-bold flex items-center gap-1"
              >
                <Download className="w-3 h-3" /> Download Excel/CSV Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Styled Campaign Launch Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-[#E2E8F0] space-y-5 animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#16A34A] to-[#22C55E] flex items-center justify-center text-white shadow-lg shadow-[#16A34A]/25 flex-shrink-0">
                  <Flame className="w-6 h-6 text-[#FEF08A]" />
                </div>
                <div>
                  <h3 className="font-extrabold text-xl text-[#0F172A] tracking-tight">
                    Ready to Launch Campaign?
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Review and confirm your broadcast before sending
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="text-[#94A3B8] hover:text-[#0F172A] p-1.5 rounded-xl hover:bg-[#F1F5F9] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Campaign Summary Card */}
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                <div>
                  <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider block">Target Audience</span>
                  <span className="text-base font-extrabold text-[#0F172A]">
                    {recipients.length} {recipients.length === 1 ? 'Business Recipient' : 'Business Recipients'}
                  </span>
                </div>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#16A34A] border border-[#86EFAC]">
                  Ready to Dispatch
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-white p-2.5 rounded-xl border border-[#E2E8F0]">
                  <span className="text-[#94A3B8] block text-[10px] uppercase font-semibold">Template</span>
                  <span className="font-bold text-[#334155] truncate block mt-0.5">
                    {TEMPLATE_PRESETS.find((t) => t.id === selectedTemplateId)?.name || 'Custom Template'}
                  </span>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-[#E2E8F0]">
                  <span className="text-[#94A3B8] block text-[10px] uppercase font-semibold">Sender Account</span>
                  <span className="font-bold text-[#334155] truncate block mt-0.5">
                    devvoltzcompany@gmail.com
                  </span>
                </div>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-[#E2E8F0] text-xs">
                <span className="text-[#94A3B8] block text-[10px] uppercase font-semibold">Subject Line</span>
                <span className="font-semibold text-[#16A34A] block truncate mt-0.5">
                  {previewData.subject}
                </span>
              </div>
            </div>

            {/* Safety & Deliverability Checkmarks */}
            <div className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-2xl p-3.5 space-y-2 text-xs text-[#166534]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A] flex-shrink-0" />
                <span><strong>Real Logos Attached:</strong> HelloET banner emblem + DevVoltz footer signature.</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A] flex-shrink-0" />
                <span><strong>Anti-Spam Throttle:</strong> 250ms safe pacing between sends to protect sender score.</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A] flex-shrink-0" />
                <span><strong>Personalization:</strong> Business name and claim links auto-personalized.</span>
              </div>
            </div>

            {/* Recipient Preview Snippet */}
            {recipients.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider block">
                  Target Preview (First {Math.min(3, recipients.length)}):
                </span>
                <div className="max-h-24 overflow-y-auto space-y-1 bg-[#F8FAFC] p-2 rounded-xl border border-[#E2E8F0]">
                  {recipients.slice(0, 3).map((r, i) => (
                    <div key={i} className="flex items-center justify-between text-xs text-[#334155]">
                      <span className="font-semibold truncate max-w-[180px]">{r.businessName || 'Business'}</span>
                      <span className="font-mono text-[11px] text-[#64748B]">{r.email}</span>
                    </div>
                  ))}
                  {recipients.length > 3 && (
                    <div className="text-[10px] text-[#94A3B8] text-center pt-0.5">
                      + {recipients.length - 3} more recipient{recipients.length - 3 !== 1 ? 's' : ''}...
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2.5 rounded-xl border border-[#CBD5E1] hover:bg-[#F1F5F9] text-[#334155] text-xs font-semibold transition-colors"
              >
                Cancel & Edit
              </button>
              <button
                onClick={() => {
                  setShowConfirmModal(false)
                  executeBroadcast()
                }}
                className="px-6 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold shadow-md shadow-[#16A34A]/30 transition-all flex items-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                Yes, Dispatch Campaign ({recipients.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Styled Clear Audience Confirmation Modal */}
      {showClearConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-[#E2E8F0] space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center mx-auto">
              <Trash2 className="w-5 h-5" />
            </div>
            <div className="text-center space-y-1">
              <h4 className="font-bold text-base text-[#0F172A]">Clear Campaign Audience?</h4>
              <p className="text-xs text-[#64748B]">
                This will remove all {recipients.length} recipients from your current outreach list.
              </p>
            </div>
            <div className="flex items-center gap-2.5 pt-2">
              <button
                onClick={() => setShowClearConfirmModal(false)}
                className="flex-1 py-2 rounded-xl border border-[#CBD5E1] hover:bg-[#F1F5F9] text-xs font-semibold text-[#334155] transition-colors"
              >
                Keep List
              </button>
              <button
                onClick={() => {
                  setRecipients([])
                  setPreviewRecipientIndex(0)
                  setShowClearConfirmModal(false)
                }}
                className="flex-1 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-xs font-semibold text-white transition-colors"
              >
                Yes, Clear All
              </button>
            </div>
          </div>
        </div>
      )}
      {showLogModal && broadcastSummary && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-[#E2E8F0] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />
                <h3 className="font-bold text-lg text-[#0F172A]">Campaign Broadcast Finished</h3>
              </div>
              <button
                onClick={() => setShowLogModal(false)}
                className="text-[#94A3B8] hover:text-[#0F172A] p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Results Counters */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-3 rounded-xl text-center">
                <div className="text-xl font-extrabold text-[#0F172A]">{broadcastSummary.total}</div>
                <div className="text-xs text-[#64748B]">Total Processed</div>
              </div>
              <div className="bg-[#DCFCE7] border border-[#86EFAC] p-3 rounded-xl text-center">
                <div className="text-xl font-extrabold text-[#16A34A]">{broadcastSummary.sent}</div>
                <div className="text-xs text-[#166534]">Delivered</div>
              </div>
              <div className="bg-[#FEE2E2] border border-[#FCA5A5] p-3 rounded-xl text-center">
                <div className="text-xl font-extrabold text-[#DC2626]">{broadcastSummary.failed}</div>
                <div className="text-xs text-[#991B1B]">Failed / Bounced</div>
              </div>
            </div>

            {/* Detailed Results Table */}
            <div className="max-h-56 overflow-y-auto border border-[#E2E8F0] rounded-xl divide-y divide-[#F1F5F9]">
              {broadcastSummary.results.map((r, i) => (
                <div key={i} className="p-2.5 text-xs flex items-center justify-between">
                  <span className="font-mono text-[#334155]">{r.email}</span>
                  {r.success ? (
                    <span className="text-[#16A34A] font-semibold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Sent
                    </span>
                  ) : (
                    <span className="text-[#DC2626] text-[11px] font-medium" title={r.error}>
                      Error: {r.error || 'Failed'}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowLogModal(false)}
              className="w-full py-2.5 bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold text-xs rounded-xl transition-colors"
            >
              Close & Return to Studio
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
