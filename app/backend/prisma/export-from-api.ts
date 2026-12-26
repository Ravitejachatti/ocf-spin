// Exports catalog & configuration data from the live backend API using Admin credentials.
// No database DIRECT_URL required!
//
// Usage:
//   API_BASE_URL="https://<your-old-backend>/api/v1" \
//   ADMIN_MOBILE="9999999999" \
//   ADMIN_PASSWORD="<admin-password>" \
//   npx ts-node prisma/export-from-api.ts
//
// Output: prisma/data/exported-catalog.json

import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

const API_BASE_URL = (process.env.API_BASE_URL ?? '').replace(/\/$/, '');
const ADMIN_MOBILE = process.env.ADMIN_MOBILE ?? '';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? '';

if (!API_BASE_URL || !ADMIN_MOBILE || !ADMIN_PASSWORD) {
  console.error('Missing env vars. Please set API_BASE_URL, ADMIN_MOBILE, and ADMIN_PASSWORD.');
  process.exit(1);
}

async function apiGet<T>(path: string, token: string): Promise<T | null> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    console.warn(`Skipped ${path} (HTTP ${res.status})`);
    return null;
  }
  return (await res.json()) as T;
}

async function main() {
  console.log(`Logging in to ${API_BASE_URL} as ${ADMIN_MOBILE}...`);
  const loginRes = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobileNumber: ADMIN_MOBILE, password: ADMIN_PASSWORD }),
  });
  if (!loginRes.ok) {
    throw new Error(`Login failed (HTTP ${loginRes.status}): ${await loginRes.text()}`);
  }
  const { accessToken } = (await loginRes.json()) as { accessToken: string };

  const [
    settings,
    plans,
    productCategories,
    products,
    coursesRaw,
    publishedArticles,
    pendingArticles,
    cropCategories,
    crops,
    caseCategories,
    tags,
    regions,
  ] = await Promise.all([
    apiGet<Record<string, unknown>>('/hariharaa/settings', accessToken),
    apiGet<unknown[]>('/hariharaa/plans/manage', accessToken),
    apiGet<unknown[]>('/marketplace/categories/manage', accessToken),
    apiGet<unknown[]>('/marketplace/products/admin', accessToken),
    apiGet<Array<{ id: string }>>('/courses', accessToken),
    apiGet<unknown[]>('/knowledge/published', accessToken),
    apiGet<unknown[]>('/knowledge/pending', accessToken),
    apiGet<unknown[]>('/configuration/crop-categories', accessToken),
    apiGet<unknown[]>('/configuration/crops', accessToken),
    apiGet<unknown[]>('/configuration/case-categories', accessToken),
    apiGet<unknown[]>('/configuration/tags', accessToken),
    apiGet<unknown[]>('/configuration/regions', accessToken),
  ]);

  const courses = [];
  for (const c of coursesRaw ?? []) {
    const lessons = (await apiGet<unknown[]>(`/courses/${c.id}/lessons`, accessToken)) ?? [];
    courses.push({ ...c, lessons });
  }

  const outDir = join(__dirname, 'data');
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, 'exported-catalog.json');

  const payload = {
    exportedAt: new Date().toISOString(),
    sourceApi: API_BASE_URL,
    settings,
    plans: plans ?? [],
    productCategories: productCategories ?? [],
    products: products ?? [],
    courses,
    knowledgeArticles: [...(publishedArticles ?? []), ...(pendingArticles ?? [])],
    cropCategories: cropCategories ?? [],
    crops: crops ?? [],
    caseCategories: caseCategories ?? [],
    tags: tags ?? [],
    regions: regions ?? [],
  };

  writeFileSync(outPath, JSON.stringify(payload, null, 2), 'utf8');
  console.log(`\nExported successfully to ${outPath}`);
  console.log(
    `Counts: plans=${payload.plans.length}, productCategories=${payload.productCategories.length}, ` +
      `products=${payload.products.length}, courses=${payload.courses.length}, ` +
      `articles=${payload.knowledgeArticles.length}, crops=${payload.crops.length}, ` +
      `cropCategories=${payload.cropCategories.length}, caseCategories=${payload.caseCategories.length}, ` +
      `tags=${payload.tags.length}, regions=${payload.regions.length}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
