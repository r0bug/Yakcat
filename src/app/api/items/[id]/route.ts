import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const item = await prisma.item.findUnique({
      where: { id },
      include: {
        images: { orderBy: { order: 'asc' } },
        vendor: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        tags: {
          include: {
            tag: true
          }
        }
      }
    })

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    return NextResponse.json(item)
  } catch (error) {
    console.error('Error fetching item:', error)
    return NextResponse.json(
      { error: 'Failed to fetch item' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await context.params
    const body = await request.json()

    // Check if user owns the item or is admin/staff
    const item = await prisma.item.findUnique({
      where: { id },
      select: { vendorId: true }
    })

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    if (item.vendorId !== user.id && user.role === 'VENDOR') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Input validation
    if (body.title !== undefined && body.title.length > 200) {
      return NextResponse.json({ error: 'Title must be 200 characters or less' }, { status: 400 })
    }
    if (body.description !== undefined && body.description.length > 5000) {
      return NextResponse.json({ error: 'Description must be 5000 characters or less' }, { status: 400 })
    }
    if (body.price !== undefined && body.price !== null) {
      const parsedPrice = parseFloat(body.price)
      if (isNaN(parsedPrice) || parsedPrice < 0 || parsedPrice > 999999.99) {
        return NextResponse.json({ error: 'Price must be between 0 and 999999.99' }, { status: 400 })
      }
    }
    if (body.location !== undefined && body.location.length > 200) {
      return NextResponse.json({ error: 'Location must be 200 characters or less' }, { status: 400 })
    }
    if (body.contactInfo !== undefined && body.contactInfo.length > 200) {
      return NextResponse.json({ error: 'Contact info must be 200 characters or less' }, { status: 400 })
    }
    if (body.status !== undefined && !['AVAILABLE', 'PENDING', 'SOLD', 'REMOVED'].includes(body.status)) {
      return NextResponse.json({ error: 'Invalid status value' }, { status: 400 })
    }

    // Handle images if provided
    if (body.images && Array.isArray(body.images)) {
      // Delete existing images
      await prisma.itemImage.deleteMany({
        where: { itemId: id }
      })
      
      // Create new images
      if (body.images.length > 0) {
        await prisma.itemImage.createMany({
          data: body.images.map((img: any, index: number) => ({
            itemId: id,
            url: img.url,
            key: img.key,
            order: index
          }))
        })
      }
    }

    // Update the item
    const updatedItem = await prisma.item.update({
      where: { id },
      data: {
        title: body.title,
        description: body.description,
        price: body.price ? parseFloat(body.price) : null,
        location: body.location,
        contactInfo: body.contactInfo,
        status: body.status
      },
      include: {
        images: {
          orderBy: { order: 'asc' }
        }
      }
    })

    return NextResponse.json(updatedItem)
  } catch (error) {
    console.error('Error updating item:', error)
    return NextResponse.json(
      { error: 'Failed to update item' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await context.params

    // Check if user owns the item or is admin/staff
    const item = await prisma.item.findUnique({
      where: { id },
      select: { vendorId: true }
    })

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 })
    }

    if (item.vendorId !== user.id && user.role === 'VENDOR') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Delete the item (images will be cascade deleted)
    await prisma.item.delete({
      where: { id }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting item:', error)
    return NextResponse.json(
      { error: 'Failed to delete item' },
      { status: 500 }
    )
  }
}