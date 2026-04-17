import { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"
import { carBrandsData } from "./car-brands"
import { carModelsData } from "./car-models"
import { insurersData } from "./insurance-companies"

const prisma = new PrismaClient()
const args = process.argv.slice(2)
const refOnly = args.includes("--ref-only")

async function seedCarBrands() {
  console.log("Seeding car brands...")
  for (const brand of carBrandsData) {
    await prisma.carBrand.upsert({
      where: { nameEn: brand.nameEn },
      update: { nameTh: brand.nameTh },
      create: brand,
    })
  }
  console.log(`✓ ${carBrandsData.length} car brands seeded`)
}

async function seedCarModels() {
  console.log("Seeding car models...")
  let count = 0
  for (const { brandEn, models } of carModelsData) {
    const brand = await prisma.carBrand.findUnique({ where: { nameEn: brandEn } })
    if (!brand) {
      console.warn(`Brand not found: ${brandEn}`)
      continue
    }
    for (const model of models) {
      await prisma.carModel.upsert({
        where: { brandId_nameEn: { brandId: brand.id, nameEn: model.nameEn } },
        update: { nameTh: model.nameTh },
        create: { brandId: brand.id, nameEn: model.nameEn, nameTh: model.nameTh },
      })
      count++
    }
  }
  console.log(`✓ ${count} car models seeded`)
}

async function seedInsurers() {
  console.log("Seeding insurance companies...")
  for (const insurer of insurersData) {
    await prisma.insuranceCompany.upsert({
      where: { shortCode: insurer.shortCode },
      update: { nameEn: insurer.nameEn, nameTh: insurer.nameTh },
      create: insurer,
    })
  }
  console.log(`✓ ${insurersData.length} insurance companies seeded`)
}

async function seedAdminUser() {
  console.log("Seeding admin user...")
  const existing = await prisma.user.findUnique({
    where: { email: "admin@gms.local" },
  })
  if (existing) {
    console.log("  Admin user already exists, skipping")
    return
  }
  const passwordHash = await bcrypt.hash("Admin@1234", 12)
  await prisma.user.create({
    data: {
      name: "ผู้ดูแลระบบ",
      email: "admin@gms.local",
      passwordHash,
      role: "ADMIN",
    },
  })
  console.log("✓ Admin user created (email: admin@gms.local, password: Admin@1234)")
}

async function main() {
  console.log("🌱 Starting database seed...\n")

  await seedCarBrands()
  await seedCarModels()
  await seedInsurers()

  if (!refOnly) {
    await seedAdminUser()
  }

  console.log("\n✅ Seed completed successfully")
}

main()
  .catch((e) => {
    console.error("Seed failed:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
