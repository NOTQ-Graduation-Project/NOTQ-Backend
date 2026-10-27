import { z } from "zod";

const emailSchema = z
    .string()
    .trim()
    .email("Invalid email")
    .transform((email) => email.toLowerCase());

const passwordSchema = z
    .string()
    .min(8, "Password must be at least 8 characters")
    .refine(
        (password) => Buffer.byteLength(password, "utf8") <= 72,
        "Password must not exceed 72 bytes",
    );

export const registerSchema = z.object({
    fullName: z.string().trim().min(2).max(80),
    email: emailSchema,
    password: passwordSchema,
});

export const loginSchema = z.object({
    email: emailSchema,
    password: z.string().min(1, "Password is required"),
});