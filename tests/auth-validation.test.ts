import { describe, expect, it } from "vitest";
import { SigninValidation, SignupValidation, USERNAME_PATTERN } from "@/lib/validation";

const valid = { name: "Finley Harrison", username: "finley_h", email: "finley@example.com", password: "correct horse" };

describe("SignupValidation", () => {
  it("accepts a valid sign-up", () => {
    expect(SignupValidation.safeParse(valid).success).toBe(true);
  });

  it("trims and lowercases the email, so phone keyboards do not cause 'invalid email'", () => {
    const result = SignupValidation.parse({ ...valid, email: "  Finley@Example.COM " });
    expect(result.email).toBe("finley@example.com");
  });

  it("trims the name and username", () => {
    const result = SignupValidation.parse({ ...valid, name: "  Fin  ", username: " finley_h " });
    expect(result.name).toBe("Fin");
    expect(result.username).toBe("finley_h");
  });

  it.each(["ab", "has space", "bad!char", "a".repeat(21), "émile", ""])("rejects the username %j", (username) => {
    expect(SignupValidation.safeParse({ ...valid, username }).success).toBe(false);
  });

  it.each(["abc", "user_01", "A_B", "a".repeat(20)])("accepts the username %j", (username) => {
    expect(USERNAME_PATTERN.test(username)).toBe(true);
  });

  it("enforces the password length range", () => {
    expect(SignupValidation.safeParse({ ...valid, password: "short" }).success).toBe(false);
    expect(SignupValidation.safeParse({ ...valid, password: "x".repeat(8) }).success).toBe(true);
    expect(SignupValidation.safeParse({ ...valid, password: "x".repeat(73) }).success).toBe(false);
  });

  it("rejects a badly formed email with a readable message", () => {
    const result = SignupValidation.safeParse({ ...valid, email: "not-an-email" });
    expect(result.success).toBe(false);
    expect(!result.success && result.error.issues[0].message).toBe("Enter a valid email address");
  });
});

describe("SigninValidation", () => {
  it("does not apply the sign-up password rules, so accounts with shorter passwords can still sign in", () => {
    expect(SigninValidation.safeParse({ email: "a@b.co", password: "abc" }).success).toBe(true);
  });

  it("still requires a password", () => {
    expect(SigninValidation.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });

  it("normalises the email", () => {
    expect(SigninValidation.parse({ email: " A@B.CO ", password: "x" }).email).toBe("a@b.co");
  });
});
