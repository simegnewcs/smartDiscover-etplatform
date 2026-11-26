import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { getCampaignAnalytics } from '@/lib/campaign-storage'

export const dynamic = 'force-dynamic'

async function requireAdmin() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id || session.user.role !== 'ADMIN') return null
  return session
}

export async function GET(request: NextRequest) {
  const session = await requireAdmin()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  try {
    const analytics = getCampaignAnalytics()
    return NextResponse.json({
      success: true,
      data: analytics,
    })
  } catch (error: any) {
    console.error('Failed to fetch campaign analytics:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch campaign analytics' },
      { status: 500 }
    )
  }
}
