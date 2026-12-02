import { z } from "zod"

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 72 // longer passwords are silently truncated by the auth provider
export const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/

// Trimmed and lowercased: phone keyboards add trailing spaces and auto-capitalise.
const email = z.string().trim().toLowerCase().email("Enter a valid email address")

export const SignupValidation = z.object({
    name: z.string().trim().min(2, { message: "Enter your name" }).max(50, { message: "Keep it under 50 characters" }),
    username: z.string().trim().regex(USERNAME_PATTERN, { message: "3-20 letters, numbers or underscores" }),
    email,
    password: z
        .string()
        .min(PASSWORD_MIN_LENGTH, { message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters.` })
        .max(PASSWORD_MAX_LENGTH, { message: `Password must be at most ${PASSWORD_MAX_LENGTH} characters.` }),
})

// Sign-in must not enforce the signup rules: older accounts may have shorter passwords.
export const SigninValidation = z.object({
    email,
    password: z.string().min(1, { message: "Enter your password" }),
})
