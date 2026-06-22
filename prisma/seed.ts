import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import Database from "better-sqlite3";

const connectionString = process.env.DATABASE_URL?.replace("file:", "") ?? "./prisma/dev.db";
const connection = new Database(connectionString);
const adapter = new PrismaBetterSqlite3({ url: connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  // Create a demo school
  const school = await prisma.school.upsert({
    where: { slug: "demo-dojo" },
    update: {},
    create: {
      name: "Demo Dojo",
      slug: "demo-dojo",
      timezone: "America/New_York",
    },
  });

  // Create demo users
  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      name: "Sensei Admin",
      email: "admin@example.com",
      role: "owner",
      schoolId: school.id,
    },
  });

  const instructor = await prisma.user.upsert({
    where: { email: "instructor@example.com" },
    update: {},
    create: {
      name: "Coach Instructor",
      email: "instructor@example.com",
      role: "instructor",
      schoolId: school.id,
    },
  });

  // Create sample programs
  const bjjGi = await prisma.program.create({
    data: {
      schoolId: school.id,
      name: "Adult BJJ Gi",
      description: "Brazilian Jiu-Jitsu with gi",
      color: "#3182ce",
      maxStudents: 30,
      skillLevel: "all",
    },
  });

  const bjjNoGi = await prisma.program.create({
    data: {
      schoolId: school.id,
      name: "Adult BJJ No-Gi",
      description: "Brazilian Jiu-Jitsu without gi",
      color: "#805ad5",
      maxStudents: 30,
      skillLevel: "all",
    },
  });

  const kidsKarate = await prisma.program.create({
    data: {
      schoolId: school.id,
      name: "Kids Karate",
      description: "Ages 5-12",
      color: "#d4a843",
      maxStudents: 20,
      skillLevel: "beginner",
    },
  });

  // Create class templates
  const days = [
    { dayOfWeek: 1, start: "18:00", end: "19:00" },
    { dayOfWeek: 3, start: "18:00", end: "19:00" },
    { dayOfWeek: 5, start: "10:00", end: "11:00" },
  ];

  for (const d of days) {
    await prisma.classTemplate.create({
      data: {
        programId: bjjGi.id,
        name: "BJJ Gi - " + ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.dayOfWeek],
        dayOfWeek: d.dayOfWeek,
        startTime: d.start,
        endTime: d.end,
      },
    });
  }

  // Create sample students
  const students = await Promise.all([
    prisma.student.create({
      data: {
        schoolId: school.id,
        firstName: "John",
        lastName: "Smith",
        email: "john@example.com",
        phone: "555-0101",
        dateOfBirth: new Date("1990-05-15"),
        emergencyContact: "Jane Smith",
        emergencyPhone: "555-0102",
        medicalFlags: JSON.stringify(["asthma"]),
        beltHistory: {
          create: [
            { rank: "white", discipline: "bjj", promotedBy: "Sensei Admin", promotedAt: new Date("2024-01-15") },
            { rank: "blue", discipline: "bjj", promotedBy: "Sensei Admin", promotedAt: new Date("2025-06-01") },
          ],
        },
      },
    }),
    prisma.student.create({
      data: {
        schoolId: school.id,
        firstName: "Maria",
        lastName: "Garcia",
        email: "maria@example.com",
        phone: "555-0201",
        dateOfBirth: new Date("1988-11-20"),
        emergencyContact: "Carlos Garcia",
        emergencyPhone: "555-0202",
        beltHistory: {
          create: [
            { rank: "white", discipline: "bjj", promotedBy: "Sensei Admin", promotedAt: new Date("2024-03-10") },
            { rank: "blue", discipline: "bjj", promotedBy: "Coach Instructor", promotedAt: new Date("2025-02-20") },
            { rank: "purple", discipline: "bjj", promotedBy: "Sensei Admin", promotedAt: new Date("2026-01-10") },
          ],
        },
      },
    }),
    prisma.student.create({
      data: {
        schoolId: school.id,
        firstName: "Alex",
        lastName: "Nguyen",
        email: "alex@example.com",
        phone: "555-0301",
        dateOfBirth: new Date("2012-07-08"),
        beltHistory: {
          create: [
            { rank: "white", discipline: "karate", promotedBy: "Sensei Admin", promotedAt: new Date("2025-09-01") },
          ],
        },
      },
    }),
  ]);

  // Link Maria and Alex as family
  const family = await prisma.family.create({
    data: {
      schoolId: school.id,
      name: "Garcia Family",
      members: {
        connect: [{ id: students[1].id }, { id: students[2].id }],
      },
    },
  });

  // Create membership types
  await prisma.membershipType.createMany({
    data: [
      { schoolId: school.id, name: "Month-to-Month", billingCycle: "monthly", price: 149, maxVisits: null, description: "Unlimited classes, month-to-month" },
      { schoolId: school.id, name: "Annual", billingCycle: "annual", price: 1499, maxVisits: null, description: "Unlimited classes, best value" },
      { schoolId: school.id, name: "Drop-In Pass", billingCycle: "per-visit", price: 25, maxVisits: 1, description: "Single class drop-in" },
      { schoolId: school.id, name: "Family Plan", billingCycle: "monthly", price: 249, maxVisits: null, description: "Up to 4 family members" },
    ],
  });

  // Add memberships to students
  await prisma.studentMembership.create({
    data: {
      studentId: students[0].id,
      membershipTypeId: (await prisma.membershipType.findFirst({ where: { schoolId: school.id, name: "Month-to-Month" } }))!.id,
      startDate: new Date("2024-01-15"),
      status: "active",
    },
  });

  await prisma.studentMembership.create({
    data: {
      studentId: students[1].id,
      membershipTypeId: (await prisma.membershipType.findFirst({ where: { schoolId: school.id, name: "Annual" } }))!.id,
      startDate: new Date("2025-01-01"),
      status: "active",
    },
  });

  await prisma.studentMembership.create({
    data: {
      studentId: students[2].id,
      membershipTypeId: (await prisma.membershipType.findFirst({ where: { schoolId: school.id, name: "Family Plan" } }))!.id,
      startDate: new Date("2025-09-01"),
      status: "active",
    },
  });

  console.log("Seed data created successfully!");
  console.log(`  School: ${school.name}`);
  console.log(`  Admin: ${admin.email} / demo`);
  console.log(`  Instructor: ${instructor.email} / demo`);
  console.log(`  Students: ${students.length}`);
  console.log(`  Programs: BJJ Gi, BJJ No-Gi, Kids Karate`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
