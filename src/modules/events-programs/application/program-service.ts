import crypto from 'node:crypto';
import { NotFoundError, ValidationError } from '@/lib/errors';
import { logger } from '@/lib/logger';
import { isValidUuid, normalizeEmail, toIsoNoMs } from '@/modules/auth-media';
import type {
  BeneficiaryGroup,
  ProgramEntity,
  ProgramInquiryEntity,
  ProgramSnapshot,
} from '../domain/program-entities';
import type {
  ProgramInquiryRepository,
  ProgramRepository,
} from '../domain/program-repositories';
import type { EmailNotificationService } from './email-service';
import {
  createProgramSchema,
  submitProgramInquirySchema,
  updateProgramSchema,
} from './program-schemas';

export class ProgramService {
  constructor(private readonly programs: ProgramRepository) {}

  async listPrograms(group?: BeneficiaryGroup): Promise<ProgramEntity[]> {
    return this.programs.findAll(group);
  }

  async getProgramById(id: string): Promise<ProgramEntity> {
    if (!isValidUuid(id)) {
      throw new NotFoundError('Program not found');
    }
    const program = await this.programs.findById(id);
    if (!program) {
      throw new NotFoundError('Program not found');
    }
    return program;
  }

  async createProgram(rawInput: unknown, editorId?: string): Promise<ProgramEntity> {
    const parsed = createProgramSchema.parse(rawInput);
    const now = toIsoNoMs(new Date());

    const created = await this.programs.create({
      id: crypto.randomUUID(),
      title: parsed.title,
      beneficiaryGroup: parsed.beneficiaryGroup,
      summary: parsed.summary,
      details: parsed.details,
      targetAudience: parsed.targetAudience,
      outcome: parsed.outcome,
      sortOrder: parsed.sortOrder,
      createdAt: now,
      updatedAt: now,
    });

    logger.info(
      {
        event: 'ProgramCreated',
        programId: created.id,
        beneficiaryGroup: created.beneficiaryGroup,
        editorId,
      },
      'Program created'
    );
    return created;
  }

  async updateProgram(id: string, rawInput: unknown, editorId?: string): Promise<ProgramEntity> {
    if (!isValidUuid(id)) {
      throw new NotFoundError('Program not found');
    }
    const parsed = updateProgramSchema.parse(rawInput);
    const updated = await this.programs.update(id, {
      ...parsed,
      updatedAt: toIsoNoMs(new Date()),
    });
    if (!updated) {
      throw new NotFoundError('Program not found');
    }

    logger.info({ event: 'ProgramUpdated', programId: updated.id, editorId }, 'Program updated');
    return updated;
  }

  async deleteProgram(id: string, editorId?: string): Promise<void> {
    if (!isValidUuid(id)) {
      throw new NotFoundError('Program not found');
    }
    const deleted = await this.programs.deleteById(id);
    if (!deleted) {
      throw new NotFoundError('Program not found');
    }
    logger.info({ event: 'ProgramDeleted', programId: id, editorId }, 'Program deleted');
  }
}

export class ProgramInquiryService {
  constructor(
    private readonly programs: ProgramRepository,
    private readonly inquiries: ProgramInquiryRepository,
    private readonly emailService: EmailNotificationService
  ) {}

  async listInquiries(): Promise<ProgramInquiryEntity[]> {
    return this.inquiries.findAll();
  }

  async submitInquiry(rawInput: unknown): Promise<ProgramInquiryEntity> {
    const parsed = submitProgramInquirySchema.parse(rawInput);
    const email = normalizeEmail(parsed.email);

    const uniqueIds = Array.from(new Set(parsed.programIds));
    const foundPrograms = await this.programs.findByIds(uniqueIds);
    if (foundPrograms.length !== uniqueIds.length) {
      throw new ValidationError(
        'One or more selected programs are no longer available. Please refresh and try again.'
      );
    }

    // Preserve selection order in immutable snapshots (ADR-005)
    const byId = new Map(foundPrograms.map((p) => [p.id, p]));
    const snapshots: ProgramSnapshot[] = uniqueIds.map((pid) => {
      const prog = byId.get(pid);
      if (!prog) {
        throw new ValidationError('Selected program could not be resolved');
      }
      return {
        programId: prog.id,
        title: prog.title,
        beneficiaryGroup: prog.beneficiaryGroup,
      };
    });

    const created = await this.inquiries.create({
      id: crypto.randomUUID(),
      requesterName: parsed.requesterName,
      email,
      phone: parsed.phone,
      organization: parsed.organization,
      groupSize: parsed.groupSize,
      message: parsed.message,
      selectedPrograms: snapshots,
      emailStatus: 'pending',
      emailError: null,
      createdAt: toIsoNoMs(new Date()),
    });

    logger.info(
      {
        event: 'ProgramInquirySubmitted',
        inquiryId: created.id,
        programCount: snapshots.length,
      },
      'Program inquiry submitted'
    );

    // Post-commit non-blocking SMTP visitor receipt + staff alert (ADR-004)
    const emailOutcome = await this.emailService.sendProgramInquiryEmails({
      requesterName: created.requesterName,
      email: created.email,
      phone: created.phone || undefined,
      organization: created.organization || undefined,
      groupSize: created.groupSize || undefined,
      message: created.message,
      programTitles: snapshots.map((s) => s.title),
    });

    await this.inquiries.updateEmailStatus(created.id, emailOutcome.status, emailOutcome.error);

    return {
      ...created,
      emailStatus: emailOutcome.status,
      emailError: emailOutcome.error,
    };
  }
}
