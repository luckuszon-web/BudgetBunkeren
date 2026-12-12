/** Zod-skemaer for kvitteringsscanning (AI-svar og gemte scanninger). */
import { z } from "zod";

/** Varegrupper – samme liste som serveren (supabase/functions/advisor/tasks.ts). */
export const RECEIPT_GROUPS = [
  "Frugt og grønt", "Kød og fisk", "Mejeri og æg", "Brød og bager", "Kolonial", "Frost", "Færdigmad", "Slik og snacks",
  "Drikkevarer", "Alkohol", "Tobak", "Husholdning", "Personlig pleje", "Apotek og sundhed", "Baby og børn", "Kæledyr",
  "Tøj og sko", "Elektronik", "Bolig og have", "Fritid og hobby", "Restaurant og café", "Transport", "Pant", "Rabat", "Andet",
] as const;

const num = z.coerce.number().finite();
export const ReceiptItemSchema = z.object({
  name: z.string().trim().max(80).catch(""),
  amount: num.catch(0),
  group: z.string().max(40).catch("Andet").transform((g) => ((RECEIPT_GROUPS as readonly string[]).includes(g) ? g : "Andet")),
  category_id: z.string().max(40).nullish().transform((c) => c || null).catch(null),
});
/** Det AI læste på kvitteringen. */
export const ReceiptReadSchema = z.object({
  store: z.string().trim().max(80).catch(""),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).catch(""),
  total: num.catch(0),
  items: z.array(ReceiptItemSchema).max(200).catch([]),
});
export type ReceiptItem = z.infer<typeof ReceiptItemSchema>;
export type ReceiptRead = z.infer<typeof ReceiptReadSchema>;
/** En gemt scanning. */
export interface ReceiptScan extends ReceiptRead { id: string; tx_id: string | null; created: string }
