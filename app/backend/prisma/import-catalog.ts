// Loads prisma/data/exported-catalog.json (created by export-from-api.ts) into the target database.
//
//   npx ts-node prisma/import-catalog.ts            DRY RUN — only shows counts & plan
//   npx ts-node prisma/import-catalog.ts --apply    writes data safely (idempotent)
//
// Run AFTER `npx prisma migrate deploy` and `npm run prisma:seed` on your new Supabase DB.

import { readFileSync } from 'fs';
import { join } from 'path';
import { CaseStatus, ClosureReason, CourseStatus, KnowledgeArticleStatus, LessonContentType, PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();
const apply = process.argv.includes('--apply');

interface ExportedData {
  settings: Record<string, any> | null;
  plans: Array<Record<string, any>>;
  productCategories: Array<Record<string, any>>;
  products: Array<Record<string, any>>;
  courses: Array<Record<string, any>>;
  knowledgeArticles: Array<Record<string, any>>;
  cropCategories: Array<Record<string, any>>;
  crops: Array<Record<string, any>>;
  caseCategories: Array<Record<string, any>>;
  tags: Array<Record<string, any>>;
  regions: Array<Record<string, any>>;
}

async function main() {
  const filePath = join(__dirname, 'data', 'exported-catalog.json');
  const data: ExportedData = JSON.parse(readFileSync(filePath, 'utf8'));

  console.log(`${apply ? 'APPLYING' : 'DRY RUN'} from ${filePath}`);
  console.log(
    `Counts: plans=${data.plans.length}, productCategories=${data.productCategories.length}, ` +
      `products=${data.products.length}, courses=${data.courses.length}, ` +
      `articles=${data.knowledgeArticles.length}, crops=${data.crops.length}, ` +
      `cropCategories=${data.cropCategories.length}, caseCategories=${data.caseCategories.length}, ` +
      `tags=${data.tags.length}, regions=${data.regions.length}\n`,
  );

  if (!apply) {
    console.log('Re-run with --apply to write this data into DATABASE_URL.');
    return;
  }

  // Ensure we have an author/admin user to attach imported courses, articles, and store vendor.
  const admin = await prisma.user.findFirst({ where: { role: Role.ADMINISTRATOR }, orderBy: { createdAt: 'asc' } });
  if (!admin) {
    throw new Error('No ADMINISTRATOR user found. Run `npm run prisma:seed` first.');
  }

  // 1. Case categories
  for (const c of data.caseCategories) {
    await prisma.caseCategoryMaster.upsert({
      where: { name: c.name },
      update: {},
      create: { name: c.name, isActive: c.isActive ?? true },
    });
  }

  // 2. Crop categories (parents first)
  const cropCatsSorted = [...data.cropCategories].sort((a, b) => (a.parentKey ? 1 : 0) - (b.parentKey ? 1 : 0));
  for (const g of cropCatsSorted) {
    await prisma.cropCategoryMaster.upsert({
      where: { key: g.key },
      update: { nameEn: g.nameEn, nameTe: g.nameTe, sortOrder: g.sortOrder ?? 0, isActive: g.isActive ?? true },
      create: { key: g.key, parentKey: g.parentKey ?? null, nameEn: g.nameEn, nameTe: g.nameTe, sortOrder: g.sortOrder ?? 0, isActive: g.isActive ?? true },
    });
  }

  // 3. Crops (upsert only missing or changed via one initial fetch for speed)
  const existingCrops = await prisma.cropMaster.findMany();
  const cropByName = new Map(existingCrops.map((c) => [c.name, c]));
  const cropIdMap = new Map<string, string>();
  for (const c of data.crops) {
    const found = cropByName.get(c.name);
    if (found) {
      cropIdMap.set(c.id, found.id);
      continue;
    }
    const row = await prisma.cropMaster.create({
      data: { name: c.name, nameTe: c.nameTe ?? null, categories: c.categories ?? [], isActive: c.isActive ?? true },
    });
    cropIdMap.set(c.id, row.id);
  }

  // 4. Tags
  const tagIdMap = new Map<string, string>();
  for (const t of data.tags) {
    const row = await prisma.tagMaster.upsert({
      where: { name: t.name },
      update: {},
      create: { name: t.name, isActive: t.isActive ?? true },
    });
    tagIdMap.set(t.id, row.id);
  }

  // 5. Regions
  for (const r of data.regions) {
    await prisma.regionMaster.upsert({
      where: { name_state: { name: r.name, state: r.state } },
      update: {},
      create: { name: r.name, state: r.state, isActive: r.isActive ?? true },
    });
  }

  // 6. Subscription plans
  for (const p of data.plans) {
    await prisma.subscriptionPlan.upsert({
      where: { id: p.id },
      update: {
        name: p.name,
        nameTe: p.nameTe ?? null,
        description: p.description ?? null,
        priceInr: p.priceInr,
        periodDays: p.periodDays,
        isActive: p.isActive ?? true,
        sortOrder: p.sortOrder ?? 0,
      },
      create: {
        id: p.id,
        name: p.name,
        nameTe: p.nameTe ?? null,
        description: p.description ?? null,
        priceInr: p.priceInr,
        periodDays: p.periodDays,
        isActive: p.isActive ?? true,
        sortOrder: p.sortOrder ?? 0,
      },
    });
  }

  // 7. Product categories (parents before children by level; match by unique name)
  const catIdMap = new Map<string, string>();
  const prodCatsSorted = [...data.productCategories].sort((a, b) => (a.level ?? 0) - (b.level ?? 0));
  for (const cat of prodCatsSorted) {
    const mappedParentId = cat.parentId ? catIdMap.get(cat.parentId) ?? null : null;
    const row = await prisma.productCategoryMaster.upsert({
      where: { name: cat.name },
      update: {
        nameTe: cat.nameTe ?? null,
        parentId: mappedParentId,
        sortOrder: cat.sortOrder ?? 0,
        isActive: cat.isActive ?? true,
      },
      create: {
        id: cat.id,
        name: cat.name,
        nameTe: cat.nameTe ?? null,
        parentId: mappedParentId,
        sortOrder: cat.sortOrder ?? 0,
        isActive: cat.isActive ?? true,
      },
    });
    catIdMap.set(cat.id, row.id);
  }

  // 8. Default VendorProfile (attached to admin) for imported products
  const vendorProfile = await prisma.vendorProfile.upsert({
    where: { userId: admin.id },
    update: {},
    create: {
      userId: admin.id,
      businessName: data.settings?.payeeName ?? 'HARIHARAA Natural Food Stores',
      isApproved: true,
      approvedAt: new Date(),
      approvedByUserId: admin.id,
    },
  });

  // 9. Products
  for (const p of data.products) {
    const mappedCategoryId = catIdMap.get(p.categoryId) ?? p.categoryId;
    await prisma.product.upsert({
      where: { id: p.id },
      update: {
        name: p.name,
        description: p.description ?? '',
        price: p.price,
        unit: p.unit ?? 'unit',
        stockQuantity: p.stockQuantity ?? 0,
        lowStockAt: p.lowStockAt ?? null,
        imageUrls: p.imageUrls ?? [],
        categoryId: mappedCategoryId,
        isActive: p.isActive ?? true,
        requiresBookingDetails: p.requiresBookingDetails ?? false,
      },
      create: {
        id: p.id,
        vendorId: vendorProfile.id,
        name: p.name,
        description: p.description ?? '',
        price: p.price,
        unit: p.unit ?? 'unit',
        stockQuantity: p.stockQuantity ?? 0,
        lowStockAt: p.lowStockAt ?? null,
        imageUrls: p.imageUrls ?? [],
        categoryId: mappedCategoryId,
        isActive: p.isActive ?? true,
        requiresBookingDetails: p.requiresBookingDetails ?? false,
      },
    });
  }

  // 10. Hariharaa settings
  if (data.settings) {
    const s = data.settings;
    await prisma.hariharaaSettings.upsert({
      where: { id: 'singleton' },
      update: {
        subscriptionPriceInr: s.subscriptionPriceInr ?? 499,
        payeeName: s.payeeName ?? 'HARIHARAA',
        primaryUpiId: s.primaryUpiId,
        secondaryUpiId: s.secondaryUpiId ?? null,
        upiAid: s.upiAid ?? null,
        contactPhone: s.contactPhone ?? null,
        membershipRequired: s.membershipRequired ?? true,
        renewalWindowDays: s.renewalWindowDays ?? 7,
        vendorProfileId: vendorProfile.id,
        updatedByUserId: admin.id,
      },
      create: {
        id: 'singleton',
        subscriptionPriceInr: s.subscriptionPriceInr ?? 499,
        payeeName: s.payeeName ?? 'HARIHARAA',
        primaryUpiId: s.primaryUpiId,
        secondaryUpiId: s.secondaryUpiId ?? null,
        upiAid: s.upiAid ?? null,
        contactPhone: s.contactPhone ?? null,
        membershipRequired: s.membershipRequired ?? true,
        renewalWindowDays: s.renewalWindowDays ?? 7,
        vendorProfileId: vendorProfile.id,
        updatedByUserId: admin.id,
      },
    });
  }

  // 11. Courses & Lessons
  for (const c of data.courses) {
    const tagIds = (c.tags ?? []).map((t: any) => tagIdMap.get(t.id)).filter(Boolean) as string[];
    await prisma.course.upsert({
      where: { id: c.id },
      update: {
        title: c.title,
        description: c.description ?? '',
        cropId: c.cropId ? cropIdMap.get(c.cropId) ?? null : null,
        status: (c.status as CourseStatus) ?? CourseStatus.DRAFT,
      },
      create: {
        id: c.id,
        title: c.title,
        description: c.description ?? '',
        cropId: c.cropId ? cropIdMap.get(c.cropId) ?? null : null,
        status: (c.status as CourseStatus) ?? CourseStatus.DRAFT,
        authorId: admin.id,
        ...(tagIds.length ? { tags: { connect: tagIds.map((id) => ({ id })) } } : {}),
      },
    });

    for (const l of c.lessons ?? []) {
      await prisma.lesson.upsert({
        where: { id: l.id },
        update: {
          title: l.title,
          contentType: (l.contentType as LessonContentType) ?? LessonContentType.VIDEO,
          contentUrl: l.contentUrl ?? null,
          assignmentText: l.assignmentText ?? null,
          order: l.order ?? 0,
        },
        create: {
          id: l.id,
          courseId: c.id,
          title: l.title,
          contentType: (l.contentType as LessonContentType) ?? LessonContentType.VIDEO,
          contentUrl: l.contentUrl ?? null,
          assignmentText: l.assignmentText ?? null,
          order: l.order ?? 0,
        },
      });
    }
  }

  // 12. Knowledge Articles (each requires a unique sourceCaseId -> Case)
  if (data.knowledgeArticles.length > 0) {
    let archiveParcel = await prisma.farmLand.findFirst({
      where: { farmerId: admin.id, label: 'Imported Knowledge Archive' },
    });
    if (!archiveParcel) {
      archiveParcel = await prisma.farmLand.create({
        data: {
          farmerId: admin.id,
          label: 'Imported Knowledge Archive',
          landSizeAcres: 1,
          address: 'Archive',
          primaryCrops: [],
          archivedAt: new Date(),
        },
      });
    }

    const fallbackCategory = await prisma.caseCategoryMaster.findFirst();
    for (const a of data.knowledgeArticles) {
      const categoryRow =
        (a.category?.name
          ? await prisma.caseCategoryMaster.findUnique({ where: { name: a.category.name } })
          : null) ?? fallbackCategory;
      if (!categoryRow) {
        console.warn(`Skipped article "${a.title}" — no case categories exist yet`);
        continue;
      }
      const sourceCaseId: string = a.sourceCaseId ?? `import-case-${a.id}`;
      await prisma.case.upsert({
        where: { id: sourceCaseId },
        update: {},
        create: {
          id: sourceCaseId,
          farmerId: admin.id,
          farmLandId: archiveParcel.id,
          cropId: a.cropId ? cropIdMap.get(a.cropId) ?? null : null,
          cropName: a.cropName ?? null,
          categoryId: categoryRow.id,
          problemDescription: a.problemDescription ?? a.title,
          evidenceMediaUrls: a.evidenceMediaUrls ?? [],
          status: CaseStatus.CLOSED,
          closureReason: ClosureReason.RESOLVED,
        },
      });

      const tagIds = (a.tags ?? []).map((t: any) => tagIdMap.get(t.id)).filter(Boolean) as string[];
      await prisma.knowledgeArticle.upsert({
        where: { id: a.id },
        update: {
          title: a.title,
          symptoms: a.symptoms ?? null,
          problemDescription: a.problemDescription ?? '',
          expertSolution: a.expertSolution ?? '',
          evidenceMediaUrls: a.evidenceMediaUrls ?? [],
          status: (a.status as KnowledgeArticleStatus) ?? KnowledgeArticleStatus.PUBLISHED,
          publishedAt: a.publishedAt ? new Date(a.publishedAt) : null,
        },
        create: {
          id: a.id,
          sourceCaseId,
          authorId: admin.id,
          title: a.title,
          cropId: a.cropId ? cropIdMap.get(a.cropId) ?? null : null,
          cropName: a.cropName ?? null,
          categoryId: categoryRow?.id ?? null,
          symptoms: a.symptoms ?? null,
          problemDescription: a.problemDescription ?? '',
          expertSolution: a.expertSolution ?? '',
          evidenceMediaUrls: a.evidenceMediaUrls ?? [],
          status: (a.status as KnowledgeArticleStatus) ?? KnowledgeArticleStatus.PUBLISHED,
          version: a.version ?? 1,
          publishedAt: a.publishedAt ? new Date(a.publishedAt) : null,
          ...(tagIds.length ? { tags: { connect: tagIds.map((id) => ({ id })) } } : {}),
        },
      });
    }
  }

  console.log('\nCatalog import complete!');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
