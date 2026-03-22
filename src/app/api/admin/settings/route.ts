import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import fs from 'fs'
import path from 'path'

const SETTINGS_FILE = path.join(process.cwd(), 'data', 'site-settings.json')

const DEFAULT_SETTINGS = {
  siteName: 'YakCat',
  siteDescription: 'Consignment Mall Catalog System',
  contactEmail: 'admin@yakcat.com',
  maxImagesPerItem: 6,
  requireApproval: false,
  maintenanceMode: false,
  allowRegistration: true,
  emailNotifications: true
}

const VALID_SETTING_KEYS = new Set(Object.keys(DEFAULT_SETTINGS))

function loadSettings(): typeof DEFAULT_SETTINGS {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const data = fs.readFileSync(SETTINGS_FILE, 'utf-8')
      return { ...DEFAULT_SETTINGS, ...JSON.parse(data) }
    }
  } catch (error) {
    console.error('Error loading settings file:', error)
  }
  return { ...DEFAULT_SETTINGS }
}

function saveSettings(settings: typeof DEFAULT_SETTINGS): void {
  const dir = path.dirname(SETTINGS_FILE)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf-8')
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    return NextResponse.json(loadSettings())
  } catch (error) {
    console.error('Error fetching settings:', error)
    return NextResponse.json(
      { error: 'Failed to fetch settings' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()

    // Only allow known setting keys
    const filtered: Record<string, any> = {}
    for (const key of Object.keys(body)) {
      if (VALID_SETTING_KEYS.has(key)) {
        filtered[key] = body[key]
      }
    }

    // Validate specific fields
    if (filtered.siteName !== undefined && (typeof filtered.siteName !== 'string' || filtered.siteName.length > 100)) {
      return NextResponse.json({ error: 'siteName must be a string of 100 characters or less' }, { status: 400 })
    }
    if (filtered.siteDescription !== undefined && (typeof filtered.siteDescription !== 'string' || filtered.siteDescription.length > 500)) {
      return NextResponse.json({ error: 'siteDescription must be a string of 500 characters or less' }, { status: 400 })
    }
    if (filtered.contactEmail !== undefined && (typeof filtered.contactEmail !== 'string' || filtered.contactEmail.length > 200)) {
      return NextResponse.json({ error: 'contactEmail must be a string of 200 characters or less' }, { status: 400 })
    }
    if (filtered.maxImagesPerItem !== undefined && (typeof filtered.maxImagesPerItem !== 'number' || filtered.maxImagesPerItem < 1 || filtered.maxImagesPerItem > 20)) {
      return NextResponse.json({ error: 'maxImagesPerItem must be a number between 1 and 20' }, { status: 400 })
    }

    const currentSettings = loadSettings()
    const updatedSettings = { ...currentSettings, ...filtered }
    saveSettings(updatedSettings)

    return NextResponse.json(updatedSettings)
  } catch (error) {
    console.error('Error saving settings:', error)
    return NextResponse.json(
      { error: 'Failed to save settings' },
      { status: 500 }
    )
  }
}
