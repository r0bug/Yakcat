import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') +
    '-' +
    Date.now().toString(36)
}

const VALID_STATUSES = ['AVAILABLE', 'PENDING', 'SOLD', 'REMOVED']

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const user = await getAuthUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { title, description, price, location, contactInfo, images } = body

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    }

    // Input validation
    if (title.length > 200) {
      return NextResponse.json({ error: 'Title must be 200 characters or less' }, { status: 400 })
    }

    if (description && description.length > 5000) {
      return NextResponse.json({ error: 'Description must be 5000 characters or less' }, { status: 400 })
    }

    if (price !== undefined && price !== null) {
      const parsedPrice = parseFloat(price)
      if (isNaN(parsedPrice) || parsedPrice < 0 || parsedPrice > 999999.99) {
        return NextResponse.json({ error: 'Price must be between 0 and 999999.99' }, { status: 400 })
      }
    }

    if (location && location.length > 200) {
      return NextResponse.json({ error: 'Location must be 200 characters or less' }, { status: 400 })
    }

    if (contactInfo && contactInfo.length > 200) {
      return NextResponse.json({ error: 'Contact info must be 200 characters or less' }, { status: 400 })
    }

    if (images && images.length > 6) {
      return NextResponse.json({ error: 'Maximum 6 images allowed' }, { status: 400 })
    }

    // Create the item with images
    const item = await prisma.item.create({
      data: {
        title,
        description,
        price: price ? parseFloat(price) : null,
        location,
        contactInfo,
        slug: generateSlug(title),
        vendorId: user.id,
        images: {
          create: images?.map((img: any, index: number) => ({
            url: img.url,
            key: img.key,
            order: index,
          })) || []
        }
      },
      include: {
        images: true,
      }
    })

    return NextResponse.json(item)
  } catch (error) {
    console.error('Error creating item:', error)
    return NextResponse.json(
      { error: 'Failed to create item' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    // Return empty response if no database
    if (!prisma) {
      return NextResponse.json({ data: [], page: 1, limit: 20, total: 0 })
    }

    const { searchParams } = new URL(request.url)
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')))
    const skip = (page - 1) * limit

    const [items, total] = await Promise.all([
      prisma.item.findMany({
        where: { status: 'AVAILABLE' },
        include: {
          images: { orderBy: { order: 'asc' }, take: 1 },
          vendor: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.item.count({ where: { status: 'AVAILABLE' } })
    ])

    return NextResponse.json({ data: items, page, limit, total })
  } catch (error) {
    console.error('Error fetching items:', error)
    return NextResponse.json(
      { error: 'Failed to fetch items' },
      { status: 500 }
    )
  }
}
