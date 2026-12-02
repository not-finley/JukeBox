import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/AuthContext", () => ({ useUserContext: () => ({ user: { accountId: "u1", name: "Finley Harrison", username: "finley" } }) }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/lib/integrations/spotify", () => ({ getSpotifyToken: vi.fn(), searchSpotifyByType: vi.fn() }));
vi.mock("@/lib/supabase/api", () => ({
  MAX_TASTE_PICKS: 5,
  addFollow: vi.fn(),
  removeFollow: vi.fn(),
  getSuggestedPeople: vi.fn(),
  saveTasteSelections: vi.fn(),
  createUserAccount: vi.fn(),
  isUsernameTaken: vi.fn(),
}));
vi.mock("@/lib/supabaseClient", () => ({ supabase: { auth: { signInWithPassword: vi.fn(), signInWithOAuth: vi.fn() } } }));

import Welcome from "@/_root/pages/Welcome";
import SignupForm from "@/_auth/forms/SignupForm";

// React marks text boundaries with <!-- --> comments; drop them so assertions read like the visible text.
const render = (component: Parameters<typeof createElement>[0]) =>
  renderToString(
    createElement(QueryClientProvider, { client: new QueryClient() }, createElement(MemoryRouter, null, createElement(component)))
  ).replace(/<!-- -->/g, "");

describe("Welcome page (first render)", () => {
  const html = render(Welcome);

  it("greets the user by first name and explains the step", () => {
    expect(html).toContain("Welcome, Finley");
    expect(html).toContain("Pick up to 5 albums you love");
  });

  it("starts with five empty slots, nothing chosen, and a labelled search box", () => {
    expect(html).toContain("0 of 5 chosen");
    expect(html).toContain('for="taste-search"');
    expect(html).toContain('id="taste-search"');
  });

  it("cannot continue until something is picked, but can always be skipped", () => {
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Continue<\/button>/);
    expect(html).toMatch(/<button[^>]*>Skip for now<\/button>/);
    expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*>Skip for now<\/button>/);
  });
});

describe("SignupForm", () => {
  const html = render(SignupForm);

  it("uses the right input types and autocomplete hints", () => {
    expect(html).toMatch(/<input[^>]*type="email"[^>]*autoComplete="email"|<input[^>]*autoComplete="email"[^>]*type="email"/i);
    expect(html).toMatch(/autoComplete="new-password"/i);
    expect(html).toMatch(/autoComplete="username"/i);
    expect(html).toMatch(/autoComplete="name"/i);
  });

  it("explains the password rule and links the Privacy Policy", () => {
    expect(html).toContain("At least 8 characters.");
    expect(html).toContain('href="/privacy"');
  });

  it("has a labelled show-password toggle and an enabled submit button", () => {
    expect(html).toContain('aria-label="Show password"');
    expect(html).toMatch(/<button[^>]*type="submit"[^>]*>Sign up<\/button>/);
    expect(html).not.toMatch(/<button[^>]*disabled=""[^>]*>Sign up<\/button>/);
  });
});
