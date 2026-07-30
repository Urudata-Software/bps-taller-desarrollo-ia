import { z } from "zod";

export const loginFormSchema = z.object({
  email: z.string().email("Ingresá un email válido"),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

export const registerFormSchema = z.object({
  email: z.string().email("Ingresá un email válido"),
  displayName: z
    .string()
    .trim()
    .min(1, "El nombre es obligatorio")
    .max(60, "Máximo 60 caracteres"),
});

export type RegisterFormValues = z.infer<typeof registerFormSchema>;
