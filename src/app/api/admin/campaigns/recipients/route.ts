import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

async function requireAdmin() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id || session.user.role !== 'ADMIN') return null
  return session
}

export async function GET(request: NextRequest) {
  const session = await requireAdmin()
  if (!session) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const unclaimedOnly = searchParams.get('unclaimed') === 'true'
  const search = searchParams.get('search') || ''

  try {
    const where: any = {
      email: {
        not: null,
      },
    }

    if (unclaimedOnly) {
      where.ownerId = null
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
      ]
    }

    const businesses = await prisma.business.findMany({
      where,
      select: {
        id: true,
        name: true,
        slug: true,
        email: true,
        phone: true,
        verified: true,
        ownerId: true,
        city: { select: { name: true } },
        category: { select: { name: true } },
      },
      orderBy: [{ verified: 'asc' }, { name: 'asc' }],
      take: 250,
    })

    const filtered = businesses.filter(b => b.email && b.email.trim().length > 0 && b.email.includes('@'))

    return NextResponse.json({
      success: true,
      count: filtered.length,
      data: filtered.map(b => ({
        id: b.id.toString(),
        name: b.name,
        slug: b.slug,
        email: b.email!,
        phone: b.phone || '',
        cityName: b.city?.name || 'Ethiopia',
        categoryName: b.category?.name || 'General Business',
        isVerified: b.verified,
        isClaimed: b.ownerId !== null,
      })),
    })
  } catch (error: any) {
    console.error('Error fetching campaign recipients:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch recipients' },
      { status: 500 }
    )
  }
}
