import { asc, desc, eq, inArray, sql } from 'drizzle-orm';
import type { AppDatabase } from '@/db/client';
import { contactMessages, programInquiries, programs } from '@/db/schema';
import type { EmailDeliveryStatus } from '../domain/event-entities';
import type {
  BeneficiaryGroup,
  ContactMessageEntity,
  ProgramEntity,
  ProgramInquiryEntity,
  ProgramSnapshot,
} from '../domain/program-entities';
import type {
  ContactMessageRepository,
  ProgramInquiryRepository,
  ProgramRepository,
} from '../domain/program-repositories';

export class DrizzleProgramRepository implements ProgramRepository {
  constructor(private readonly db: AppDatabase) {}

  async findAll(group?: BeneficiaryGroup): Promise<ProgramEntity[]> {
    if (group) {
      return this.db
        .select()
        .from(programs)
        .where(eq(programs.beneficiaryGroup, group))
        .orderBy(asc(programs.sortOrder), asc(programs.createdAt))
        .all();
    }
    return this.db
      .select()
      .from(programs)
      .orderBy(asc(programs.beneficiaryGroup), asc(programs.sortOrder), asc(programs.createdAt))
      .all();
  }

  async findById(id: string): Promise<ProgramEntity | null> {
    const row = this.db.select().from(programs).where(eq(programs.id, id)).get();
    return row ?? null;
  }

  async findByIds(ids: string[]): Promise<ProgramEntity[]> {
    if (ids.length === 0) return [];
    return this.db.select().from(programs).where(inArray(programs.id, ids)).all();
  }

  async countAll(): Promise<number> {
    const row = this.db
      .select({ count: sql<number>`count(*)` })
      .from(programs)
      .get();
    return Number(row?.count ?? 0);
  }

  async create(program: ProgramEntity): Promise<ProgramEntity> {
    this.db.insert(programs).values(program).run();
    return program;
  }

  async update(
    id: string,
    patch: Partial<
      Pick<
        ProgramEntity,
        | 'title'
        | 'beneficiaryGroup'
        | 'summary'
        | 'details'
        | 'targetAudience'
        | 'outcome'
        | 'sortOrder'
        | 'updatedAt'
      >
    >
  ): Promise<ProgramEntity | null> {
    const result = this.db.update(programs).set(patch).where(eq(programs.id, id)).run();
    if (result.changes === 0) return null;
    return this.findById(id);
  }

  async deleteById(id: string): Promise<boolean> {
    const result = this.db.delete(programs).where(eq(programs.id, id)).run();
    return result.changes > 0;
  }
}

export class DrizzleProgramInquiryRepository implements ProgramInquiryRepository {
  constructor(private readonly db: AppDatabase) {}

  async create(inquiry: ProgramInquiryEntity): Promise<ProgramInquiryEntity> {
    this.db
      .insert(programInquiries)
      .values({
        id: inquiry.id,
        requesterName: inquiry.requesterName,
        email: inquiry.email,
        phone: inquiry.phone,
        organization: inquiry.organization,
        groupSize: inquiry.groupSize,
        message: inquiry.message,
        selectedProgramsJson: JSON.stringify(inquiry.selectedPrograms),
        emailStatus: inquiry.emailStatus,
        emailError: inquiry.emailError,
        createdAt: inquiry.createdAt,
      })
      .run();
    return inquiry;
  }

  async findAll(): Promise<ProgramInquiryEntity[]> {
    const rows = this.db
      .select()
      .from(programInquiries)
      .orderBy(desc(programInquiries.createdAt))
      .all();

    return rows.map((row) => ({
      id: row.id,
      requesterName: row.requesterName,
      email: row.email,
      phone: row.phone,
      organization: row.organization,
      groupSize: row.groupSize,
      message: row.message,
      selectedPrograms: JSON.parse(row.selectedProgramsJson) as ProgramSnapshot[],
      emailStatus: row.emailStatus,
      emailError: row.emailError,
      createdAt: row.createdAt,
    }));
  }

  async updateEmailStatus(
    id: string,
    status: EmailDeliveryStatus,
    emailError: string | null = null
  ): Promise<void> {
    this.db
      .update(programInquiries)
      .set({ emailStatus: status, emailError })
      .where(eq(programInquiries.id, id))
      .run();
  }
}

export class DrizzleContactMessageRepository implements ContactMessageRepository {
  constructor(private readonly db: AppDatabase) {}

  async create(message: ContactMessageEntity): Promise<ContactMessageEntity> {
    this.db.insert(contactMessages).values(message).run();
    return message;
  }

  async findAll(): Promise<ContactMessageEntity[]> {
    return this.db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).all();
  }

  async updateEmailStatus(
    id: string,
    status: EmailDeliveryStatus,
    emailError: string | null = null
  ): Promise<void> {
    this.db
      .update(contactMessages)
      .set({ emailStatus: status, emailError })
      .where(eq(contactMessages.id, id))
      .run();
  }
}
