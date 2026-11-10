import { z } from "zod";

const money = z.number({ invalid_type_error: "Ingresá un número" }).finite().min(0, "No puede ser negativo").max(1_000_000_000, "El valor es demasiado grande");
const pct = z.number({ invalid_type_error: "Ingresá un número" }).finite().min(0, "No puede ser negativo").max(99.99, "Tiene que ser menor a 100 %");

export const costLineSchema = z.object({
  name: z.string().trim().min(1, "Poné un nombre").max(80),
  kind: z.enum(["fixed", "percent"]),
  amount: money,
});

export const productSchema = z
  .object({
    name: z.string().trim().min(1, "Poné un nombre al producto").max(120),
    purchaseCost: money,
    overheadPerUnit: money,
    desiredMarginPct: pct,
    currentPrice: money.nullable(),
    notes: z.string().trim().max(500).nullable().optional(),
    costs: z.array(costLineSchema).max(40),
  })
  .superRefine((value, ctx) => {
    const percentSum = value.costs.filter((c) => c.kind === "percent").reduce((acc, c) => acc + c.amount, 0);
    if (percentSum + value.desiredMarginPct >= 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["desiredMarginPct"],
        message: "Los porcentajes más el margen suman 100 % o más. Bajalos para poder calcular un precio.",
      });
    }
  });

export type ProductInput = z.infer<typeof productSchema>;

export const expenseSchema = z.object({
  name: z.string().trim().min(1, "Poné un nombre").max(80),
  monthlyAmount: money,
});

export const emailSchema = z.string().trim().toLowerCase().email("Ingresá un email válido").max(254);

export const checkoutSchema = z.object({
  email: emailSchema,
  acceptTerms: z.literal(true, { errorMap: () => ({ message: "Tenés que aceptar las condiciones" }) }),
});

export const manualAccessSchema = z.object({
  email: emailSchema,
  source: z.enum(["MANUAL", "PROMO"]),
  note: z.string().trim().max(200).optional(),
});

export const priceSchema = z.number().int().min(1).max(100_000_000);
