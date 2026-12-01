import { z } from 'zod';
import { MIN_PASSWORD_LENGTH } from '../domain/value-objects';

export const loginRequestSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').max(254),
  password: z.string().min(1, 'Password is required').max(200),
});

export const bootstrapEditorSchema = z.object({
  email: z.string().trim().email('Invalid email address').max(254),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
    .max(200),
  displayName: z.string().trim().min(1, 'Display name is required').max(100),
});

export const mediaKindQuerySchema = z.enum(['image', 'document']).optional();

export const mediaAltTextSchema = z
  .string()
  .trim()
  .max(255, 'Alt text must be 255 characters or fewer')
  .default('');

export type LoginRequestInput = z.infer<typeof loginRequestSchema>;
export type BootstrapEditorInput = z.infer<typeof bootstrapEditorSchema>;
