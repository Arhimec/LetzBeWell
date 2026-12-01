import type { EmailDeliveryStatus } from './event-entities';
import type {
  BeneficiaryGroup,
  ContactMessageEntity,
  ProgramEntity,
  ProgramInquiryEntity,
} from './program-entities';

export interface ProgramRepository {
  findAll(group?: BeneficiaryGroup): Promise<ProgramEntity[]>;
  findById(id: string): Promise<ProgramEntity | null>;
  findByIds(ids: string[]): Promise<ProgramEntity[]>;
  countAll(): Promise<number>;
  create(program: ProgramEntity): Promise<ProgramEntity>;
  update(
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
  ): Promise<ProgramEntity | null>;
  deleteById(id: string): Promise<boolean>;
}

export interface ProgramInquiryRepository {
  create(inquiry: ProgramInquiryEntity): Promise<ProgramInquiryEntity>;
  findAll(): Promise<ProgramInquiryEntity[]>;
  updateEmailStatus(
    id: string,
    status: EmailDeliveryStatus,
    emailError?: string | null
  ): Promise<void>;
}

export interface ContactMessageRepository {
  create(message: ContactMessageEntity): Promise<ContactMessageEntity>;
  findAll(): Promise<ContactMessageEntity[]>;
  updateEmailStatus(
    id: string,
    status: EmailDeliveryStatus,
    emailError?: string | null
  ): Promise<void>;
}
