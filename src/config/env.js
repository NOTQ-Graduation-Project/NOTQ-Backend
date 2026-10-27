import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
    NODE_ENV: z
        .enum(["development", "test", "production"])
        .default("development"),

    PORT: z.coerce.number().int().positive().default(3000),

    JWT_SECRET: z.string().min(32),

    JWT_EXPIRES_IN: z.string().default("15m"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
    console.error(
        "Invalid environment variables:",
        result.error.flatten().fieldErrors,
    );

    process.exit(1);
}

export const env = result.data;