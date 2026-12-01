import crypto from 'node:crypto';
import { ConflictError, NotFoundError, ValidationError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { isValidUuid, toIsoNoMs } from '@/modules/auth-media';
import type {
  NavPageDTO,
  Page,
  PageSummaryDTO,
  PageWithSectionsDTO,
} from '../domain/entities';
import type { PageRepository, PageSectionRepository } from '../domain/repositories';
import { normalizeAndValidateSlug, slugifyTitle } from '../domain/slug';
import { createPageSchema, updatePageSchema } from './block-schemas';

export class PageCmsService {
  constructor(
    private readonly pages: PageRepository,
    private readonly sections: PageSectionRepository
  ) {}

  async listNavPages(): Promise<NavPageDTO[]> {
    return this.pages.findNavPages();
  }

  async listAllPages(): Promise<PageSummaryDTO[]> {
    return this.pages.findAllSummaries();
  }

  async resolvePage(slugOrId: string): Promise<Page> {
    const trimmed = slugOrId.trim();
    if (!trimmed) {
      throw new NotFoundError('Page not found');
    }

    const byId = isValidUuid(trimmed) ? await this.pages.findById(trimmed) : null;
    const page = byId ?? (await this.pages.findBySlug(trimmed.toLowerCase()));
    if (!page) {
      throw new NotFoundError('Page not found');
    }
    return page;
  }

  async getPageBySlugOrId(slugOrId: string): Promise<PageWithSectionsDTO> {
    const page = await this.resolvePage(slugOrId);
    const pageSections = await this.sections.findByPageId(page.id);
    return {
      ...page,
      sections: pageSections,
    };
  }

  async createPage(
    rawInput: unknown,
    options?: { editorId?: string; isSystemPage?: boolean }
  ): Promise<PageWithSectionsDTO> {
    const parsed = createPageSchema.parse(rawInput);
    const rawSlug = parsed.slug && parsed.slug.length > 0 ? parsed.slug : slugifyTitle(parsed.title);
    const slug = normalizeAndValidateSlug(rawSlug, {
      allowSystemHome: options?.isSystemPage === true,
    });

    const existing = await this.pages.findBySlug(slug);
    if (existing) {
      throw new ConflictError(`A page with web address "/${slug}" already exists.`, 'SLUG_CONFLICT');
    }

    const now = toIsoNoMs(new Date());
    const created = await this.pages.create({
      id: crypto.randomUUID(),
      slug,
      title: parsed.title,
      description: parsed.description,
      isSystemPage: options?.isSystemPage === true,
      showInNav: parsed.showInNav,
      navOrder: parsed.navOrder,
      createdAt: now,
      updatedAt: now,
    });

    logger.info(
      {
        event: 'PageCreated',
        pageId: created.id,
        slug: created.slug,
        editorId: options?.editorId,
      },
      'CMS page created'
    );

    return { ...created, sections: [] };
  }

  async updatePage(
    slugOrId: string,
    rawInput: unknown,
    editorId?: string
  ): Promise<PageWithSectionsDTO> {
    const page = await this.resolvePage(slugOrId);
    const parsed = updatePageSchema.parse(rawInput);

    let nextSlug = page.slug;
    if (parsed.slug !== undefined) {
      const normalized = normalizeAndValidateSlug(parsed.slug, {
        allowSystemHome: page.isSystemPage && page.slug === 'home',
      });

      if (page.isSystemPage && normalized !== page.slug) {
        throw new ValidationError('The root Home page web address cannot be changed.');
      }

      if (normalized !== page.slug) {
        const conflict = await this.pages.findBySlug(normalized);
        if (conflict && conflict.id !== page.id) {
          throw new ConflictError(
            `A page with web address "/${normalized}" already exists.`,
            'SLUG_CONFLICT'
          );
        }
        nextSlug = normalized;
      }
    }

    const updated = await this.pages.update(page.id, {
      slug: nextSlug,
      ...(parsed.title !== undefined ? { title: parsed.title } : {}),
      ...(parsed.description !== undefined ? { description: parsed.description } : {}),
      ...(parsed.showInNav !== undefined ? { showInNav: parsed.showInNav } : {}),
      ...(parsed.navOrder !== undefined ? { navOrder: parsed.navOrder } : {}),
      updatedAt: toIsoNoMs(new Date()),
    });

    if (!updated) {
      throw new NotFoundError('Page not found');
    }

    logger.info(
      { event: 'PageUpdated', pageId: updated.id, slug: updated.slug, editorId },
      'CMS page updated'
    );

    const pageSections = await this.sections.findByPageId(updated.id);
    return { ...updated, sections: pageSections };
  }

  async deletePage(slugOrId: string, editorId?: string): Promise<void> {
    const page = await this.resolvePage(slugOrId);
    if (page.isSystemPage) {
      throw new ValidationError(
        'The Home page cannot be deleted. You can freely edit, add, or remove its sections instead.'
      );
    }

    const deleted = await this.pages.deleteById(page.id);
    if (!deleted) {
      throw new NotFoundError('Page not found');
    }

    logger.info(
      { event: 'PageDeleted', pageId: page.id, slug: page.slug, editorId },
      'CMS page deleted'
    );
  }
}
