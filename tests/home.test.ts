// @vitest-environment jsdom
import { createElement } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  user: { accountId: "me", name: "Finley Harrison", username: "finley", followingCount: 4 as number | undefined },
  toast: vi.fn(),
  api: {
    addFollow: vi.fn(),
    getFollowerSuggestions: vi.fn(),
    getSuggestedPeople: vi.fn(),
    fetchFollowFeedRpcBatch: vi.fn(),
    fetchFollowedActivitiesLegacyPage: vi.fn(),
    getTrendingAlbums: vi.fn(),
    getTrendingSongs: vi.fn(),
    getAlbumRecommendations: vi.fn(),
  },
}));

vi.mock("@/lib/AuthContext", () => ({ useUserContext: () => ({ user: h.user }) }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: h.toast }) }));
vi.mock("@/lib/supabase/api", () => ({ ...h.api, aggregateFeedActivities: (activities: unknown[]) => activities, timeAgo: () => "5m ago" }));

import Home from "@/_root/pages/Home";

const ACTIVITY = {
  id: "a1", userId: "u1", username: "maya", type: "listen", targetType: "song", targetId: "s1",
  targetName: "Motion Sickness", album_cover_url: null, date: "2026-12-02T15:00:00Z", isAggregated: false, groupedActivities: [],
};
const MUTUAL_PERSON = { id: "p1", username: "priya", name: "Priya", avatar_url: "/priya.png", mutual_count: 1 };
const ACTIVE_PERSON = { userId: "p2", username: "jonah", name: "Jonah", avatarUrl: "/jonah.png", reason: "Recently active" };

const renderHome = () => render(createElement(MemoryRouter, null, createElement(Home)));
const followButtons = () => screen.getAllByRole("button", { name: "Follow" });

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
  localStorage.clear();
  h.user.followingCount = 4;
  h.toast.mockReset();
  for (const fn of Object.values(h.api)) fn.mockReset();
  h.api.fetchFollowFeedRpcBatch.mockResolvedValue({ rawActivities: [ACTIVITY], nextCursor: null });
  h.api.getFollowerSuggestions.mockResolvedValue([MUTUAL_PERSON]);
  h.api.getSuggestedPeople.mockResolvedValue([]);
  h.api.getTrendingAlbums.mockResolvedValue([]);
  h.api.getTrendingSongs.mockResolvedValue([]);
  h.api.getAlbumRecommendations.mockResolvedValue([]);
  h.api.addFollow.mockResolvedValue(true);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Home with a busy feed", () => {
  it("shows the feed without the buttons that repeat the sidebar", async () => {
    renderHome();

    expect(await screen.findByText("Motion Sickness")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Library" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Search" })).toBeNull();
    expect(screen.queryByText("Your feed fills up", { exact: false })).toBeNull();
  });

  it("does not fetch trending until the panel is opened, since it starts collapsed", async () => {
    const { container } = renderHome();
    await screen.findByText("Motion Sickness");

    expect(h.api.getTrendingAlbums).not.toHaveBeenCalled();
    expect(h.api.getTrendingSongs).not.toHaveBeenCalled();

    fireEvent.click(container.querySelector("#home-trending-toggle-desktop")!);

    await waitFor(() => expect(h.api.getTrendingAlbums).toHaveBeenCalledTimes(1));
    expect(h.api.getTrendingSongs).toHaveBeenCalledTimes(1);
  });

  it("gives the two trending toggles different ids, so each controls its own panel", async () => {
    const { container } = renderHome();
    await screen.findByText("Motion Sickness");

    const ids = [...container.querySelectorAll("[id]")].map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(container.querySelector("#home-trending-toggle-mobile")).not.toBeNull();
    expect(container.querySelector("#home-trending-toggle-desktop")).not.toBeNull();
  });

  it("uses mutual-follow suggestions when there are some, with correct grammar", async () => {
    renderHome();
    await screen.findByText("Motion Sickness");

    await waitFor(() => expect(screen.getAllByText("1 mutual follow").length).toBeGreaterThan(0));
    expect(h.api.getSuggestedPeople).not.toHaveBeenCalled();
  });

  it("lets the suggestions be hidden", async () => {
    renderHome();
    await screen.findByText("Motion Sickness");

    expect(await screen.findByLabelText("Hide suggestions")).toBeTruthy();
  });
});

