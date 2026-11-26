import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import nodemailer from 'nodemailer'
import path from 'path'
import fs from 'fs'
import { saveCampaignLog } from '@/lib/campaign-storage'

export const dynamic = 'force-dynamic'

interface RecipientItem {
  email: string
  businessName?: string
  ownerName?: string
  city?: string
  category?: string
}

interface CampaignPayload {
  recipients: RecipientItem[]
  subject: string
  headline?: string
  bodyText: string
  ctaText?: string
  ctaUrl?: string
  templateId?: string
  templateName?: string
  testEmail?: string
}

async function requireAdmin() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id || session.user.role !== 'ADMIN') return null
  return session
}

function getBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '')
  }
  if (process.env.NEXTAUTH_URL) {
    const raw = process.env.NEXTAUTH_URL.replace(/\/$/, '')
    if (raw.includes('smart-discover-etplatform.vercel.app')) {
      return 'https://helloet.devvoltz.com'
    }
    return raw
  }
  if (process.env.NODE_ENV === 'production') {
    return 'https://helloet.devvoltz.com'
  }
  return 'http://localhost:3000'
}

function createTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com'
  const port = parseInt(process.env.SMTP_PORT || '465', 10)
  const user = process.env.SMTP_USER || 'devvoltzcompany@gmail.com'
  const pass = process.env.SMTP_PASS

  if (!pass) {
    return null
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  })
}

function getEmailAttachments() {
  const attachments: Array<{ filename: string; path: string; cid: string; contentDisposition: 'inline' }> = []
  const helloetLogoPath = path.join(process.cwd(), 'public', 'HELLOTLOGO.png')
  const devvoltzLogoPath = path.join(process.cwd(), 'public', 'devvoltz-logo.jpg')

  if (fs.existsSync(helloetLogoPath)) {
    attachments.push({
      filename: 'helloet-logo.png',
      path: helloetLogoPath,
      cid: 'helloet-logo@helloet.devvoltz.com',
      contentDisposition: 'inline',
    })
  }

  if (fs.existsSync(devvoltzLogoPath)) {
    attachments.push({
      filename: 'devvoltz-logo.jpg',
      path: devvoltzLogoPath,
      cid: 'devvoltz-logo@helloet.devvoltz.com',
      contentDisposition: 'inline',
    })
  }

  return attachments
}

function replaceTokens(
  template: string,
  tokens: {
    businessName: string
    ownerName: string
    city: string
    category: string
    actionUrl: string
  }
): string {
  return template
    .replace(/\{\{\s*business_name\s*\}\}/gi, tokens.businessName)
    .replace(/\{\{\s*owner_name\s*\}\}/gi, tokens.ownerName)
    .replace(/\{\{\s*city\s*\}\}/gi, tokens.city)
    .replace(/\{\{\s*category\s*\}\}/gi, tokens.category)
    .replace(/\{\{\s*action_url\s*\}\}/gi, tokens.actionUrl)
}

