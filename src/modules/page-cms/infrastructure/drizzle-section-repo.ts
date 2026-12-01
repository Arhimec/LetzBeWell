import type Database from 'better-sqlite3';
import { asc, eq } from 'drizzle-orm';
import type { AppDatabase } from '@/db/client';
import { pageSections } from '@/db/schema';
import type { BlockContent, PageSection, SectionBlockType } from '../domain/entities';
import type { CreateSectionRecord, PageSectionRepository } from '../domain/repositories';

function mapRow(row: typeof pageSections.$inferSelect): PageSection {
  return {
    id: row.id,
    pageId: row.pageId,
    blockType: row.blockType as SectionBlockType,
    sortOrder: row.sortOrder,
    content: JSON.parse(row.contentJson) as BlockContent,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export class DrizzlePageSectionRepository implements PageSectionRepository {
  constructor(
    private readonly db: AppDatabase,
    private readonly sqlite: Database.Database
  ) {}

  private queryPageSectionsSync(pageId: string): PageSection[] {
    return this.db
      .select()
      .from(pageSections)
      .where(eq(pageSections.pageId, pageId))
      .orderBy(asc(pageSections.sortOrder), asc(pageSections.createdAt))
      .all()
      .map(mapRow);
  }

  async findByPageId(pageId: string): Promise<PageSection[]> {
    return this.queryPageSectionsSync(pageId);
  }

  async findById(id: string): Promise<PageSection | null> {
    const row = this.db.select().from(pageSections).where(eq(pageSections.id, id)).get();
    return row ? mapRow(row) : null;
  }

  async createAtOrder(
    section: CreateSectionRecord,
    insertAfterSectionId?: string
  ): Promise<{ created: PageSection; sections: PageSection[] }> {
    const runTx = this.sqlite.transaction(() => {
      const existing = this.queryPageSectionsSync(section.pageId);
      let insertIndex = existing.length;

      if (insertAfterSectionId) {
        const afterIdx = existing.findIndex((s) => s.id === insertAfterSectionId);
        if (afterIdx >= 0) {
          insertIndex = afterIdx + 1;
        }
      }

      // Shift subsequent sections down if inserting in the middle
      for (let i = existing.length - 1; i >= insertIndex; i -= 1) {
        const item = existing[i];
        if (!item) continue;
        this.db
          .update(pageSections)
          .set({ sortOrder: i + 1 })
          .where(eq(pageSections.id, item.id))
          .run();
      }

      this.db
        .insert(pageSections)
        .values({
          id: section.id,
          pageId: section.pageId,
          blockType: section.blockType,
          sortOrder: insertIndex,
          contentJson: JSON.stringify(section.content),
          createdAt: section.createdAt,
          updatedAt: section.updatedAt,
        })
        .run();

      const allSections = this.queryPageSectionsSync(section.pageId);
      const created = allSections.find((s) => s.id === section.id);
      if (!created) {
        throw new Error('Failed to retrieve newly created section');
      }
      return { created, sections: allSections };
    });

    return runTx();
  }

  async update(
    id: string,
    patch: { blockType?: SectionBlockType; content: BlockContent; updatedAt: string }
  ): Promise<PageSection | null> {
    const result = this.db
      .update(pageSections)
      .set({
        ...(patch.blockType ? { blockType: patch.blockType } : {}),
        contentJson: JSON.stringify(patch.content),
        updatedAt: patch.updatedAt,
      })
      .where(eq(pageSections.id, id))
      .run();

    if (result.changes === 0) return null;
    return this.findById(id);
  }

  async deleteAndCompact(id: string): Promise<{ pageId: string; sections: PageSection[] } | null> {
    const runTx = this.sqlite.transaction(() => {
      const row = this.db.select().from(pageSections).where(eq(pageSections.id, id)).get();
      if (!row) return null;

      this.db.delete(pageSections).where(eq(pageSections.id, id)).run();

      const remaining = this.queryPageSectionsSync(row.pageId);
      for (let idx = 0; idx < remaining.length; idx += 1) {
        const item = remaining[idx];
        if (item && item.sortOrder !== idx) {
          this.db
            .update(pageSections)
            .set({ sortOrder: idx })
            .where(eq(pageSections.id, item.id))
            .run();
        }
      }

      return {
        pageId: row.pageId,
        sections: this.queryPageSectionsSync(row.pageId),
      };
    });

    return runTx();
  }

  async reorderTransaction(
    pageId: string,
    orderedSectionIds: string[],
    updatedAt: string
  ): Promise<PageSection[]> {
    const runTx = this.sqlite.transaction(() => {
      for (let idx = 0; idx < orderedSectionIds.length; idx += 1) {
        const secId = orderedSectionIds[idx];
        if (!secId) continue;
        this.db
          .update(pageSections)
          .set({ sortOrder: idx, updatedAt })
          .where(eq(pageSections.id, secId))
          .run();
      }
      return this.queryPageSectionsSync(pageId);
    });

    return runTx();
  }
}
