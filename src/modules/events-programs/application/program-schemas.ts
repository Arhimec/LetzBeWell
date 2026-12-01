import { z } from 'zod';
import { BENEFICIARY_GROUPS } from '../domain/program-entities';

export const beneficiaryGroupQuerySchema = z.enum(BENEFICIARY_GROUPS).optional();

export const createProgramSchema = z.object({
  title: z.string().trim().min(1, 'Program title is required').max(160),
  beneficiaryGroup: z.enum(BENEFICIARY_GROUPS),
  summary: z.string().trim().min(1, 'Program summary is required').max(320),
  details: z.string().trim().min(1, 'Program details are required').max(2500),
  targetAudience: z.string().trim().min(1, 'Target audience is required').max(120),
  outcome: z.string().trim().max(400).default(''),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const updateProgramSchema = z
  .object({
    title: z.string().trim().min(1).max(160).optional(),
    beneficiaryGroup: z.enum(BENEFICIARY_GROUPS).optional(),
    summary: z.string().trim().min(1).max(320).optional(),
    details: z.string().trim().min(1).max(2500).optional(),
    targetAudience: z.string().trim().min(1).max(120).optional(),
    outcome: z.string().trim().max(400).optional(),
    sortOrder: z.number().int().min(0).max(999).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field must be provided to update a program',
  });

export const submitProgramInquirySchema = z.object({
  requesterName: z.string().trim().min(1, 'Your name is required').max(120),
  email: z.string().trim().email('Please provide a valid email address').max(254),
  phone: z.string().trim().max(40).default(''),
  organization: z.string().trim().max(160).default(''),
  groupSize: z.string().trim().max(80).default(''),
  message: z.string().trim().min(1, 'Please tell us a bit about your request').max(5000),
  programIds: z
    .array(z.string().uuid('Invalid program identifier'))
    .min(1, 'Please select at least one program')
    .max(20, 'Maximum 20 programs per inquiry'),
});

export const submitContactMessageSchema = z.object({
  senderName: z.string().trim().min(1, 'Your name is required').max(120),
  email: z.string().trim().email('Please provide a valid email address').max(254),
  topic: z.string().trim().min(1, 'Topic is required').max(120),
  message: z
    .string()
    .trim()
    .min(1, 'Message is required')
    .max(5000, 'Message must be 5,000 characters or fewer'),
});
