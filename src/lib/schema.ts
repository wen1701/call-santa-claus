import { z } from "zod";
import { characterIds } from "./model";
export const childSchema = z.object({
  id: z.string().max(64),
  name: z.string().trim().min(1).max(30),
  age: z.number().int().min(3).max(17).optional(),
  wish: z.string().max(250),
  deed: z.string().max(250),
});
export type Child = z.infer<typeof childSchema>;
export const callSchema = z.object({
  character: z.enum(characterIds),
  mode: z.enum(["voice", "video"]).optional(),
  children: z.array(childSchema).max(4),
  language: z.enum(["en", "es", "fr", "de", "it", "pt", "zh"]),
});
export type CallInput = z.infer<typeof callSchema>;
