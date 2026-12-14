import { z } from 'zod';

export const chatHistoryMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(1500),
});

export const chatRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'Please write a message before sending.')
    .max(1200, 'Please keep your message under 1,200 characters.'),
  history: z.array(chatHistoryMessageSchema).max(12).default([]),
});

export type ChatRequestInput = z.infer<typeof chatRequestSchema>;
