import { describe, expect, it } from "vitest";
import { zodResolver } from "@hookform/resolvers/zod";
import { SigninValidation, SignupValidation } from "@/lib/validation";

// The forms validate through react-hook-form's zodResolver, so this checks that the
// resolver and the zod version in use agree with each other, not just the schemas.
const run = (schema: typeof SignupValidation | typeof SigninValidation, values: Record<string, unknown>) =>
  zodResolver(schema as never)(values as never, undefined, { fields: {}, shouldUseNativeValidation: false } as never);

describe("zodResolver with the auth schemas", () => {
  it("returns the parsed (trimmed, lowercased) values when the form is valid", async () => {
    const result = await run(SignupValidation, {
      name: " Ada Lovelace ",
      username: "ada_l",
      email: " ADA@Example.com ",
      password: "correct-horse",
    });
    expect(result.errors).toEqual({});
    expect(result.values).toMatchObject({ name: "Ada Lovelace", email: "ada@example.com" });
  });

  it("reports each invalid field with its message instead of throwing", async () => {
    const result = await run(SignupValidation, { name: "A", username: "no spaces", email: "nope", password: "short" });
    const errors = result.errors as Record<string, { message?: string }>;
    expect(errors.name?.message).toBe("Enter your name");
    expect(errors.username?.message).toBe("3-20 letters, numbers or underscores");
    expect(errors.email?.message).toBe("Enter a valid email address");
    expect(errors.password?.message).toContain("at least 8");
  });

  it("reports an empty sign-in password", async () => {
    const result = await run(SigninValidation, { email: "a@b.co", password: "" });
    const errors = result.errors as Record<string, { message?: string }>;
    expect(errors.password?.message).toBe("Enter your password");
  });
});