function renderEmailHtml({
  headline,
  bodyHtml,
  ctaText,
  ctaUrl,
  recipientEmail,
}: {
  headline: string
  bodyHtml: string
  ctaText: string
  ctaUrl: string
  recipientEmail: string
}) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${headline}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; line-height: 1.6;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f8fafc; padding: 36px 12px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.03); border: 1px solid #e2e8f0;">
          
          <!-- Header Banner with Real HelloET Logo -->
          <tr>
            <td style="background: linear-gradient(135deg, #16A34A 0%, #15803D 100%); padding: 32px 28px; text-align: center;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center">
                    <img src="cid:helloet-logo@helloet.devvoltz.com" alt="HelloET Platform Logo" width="70" style="display: block; width: 70px; max-width: 70px; height: auto; margin: 0 auto 12px; border: 0; filter: drop-shadow(0 4px 10px rgba(0,0,0,0.18));" />
                    <h1 style="margin: 0; font-size: 24px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px;">
                      HelloET Platform
                    </h1>
                    <p style="margin: 6px 0 0; font-size: 12px; color: #DCFCE7; font-weight: 600; letter-spacing: 0.6px; text-transform: uppercase;">
                      Ethiopia's Smart Local Discovery & Directory
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content Body -->
          <tr>
            <td style="padding: 36px 32px;">
              <h2 style="margin: 0 0 18px; font-size: 21px; font-weight: 700; color: #0f172a; line-height: 1.35;">
                ${headline}
              </h2>

              <div style="font-size: 15px; color: #334155; line-height: 1.7; margin-bottom: 28px;">
                ${bodyHtml}
              </div>

              <!-- Primary Call To Action Button -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 32px 0 28px;">
                <tr>
                  <td align="center">
                    <a href="${ctaUrl}" target="_blank" style="display: inline-block; background-color: #16A34A; color: #ffffff; font-size: 16px; font-weight: 700; text-decoration: none; padding: 15px 36px; border-radius: 12px; box-shadow: 0 6px 16px -2px rgba(22, 163, 74, 0.45); letter-spacing: 0.2px;">
                      ${ctaText} &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Highlights / Benefits Box -->
              <div style="background-color: #F0FDF4; border: 1px solid #BBF7D0; border-radius: 12px; padding: 18px 20px; margin: 24px 0 12px;">
                <p style="margin: 0 0 10px; font-size: 13px; font-weight: 700; color: #166534; text-transform: uppercase; letter-spacing: 0.5px;">
                  Why Join HelloET Today?
                </p>
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size: 13px; color: #15803D; line-height: 1.6;">
                  <tr>
                    <td style="padding: 3px 0;">✓ <strong>100% Free Listing:</strong> 0% commission on discovery and customer inquiries.</td>
                  </tr>
                  <tr>
                    <td style="padding: 3px 0;">✓ <strong>Direct Inquiries:</strong> Customers can call your phone or message via Telegram directly.</td>
                  </tr>
                  <tr>
                    <td style="padding: 3px 0;">✓ <strong>Interactive Maps & Hours:</strong> Pin your exact location in Addis Ababa or regional cities.</td>
                  </tr>
                  <tr>
                    <td style="padding: 3px 0;">✓ <strong>HelloET AI Assistant:</strong> Recommended automatically when users ask our AI for recommendations.</td>
                  </tr>
                </table>
              </div>

              <p style="margin: 22px 0 0; font-size: 13px; color: #64748B; line-height: 1.5;">
                Takes less than <strong>2 minutes</strong> to get set up. No credit card or paperwork required.
              </p>
            </td>
          </tr>

          <!-- Footer with Real DevVoltz Logo -->
          <tr>
            <td style="background-color: #F8FAFC; padding: 28px 32px; border-top: 1px solid #E2E8F0; text-align: center;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center">
                    <img src="cid:devvoltz-logo@helloet.devvoltz.com" alt="DevVoltz Technology Logo" width="60" height="60" style="display: block; width: 60px; height: 60px; margin: 0 auto 10px; border-radius: 12px; border: 1px solid #E2E8F0; box-shadow: 0 2px 8px rgba(0,0,0,0.06);" />
                    <p style="margin: 0 0 3px; font-size: 14px; font-weight: 700; color: #1E293B;">
                      DevVoltz Technology
                    </p>
                    <p style="margin: 0 0 10px; font-size: 11px; font-weight: 600; color: #2563EB; letter-spacing: 0.5px; text-transform: uppercase;">
                      Where Ideas Become Digital Reality
                    </p>
                    <p style="margin: 0 0 12px; font-size: 12px; color: #64748B;">
                      Addis Ababa, Ethiopia • Support: <a href="mailto:devvoltzcompany@gmail.com" style="color: #16A34A; text-decoration: none; font-weight: 600;">devvoltzcompany@gmail.com</a>
                    </p>
                    <p style="margin: 0; font-size: 11px; color: #94A3B8; line-height: 1.5;">
                      You received this invitation because your business was selected for our Ethiopian merchant outreach program. 
                      Sent to <span style="color: #64748B;">${recipientEmail}</span>.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

