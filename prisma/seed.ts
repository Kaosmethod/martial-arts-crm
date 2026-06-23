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

  // Create ghost user (invisible admin for employee sudo access)
  const ghostUser = await prisma.user.upsert({
    where: { email: `ghost-${school.slug}@mas.internal` },
    update: {},
    create: {
      name: `${school.name} (Ghost)`,
      email: `ghost-${school.slug}@mas.internal`,
      role: "owner",
      schoolId: school.id,
    },
  });

  await prisma.school.update({
    where: { id: school.id },
    data: { ghostUserId: ghostUser.id },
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

  // Create default chart of accounts for bookkeeping
  const defaultAccounts = [
    { accountNumber: "1010", name: "Cash", type: "asset", subtype: "current-asset" },
    { accountNumber: "1100", name: "Accounts Receivable", type: "asset", subtype: "current-asset" },
    { accountNumber: "2010", name: "Deferred Revenue", type: "liability", subtype: "current-liability" },
    { accountNumber: "3010", name: "Retained Earnings", type: "equity", subtype: "retained-earnings" },
    { accountNumber: "4010", name: "Tuition Revenue", type: "revenue", subtype: "tuition-revenue" },
    { accountNumber: "4020", name: "Belt Testing Revenue", type: "revenue", subtype: "testing-revenue" },
    { accountNumber: "4030", name: "Drop-In Revenue", type: "revenue", subtype: "drop-in-revenue" },
    { accountNumber: "4040", name: "Merchandise Revenue", type: "revenue", subtype: "merchandise-revenue" },
    { accountNumber: "5010", name: "Rent Expense", type: "expense", subtype: "operating-expense" },
    { accountNumber: "5020", name: "Payroll Expense", type: "expense", subtype: "operating-expense" },
    { accountNumber: "5030", name: "Utilities", type: "expense", subtype: "operating-expense" },
    { accountNumber: "5040", name: "Marketing Expense", type: "expense", subtype: "operating-expense" },
    { accountNumber: "5050", name: "Equipment & Supplies", type: "expense", subtype: "operating-expense" },
  ];

  await prisma.chartOfAccount.createMany({
    data: defaultAccounts.map((a) => ({ ...a, schoolId: school.id })),
  });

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

  // Create billing agreements for students (auto-billing)
  const membershipTypes = await prisma.membershipType.findMany({ where: { schoolId: school.id } });
  for (const student of students) {
    const mt = membershipTypes.find((m) =>
      student.id === students[0].id ? m.name === "Month-to-Month" :
      student.id === students[1].id ? m.name === "Annual" :
      m.name === "Family Plan"
    );
    if (mt) {
      await prisma.billingAgreement.create({
        data: {
          studentId: student.id,
          membershipTypeId: mt.id,
          billingDay: 1,
          autoBill: true,
        },
      });
    }
  }

  // Create demo school branding
  await prisma.schoolBranding.upsert({
    where: { schoolId: school.id },
    update: {},
    create: { schoolId: school.id, logoUrl: "/logo.png", primaryColor: "#1a1a1a", accentColor: "#d4af37" },
  });

  // Create default belt ranks for each discipline
  const beltDisciplines = [
    { discipline: "general", belts: [
      { name: "White", color: "#ffffff", sortOrder: 0 },
      { name: "Yellow", color: "#f5e642", sortOrder: 1 },
      { name: "Orange", color: "#ff9800", sortOrder: 2 },
      { name: "Green", color: "#4caf50", sortOrder: 3 },
      { name: "Blue", color: "#2196f3", sortOrder: 4 },
      { name: "Purple", color: "#9c27b0", sortOrder: 5 },
      { name: "Brown", color: "#795548", sortOrder: 6 },
      { name: "Red", color: "#c53030", sortOrder: 7 },
      { name: "Black", color: "#1a1a2e", sortOrder: 8 },
    ]},
    { discipline: "bjj", belts: [
      { name: "White", color: "#ffffff", sortOrder: 0 },
      { name: "Blue", color: "#2196f3", sortOrder: 1 },
      { name: "Purple", color: "#9c27b0", sortOrder: 2 },
      { name: "Brown", color: "#795548", sortOrder: 3 },
      { name: "Black", color: "#1a1a2e", sortOrder: 4 },
    ]},
    { discipline: "muay-thai", belts: [
      { name: "White", color: "#ffffff", sortOrder: 0 },
      { name: "Yellow", color: "#f5e642", sortOrder: 1 },
      { name: "Blue", color: "#2196f3", sortOrder: 2 },
      { name: "Green", color: "#4caf50", sortOrder: 3 },
      { name: "Red", color: "#c53030", sortOrder: 4 },
      { name: "Black", color: "#1a1a2e", sortOrder: 5 },
    ]},
  ];

  for (const { discipline, belts } of beltDisciplines) {
    for (const belt of belts) {
      await prisma.schoolBelt.upsert({
        where: { schoolId_discipline_name: { schoolId: school.id, discipline, name: belt.name } },
        update: {},
        create: { schoolId: school.id, discipline, ...belt },
      });
    }
  }

  // Create demo document templates
  const waiverTemplate = `<div style="font-family: sans-serif; max-width: 700px; margin: 0 auto; padding: 40px;">
  <h1 style="text-align: center;">WAIVER AND RELEASE OF LIABILITY</h1>
  <p style="text-align: center;"><strong>{{schoolName}}</strong></p>
  <hr />
  <p><strong>Participant:</strong> {{studentName}}</p>
  <p><strong>Email:</strong> {{studentEmail}}</p>
  <p><strong>Date:</strong> {{date}}</p>
  <hr />
  <p>I, <strong>{{studentName}}</strong>, understand that participating in martial arts training involves inherent risks. I hereby release {{schoolName}}, its owners, instructors, and staff from any and all liability.</p>
  <p>I acknowledge that I have been informed of the risks involved and voluntarily assume them.</p>
  <br />
  <p>Signature: _________________________</p>
  <p>Date: _________________________</p>
</div>`;

  await prisma.documentTemplate.create({
    data: { schoolId: school.id, name: "Standard Waiver", type: "waiver", content: waiverTemplate, isBuiltIn: true },
  });

  await prisma.documentTemplate.create({
    data: {
      schoolId: school.id, name: "Membership Agreement", type: "contract",
      content: `<div style="font-family: sans-serif; max-width: 700px; margin: 0 auto; padding: 40px;">
  <h1>MEMBERSHIP AGREEMENT</h1>
  <p><strong>{{schoolName}}</strong></p>
  <hr />
  <p><strong>Member:</strong> {{studentName}}</p>
  <p>This agreement is entered into between {{schoolName}} and {{studentName}}.</p>
  <p>Membership begins on {{date}}. Monthly dues are due on the 1st of each month.</p>
  <p>By signing below, you agree to the terms and conditions of membership.</p>
  <br />
  <p>Signature: _________________________</p>
  <p>Date: _________________________</p>
</div>`,
      isBuiltIn: true,
    },
  });

  // Create demo lead capture form
  await prisma.leadCaptureForm.create({
    data: {
      schoolId: school.id,
      title: "Start Your Free Trial",
      description: "Sign up for a free class and experience our martial arts program!",
      buttonText: "Claim Free Trial",
      fields: JSON.stringify(["firstName", "lastName", "email", "phone"]),
      isActive: true,
    },
  });

  // Create demo trial campaign
  const trialCampaign = await prisma.campaign.create({
    data: {
      schoolId: school.id,
      name: "Free Trial Week",
      type: "promotional",
      category: "trial",
      channel: "email",
      status: "active",
    },
  });

  const monthToMonth = await prisma.membershipType.findFirst({ where: { schoolId: school.id, name: "Month-to-Month" } });
  if (monthToMonth) {
    await prisma.campaignTrialSettings.create({
      data: { campaignId: trialCampaign.id, trialDays: 30, autoConvert: true, convertToMembershipTypeId: monthToMonth.id },
    });
  }

  // Create demo after-school campaign
  await prisma.campaign.create({
    data: {
      schoolId: school.id,
      name: "Kids After-School Program",
      type: "promotional",
      category: "after-school",
      channel: "email",
      status: "active",
    },
  });

  // Create demo summer camp campaign
  await prisma.campaign.create({
    data: {
      schoolId: school.id,
      name: "Summer Camp 2026",
      type: "promotional",
      category: "summer-camp",
      channel: "email",
      status: "draft",
    },
  });

  // Create curriculum items for BJJ
  const bjjWhiteBeltItems = [
    { title: "Shrimp / Hip Escape", category: "technique", sortOrder: 1 },
    { title: "Forward Roll / Breakfall", category: "technique", sortOrder: 2 },
    { title: "Backward Roll", category: "technique", sortOrder: 3 },
    { title: "Closed Guard - Basic Posture", category: "technique", sortOrder: 4 },
    { title: "Mount - Basic Escape", category: "technique", sortOrder: 5 },
    { title: "Side Control - Basic Escape", category: "technique", sortOrder: 6 },
    { title: "Rear Naked Choke - Introduction", category: "technique", sortOrder: 7 },
    { title: "Armbar from Mount", category: "technique", sortOrder: 8 },
    { title: "Warm-up Drills (30 min/week)", category: "requirement", sortOrder: 9 },
    { title: "Attendance: 20 classes minimum", category: "requirement", sortOrder: 10 },
  ];

  for (const item of bjjWhiteBeltItems) {
    await prisma.curriculumItem.create({
      data: {
        schoolId: school.id, discipline: "bjj", rank: "white",
        ...item,
      },
    });
  }

  const bjjBlueBeltItems = [
    { title: "Guard Pass - Basic", category: "technique", sortOrder: 1 },
    { title: "Sweep from Closed Guard (Scissor)", category: "technique", sortOrder: 2 },
    { title: "Triangle from Guard", category: "technique", sortOrder: 3 },
    { title: "Kimura from Guard", category: "technique", sortOrder: 4 },
    { title: "Take Down - Double Leg", category: "technique", sortOrder: 5 },
    { title: "Mount - Maintain & Transition", category: "technique", sortOrder: 6 },
    { title: "Back Take - From Turtle", category: "technique", sortOrder: 7 },
    { title: "Omoplata", category: "technique", sortOrder: 8 },
    { title: "Sparring: 3 rounds minimum per class", category: "requirement", sortOrder: 9 },
    { title: "Attendance: 40 classes minimum", category: "requirement", sortOrder: 10 },
  ];

  for (const item of bjjBlueBeltItems) {
    await prisma.curriculumItem.create({
      data: {
        schoolId: school.id, discipline: "bjj", rank: "blue",
        ...item,
      },
    });
  }

  const bjjPurpleBeltItems = [
    { title: "Berimbolo", category: "technique", sortOrder: 1 },
    { title: "X-Guard Sweep", category: "technique", sortOrder: 2 },
    { title: "Single Leg X Sweep", category: "technique", sortOrder: 3 },
    { title: "Darce Choke", category: "technique", sortOrder: 4 },
    { title: "Anaconda Choke", category: "technique", sortOrder: 5 },
    { title: "Guard Pass - Advanced (Leg Drag)", category: "technique", sortOrder: 6 },
    { title: "Teaching Assistant: 10 classes", category: "requirement", sortOrder: 7 },
    { title: "Competition: 1 tournament entry", category: "requirement", sortOrder: 8 },
  ];

  for (const item of bjjPurpleBeltItems) {
    await prisma.curriculumItem.create({
      data: {
        schoolId: school.id, discipline: "bjj", rank: "purple",
        ...item,
      },
    });
  }

  // Create curriculum items for Karate
  const karateWhiteItems = [
    { title: "Kihon - Basic Stances (Zenkutsu-dachi, Kiba-dachi)", category: "technique", sortOrder: 1 },
    { title: "Kihon - Basic Punches (Oi-zuki, Gyaku-zuki)", category: "technique", sortOrder: 2 },
    { title: "Kihon - Basic Kicks (Mae-geri, Yoko-geri)", category: "technique", sortOrder: 3 },
    { title: "Kata - Heian Shodan (first half)", category: "technique", sortOrder: 4 },
    { title: "Kumite - Basic Punch Defense (Age-uke)", category: "technique", sortOrder: 5 },
    { title: "Kumite - Basic Kick Defense (Gedan-barai)", category: "technique", sortOrder: 6 },
    { title: "Dojo Etiquette & Bow", category: "requirement", sortOrder: 7 },
    { title: "Attendance: 15 classes minimum", category: "requirement", sortOrder: 8 },
  ];

  for (const item of karateWhiteItems) {
    await prisma.curriculumItem.create({
      data: {
        schoolId: school.id, discipline: "karate", rank: "white",
        ...item,
      },
    });
  }

  const karateYellowItems = [
    { title: "Kihon - Advanced Stances (Sanchin-dachi)", category: "technique", sortOrder: 1 },
    { title: "Kihon - Ura-zuki & Mawashi-zuki", category: "technique", sortOrder: 2 },
    { title: "Kata - Heian Shodan (complete)", category: "technique", sortOrder: 3 },
    { title: "Kata - Heian Nidan", category: "technique", sortOrder: 4 },
    { title: "Kumite - Counter-attack (Kizami-zuki)", category: "technique", sortOrder: 5 },
    { title: "Kumite - 3-step sparring", category: "technique", sortOrder: 6 },
    { title: "Attendance: 30 classes minimum", category: "requirement", sortOrder: 7 },
  ];

  for (const item of karateYellowItems) {
    await prisma.curriculumItem.create({
      data: {
        schoolId: school.id, discipline: "karate", rank: "yellow",
        ...item,
      },
    });
  }

  // Create demo fitness benchmarks for John Smith
  await prisma.fitnessBenchmark.createMany({
    data: [
      { studentId: students[0].id, metric: "pushups", value: 25, unit: "reps", measuredAt: new Date("2026-01-15") },
      { studentId: students[0].id, metric: "pushups", value: 28, unit: "reps", measuredAt: new Date("2026-02-15") },
      { studentId: students[0].id, metric: "pushups", value: 32, unit: "reps", measuredAt: new Date("2026-03-15") },
      { studentId: students[0].id, metric: "pushups", value: 35, unit: "reps", measuredAt: new Date("2026-04-20") },
      { studentId: students[0].id, metric: "situps", value: 20, unit: "reps", measuredAt: new Date("2026-01-15") },
      { studentId: students[0].id, metric: "situps", value: 25, unit: "reps", measuredAt: new Date("2026-03-15") },
      { studentId: students[0].id, metric: "situps", value: 30, unit: "reps", measuredAt: new Date("2026-04-20") },
      { studentId: students[0].id, metric: "run-1mile", value: 480, unit: "seconds", measuredAt: new Date("2026-02-01") },
      { studentId: students[0].id, metric: "run-1mile", value: 445, unit: "seconds", measuredAt: new Date("2026-04-01") },
      { studentId: students[0].id, metric: "flexibility", value: 12, unit: "inches", measuredAt: new Date("2026-01-15") },
      { studentId: students[0].id, metric: "flexibility", value: 14, unit: "inches", measuredAt: new Date("2026-04-20") },
    ],
  });

  console.log("Created curriculum items and fitness benchmarks");

  // Create demo bookkeeper (password: "demo")
  await prisma.bookkeeper.create({
    data: {
      schoolId: school.id,
      name: "Bookkeeper Betty",
      email: "bookkeeper@demo.com",
      password: "$2b$10$4TZYG6NzojgmWpKohZi4perOxKp/7Aq3bwd87vbkohB75KqxnG9nq",
    },
  });

  // Create employee (company superuser)
  const employeePassword = "employee123";
  const { default: bcrypt } = await import("bcryptjs");
  const hashedPw = await bcrypt.hash(employeePassword, 12);

  await prisma.employee.upsert({
    where: { email: "employee@mas.com" },
    update: {},
    create: {
      email: "employee@mas.com",
      name: "MAS Support",
      password: hashedPw,
    },
  });

  console.log("Seed data created successfully!");
  console.log(`  School: ${school.name}`);
  console.log(`  Admin: ${admin.email} / demo`);
  console.log(`  Instructor: ${instructor.email} / demo`);
  console.log(`  Bookkeeper: bookkeeper@demo.com / demo`);
  console.log(`  Employee: employee@mas.com / ${employeePassword}`);
  console.log(`  Students: ${students.length}`);
  console.log(`  Programs: BJJ Gi, BJJ No-Gi, Kids Karate`);
  console.log(`  Curriculum Items: ${await prisma.curriculumItem.count()}`);
  console.log(`  Fitness Benchmarks: ${await prisma.fitnessBenchmark.count()}`);
  console.log(`  Belts: ${await prisma.schoolBelt.count()}`);
  console.log(`  Employee Portal: /employee/login`);
  console.log(`  Audit Logs: ${await prisma.auditLog.count()}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