describe("Home for an account that follows nobody (the feed is quiet)", () => {
  beforeEach(() => {
    h.user.followingCount = 0;
    h.api.fetchFollowFeedRpcBatch.mockResolvedValue({ rawActivities: [], nextCursor: null });
    h.api.getFollowerSuggestions.mockResolvedValue([]);
    h.api.getSuggestedPeople.mockResolvedValue([ACTIVE_PERSON]);
  });

  it("explains how to get started instead of a dead end, with a way to pick favourites", async () => {
    renderHome();

    expect(await screen.findByText("Follow a few people to fill your feed")).toBeTruthy();
    const pick = screen.getByRole("link", { name: "Pick your favorite albums" });
    expect(pick.getAttribute("href")).toBe("/welcome");
    expect(screen.getByRole("link", { name: "Find people" }).getAttribute("href")).toBe("/search");
    expect(screen.queryByText("No more activity")).toBeNull();
  });

  it("falls back to recently active people, because a new account has no mutual follows", async () => {
    renderHome();

    await waitFor(() => expect(screen.getAllByText("jonah").length).toBeGreaterThan(0));
    expect(h.api.getSuggestedPeople).toHaveBeenCalledWith("me", []);
    expect(screen.getAllByText("Recently active").length).toBeGreaterThan(0);
    expect(screen.queryByText("0 mutual follows")).toBeNull();
  });

  it("shows trending without being asked, since there is nothing else to show", async () => {
    const { container } = renderHome();
    await screen.findByText("Follow a few people to fill your feed");

    await waitFor(() => expect(h.api.getTrendingAlbums).toHaveBeenCalledTimes(1));
    expect(container.querySelector("#home-trending-toggle-desktop")!.getAttribute("aria-expanded")).toBe("true");
  });

  it("does not let the suggestions be hidden, because they are the way out of an empty page", async () => {
    renderHome();
    await screen.findByText("Follow a few people to fill your feed");
    await waitFor(() => expect(screen.getAllByText("jonah").length).toBeGreaterThan(0));

    expect(screen.queryByLabelText("Hide suggestions")).toBeNull();
  });

  it("says something different when you do follow people but they have been quiet", async () => {
    h.user.followingCount = 3;
    renderHome();

    expect(await screen.findByText("Nothing new from the people you follow")).toBeTruthy();
  });
});

describe("following someone from the suggestions", () => {
  it("removes them from the list and remembers that", async () => {
    renderHome();
    await screen.findByText("Motion Sickness");
    await waitFor(() => expect(screen.getAllByText("priya").length).toBeGreaterThan(0));

    fireEvent.click(followButtons()[0]);

    await waitFor(() => expect(screen.queryAllByText("priya")).toHaveLength(0));
    expect(h.api.addFollow).toHaveBeenCalledWith("p1", "me");
    expect(JSON.parse(localStorage.getItem("follower_suggestions_me")!)).toEqual([]);
  });

  it("keeps them in the list and says so when the follow fails", async () => {
    h.api.addFollow.mockResolvedValue(false);
    renderHome();
    await screen.findByText("Motion Sickness");
    await waitFor(() => expect(screen.getAllByText("priya").length).toBeGreaterThan(0));
    const listed = screen.getAllByText("priya").length;

    fireEvent.click(followButtons()[0]);

    await waitFor(() => expect(h.toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Couldn't follow" })));
    expect(screen.getAllByText("priya")).toHaveLength(listed);
  });
});
