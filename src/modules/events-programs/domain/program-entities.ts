import type { EmailDeliveryStatus } from './event-entities';

export const BENEFICIARY_GROUPS = ['kids', 'adults', 'workplaces', 'community'] as const;
export type BeneficiaryGroup = (typeof BENEFICIARY_GROUPS)[number];

export interface ProgramEntity {
  id: string;
  title: string;
  beneficiaryGroup: BeneficiaryGroup;
  summary: string;
  details: string;
  targetAudience: string;
  outcome: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProgramSnapshot {
  programId: string;
  title: string;
  beneficiaryGroup: BeneficiaryGroup;
}

export interface ProgramInquiryEntity {
  id: string;
  requesterName: string;
  email: string;
  phone: string;
  organization: string;
  groupSize: string;
  message: string;
  selectedPrograms: ProgramSnapshot[];
  emailStatus: EmailDeliveryStatus;
  emailError: string | null;
  createdAt: string;
}

export interface ContactMessageEntity {
  id: string;
  senderName: string;
  email: string;
  topic: string;
  message: string;
  emailStatus: EmailDeliveryStatus;
  emailError: string | null;
  createdAt: string;
}