export async function POST(request: NextRequest) {
  const session = await requireAdmin()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  try {
    const body: CampaignPayload = await request.json()
    const { recipients, subject, headline, bodyText, ctaText, ctaUrl, testEmail } = body

    if (!subject || !bodyText) {
      return NextResponse.json(
        { success: false, error: 'Subject and Body content are required' },
        { status: 400 }
      )
    }

    const baseUrl = getBaseUrl()
    const senderEmail = process.env.SMTP_USER || 'devvoltzcompany@gmail.com'
    const senderName = process.env.SMTP_FROM || `HelloET Platform <${senderEmail}>`
    const transporter = createTransporter()
    const attachments = getEmailAttachments()

    const defaultCtaText = ctaText || 'Add Your Business Free'
    const defaultCtaUrl = ctaUrl && ctaUrl.startsWith('http') ? ctaUrl : `${baseUrl}/auth/register?ref=campaign`

    // Test send mode
    if (testEmail) {
      const tokens = {
        businessName: 'Example Business Bole',
        ownerName: session.user.name || 'Business Manager',
        city: 'Addis Ababa',
        category: 'Hospitality & Dining',
        actionUrl: defaultCtaUrl,
      }

      const testSubject = `[TEST] ${replaceTokens(subject, tokens)}`
      const testHeadline = headline ? replaceTokens(headline, tokens) : 'Welcome to HelloET Platform'
      const formattedBody = replaceTokens(bodyText, tokens).replace(/\n/g, '<br/>')
      const testHtml = renderEmailHtml({
        headline: testHeadline,
        bodyHtml: formattedBody,
        ctaText: defaultCtaText,
        ctaUrl: defaultCtaUrl,
        recipientEmail: testEmail,
      })

      if (!transporter) {
        return NextResponse.json({
          success: true,
          simulated: true,
          sent: 1,
          failed: 0,
          message: 'SMTP credentials not configured in .env. Test email simulated in console.',
        })
      }

      try {
        await transporter.sendMail({
          from: senderName,
          to: testEmail,
          subject: testSubject,
          html: testHtml,
          text: `${testHeadline}\n\n${replaceTokens(bodyText, tokens)}\n\nAction: ${defaultCtaUrl}`,
          attachments,
        })

        saveCampaignLog({
          id: `test_${Date.now()}`,
          subject: testSubject,
          headline: testHeadline,
          templateId: body.templateId || 'test',
          templateName: body.templateName || 'Test Preview Dispatch',
          totalRecipients: 1,
          sentCount: 1,
          failedCount: 0,
          sentBy: session.user.name || session.user.email || 'Admin',
          createdAt: new Date().toISOString(),
          isTest: true,
          recipients: [
            {
              id: `rec_${Date.now()}`,
              email: testEmail,
              businessName: 'Example Business (Test)',
              ownerName: session.user.name || 'Admin',
              city: 'Addis Ababa',
              category: 'Test Delivery',
              status: 'SENT',
              sentAt: new Date().toISOString(),
            },
          ],
        })

        return NextResponse.json({
          success: true,
          sent: 1,
          failed: 0,
          message: `Test email successfully sent to ${testEmail}!`,
        })
      } catch (err: any) {
        return NextResponse.json(
          { success: false, error: `SMTP error: ${err.message}` },
          { status: 500 }
        )
      }
    }

    // Bulk campaign mode
    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return NextResponse.json(
        { success: false, error: 'At least one recipient is required' },
        { status: 400 }
      )
    }

    const results: Array<{ email: string; success: boolean; error?: string }> = []
    let sentCount = 0
    let failedCount = 0

    for (let i = 0; i < recipients.length; i++) {
      const recipient = recipients[i]
      const toEmail = recipient.email?.trim()

      if (!toEmail || !toEmail.includes('@')) {
        results.push({ email: toEmail || 'unknown', success: false, error: 'Invalid email address' })
        failedCount++
        continue
      }

      const businessName = recipient.businessName?.trim() || 'Your Business'
      const ownerName = recipient.ownerName?.trim() || 'Business Owner'
      const city = recipient.city?.trim() || 'Ethiopia'
      const category = recipient.category?.trim() || 'Local Business'

      // Custom link attaching business name for tracking if user lands on registration
      const finalCtaUrl = defaultCtaUrl.includes('?')
        ? `${defaultCtaUrl}&biz=${encodeURIComponent(businessName)}`
        : `${defaultCtaUrl}?biz=${encodeURIComponent(businessName)}`

      const tokens = {
        businessName,
        ownerName,
        city,
        category,
        actionUrl: finalCtaUrl,
      }

      const personalizedSubject = replaceTokens(subject, tokens)
      const personalizedHeadline = headline ? replaceTokens(headline, tokens) : `Invitation for ${businessName}`
      const formattedBody = replaceTokens(bodyText, tokens).replace(/\n/g, '<br/>')

      const emailHtml = renderEmailHtml({
        headline: personalizedHeadline,
        bodyHtml: formattedBody,
        ctaText: defaultCtaText,
        ctaUrl: finalCtaUrl,
        recipientEmail: toEmail,
      })

      if (!transporter) {
        // Simulated sending mode (e.g. dev mode or missing SMTP_PASS)
        console.log(`[Campaign Simulated Send] To: ${toEmail} | Subject: ${personalizedSubject}`)
        results.push({ email: toEmail, success: true })
        sentCount++
      } else {
        try {
          await transporter.sendMail({
            from: senderName,
            to: toEmail,
            subject: personalizedSubject,
            html: emailHtml,
            text: `${personalizedHeadline}\n\n${replaceTokens(bodyText, tokens)}\n\n${finalCtaUrl}`,
            attachments,
          })
          results.push({ email: toEmail, success: true })
          sentCount++
        } catch (err: any) {
          console.error(`Campaign send failed for ${toEmail}:`, err.message)
          results.push({ email: toEmail, success: false, error: err.message })
          failedCount++
        }
      }

      // Safe pacing throttle (250ms between sends to avoid spam flags)
      if (i < recipients.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 250))
      }
    }

    // Save full campaign record to analytics storage
    const recipientLogs = recipients.map((r, idx) => {
      const res = results[idx]
      return {
        id: `rec_${Date.now()}_${idx}`,
        email: r.email,
        businessName: r.businessName || 'Business',
        ownerName: r.ownerName,
        city: r.city,
        category: r.category,
        status: (res?.success ? 'SENT' : 'FAILED') as 'SENT' | 'FAILED',
        error: res?.error,
        sentAt: new Date().toISOString(),
      }
    })

    saveCampaignLog({
      id: `camp_${Date.now()}`,
      subject,
      headline: headline || 'Campaign Broadcast',
      templateId: body.templateId || 'custom',
      templateName: body.templateName || 'Custom Broadcast',
      totalRecipients: recipients.length,
      sentCount,
      failedCount,
      sentBy: session.user.name || session.user.email || 'Admin',
      createdAt: new Date().toISOString(),
      isTest: false,
      recipients: recipientLogs,
    })

    return NextResponse.json({
      success: true,
      total: recipients.length,
      sent: sentCount,
      failed: failedCount,
      results,
    })
  } catch (error: any) {
    console.error('Campaign dispatch error:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to dispatch campaign' },
      { status: 500 }
    )
  }
}
