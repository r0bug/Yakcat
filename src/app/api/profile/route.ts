import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const profile = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        defaultPhone: true,
        defaultLocation: true,
        defaultContactMethod: true,
        createdAt: true,
        _count: {
          select: {
            items: true,
            sentMessages: true
          }
        }
      }
    })

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
    }

    return NextResponse.json(profile)
  } catch (error) {
    console.error('Error fetching profile:', error)
    return NextResponse.json(
      { error: 'Failed to fetch profile' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getAuthUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { name, defaultPhone, defaultLocation, defaultContactMethod } = body

    // Input validation
    if (name !== undefined && name.length > 100) {
      return NextResponse.json({ error: 'Name must be 100 characters or less' }, { status: 400 })
    }
    if (defaultPhone !== undefined && defaultPhone.length > 30) {
      return NextResponse.json({ error: 'Phone must be 30 characters or less' }, { status: 400 })
    }
    if (defaultLocation !== undefined && defaultLocation.length > 200) {
      return NextResponse.json({ error: 'Location must be 200 characters or less' }, { status: 400 })
    }
    if (defaultContactMethod !== undefined && !['email', 'phone', 'text'].includes(defaultContactMethod)) {
      return NextResponse.json({ error: 'Contact method must be email, phone, or text' }, { status: 400 })
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        name,
        defaultPhone,
        defaultLocation,
        defaultContactMethod
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        defaultPhone: true,
        defaultLocation: true,
        defaultContactMethod: true,
        createdAt: true
      }
    })

    return NextResponse.json(updatedUser)
  } catch (error) {
    console.error('Error updating profile:', error)
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500 }
    )
  }
}