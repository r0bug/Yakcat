import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'

const prisma = new PrismaClient()

function generateRandomPassword(): string {
  return crypto.randomBytes(12).toString('base64url').slice(0, 16)
}

async function main() {
  console.log('Seeding database...')

  const adminPass = process.env.SEED_ADMIN_PASSWORD || generateRandomPassword()
  const userPass = process.env.SEED_USER_PASSWORD || generateRandomPassword()

  // Create test users
  const adminPassword = await bcrypt.hash(adminPass, 10)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@yakcat.com' },
    update: {},
    create: {
      email: 'admin@yakcat.com',
      name: 'Admin User',
      password: adminPassword,
      role: 'ADMIN'
    }
  })

  const staffPassword = await bcrypt.hash(userPass, 10)
  const staff = await prisma.user.upsert({
    where: { email: 'staff@yakcat.com' },
    update: {},
    create: {
      email: 'staff@yakcat.com',
      name: 'Staff Member',
      password: staffPassword,
      role: 'STAFF'
    }
  })

  const vendorPassword = await bcrypt.hash(userPass, 10)
  const vendor1 = await prisma.user.upsert({
    where: { email: 'john@vendor.com' },
    update: {},
    create: {
      email: 'john@vendor.com',
      name: 'John Vendor',
      password: vendorPassword,
      role: 'VENDOR'
    }
  })

  const vendor2 = await prisma.user.upsert({
    where: { email: 'jane@vendor.com' },
    update: {},
    create: {
      email: 'jane@vendor.com',
      name: 'Jane Vendor',
      password: vendorPassword,
      role: 'VENDOR'
    }
  })

  console.log('Created users:', {
    admin: admin.email,
    staff: staff.email,
    vendor1: vendor1.email,
    vendor2: vendor2.email
  })

  if (!process.env.SEED_ADMIN_PASSWORD) {
    console.log('Generated admin password:', adminPass)
  }
  if (!process.env.SEED_USER_PASSWORD) {
    console.log('Generated user password:', userPass)
  }

  // Create sample tags
  const tags = await Promise.all([
    prisma.tag.upsert({
      where: { name: 'furniture' },
      update: {},
      create: { name: 'furniture' }
    }),
    prisma.tag.upsert({
      where: { name: 'electronics' },
      update: {},
      create: { name: 'electronics' }
    }),
    prisma.tag.upsert({
      where: { name: 'vintage' },
      update: {},
      create: { name: 'vintage' }
    }),
    prisma.tag.upsert({
      where: { name: 'collectibles' },
      update: {},
      create: { name: 'collectibles' }
    }),
    prisma.tag.upsert({
      where: { name: 'tools' },
      update: {},
      create: { name: 'tools' }
    })
  ])

  console.log('Created tags:', tags.map(t => t.name))

  console.log('Seeding complete!')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
