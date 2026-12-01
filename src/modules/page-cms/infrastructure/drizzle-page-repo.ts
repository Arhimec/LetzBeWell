import { asc, eq, sql } from 'drizzle-orm';
import type { AppDatabase } from '@/db/client';
import { pages, pageSections } from '@/db/schema';
import type { NavPageDTO, Page, PageSummaryDTO } from '../domain/entities';
import type { PageRepository } from '../domain/repositories';

export class DrizzlePageRepository implements PageRepository {
  constructor(private readonly db: AppDatabase) {}

  async findAllSummaries(): Promise<PageSummaryDTO[]> {
    const rows = this.db
      .select({
        id: pages.id,
        slug: pages.slug,
        title: pages.title,
        description: pages.description,
        isSystemPage: pages.isSystemPage,
        showInNav: pages.showInNav,
        navOrder: pages.navOrder,
        createdAt: pages.createdAt,
        updatedAt: pages.updatedAt,
        sectionCount: sql<number>`count(${pageSections.id})`,
      })
      .from(pages)
      .leftJoin(pageSections, eq(pages.id, pageSections.pageId))
      .groupBy(pages.id)
      .orderBy(asc(pages.navOrder), asc(pages.createdAt))
      .all();

    return rows.map((row) => ({
      ...row,
      sectionCount: Number(row.sectionCount ?? 0),
    }));
  }

  async findNavPages(): Promise<NavPageDTO[]> {
    return this.db
      .select({
        id: pages.id,
        slug: pages.slug,
        title: pages.title,
        navOrder: pages.navOrder,
      })
      .from(pages)
      .where(eq(pages.showInNav, true))
      .orderBy(asc(pages.navOrder), asc(pages.createdAt))
      .all();
  }

  async findById(id: string): Promise<Page | null> {
    const row = this.db.select().from(pages).where(eq(pages.id, id)).get();
    return row ?? null;
  }

  async findBySlug(slug: string): Promise<Page | null> {
    const row = this.db.select().from(pages).where(eq(pages.slug, slug)).get();
    return row ?? null;
  }

  async create(page: Page): Promise<Page> {
    this.db.insert(pages).values(page).run();
    return page;
  }

  async update(
    id: string,
    patch: Partial<
      Pick<Page, 'slug' | 'title' | 'description' | 'showInNav' | 'navOrder' | 'updatedAt'>
    >
  ): Promise<Page | null> {
    const result = this.db.update(pages).set(patch).where(eq(pages.id, id)).run();
    if (result.changes === 0) return null;
    return this.findById(id);
  }

  async deleteById(id: string): Promise<boolean> {
    const result = this.db.delete(pages).where(eq(pages.id, id)).run();
    return result.changes > 0;
  }
}
