import { parseTimestamp } from "@/lib/supabase/api/utils/format";

export type LibraryTab = "reviews" | "ratings" | "listens" | "playlists";
export type LibrarySort = "newest" | "oldest" | "rating";

export function groupLibraryItems(
  items: any[],
  sortBy: LibrarySort,
  activeSection: LibraryTab,
  now: Date = new Date()
): Record<string, any[]> {
  if (items.length === 0) return {};

  const groups: Record<string, any[]> = {};

  if (sortBy === "rating" && activeSection === "ratings") {
    [5, 4, 3, 2, 1].forEach((star) => {
      const match = items.filter((item) => Math.floor(item.rating) === star);
      if (match.length > 0) groups[`${star} Stars`] = match;
    });
    return groups;
  }

  if (sortBy === "newest" || sortBy === "oldest") {
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const oneDayMs = 24 * 60 * 60 * 1000;

    items.forEach((item) => {
      const rawDateStr = item.createdAt || item.rating_date || item.listen_date;
      // Stored timestamps may lack a timezone; read them as UTC so the day is the viewer's real local day.
      const itemDate = rawDateStr ? parseTimestamp(rawDateStr) : new Date();
      
      const itemMidnight = new Date(
        itemDate.getFullYear(),
        itemDate.getMonth(),
        itemDate.getDate()
      ).getTime();

      let diffInDays = Math.floor((todayMidnight - itemMidnight) / oneDayMs);

      // A device clock slightly behind the server can put an item in the future; show it as Today
      if (diffInDays < 0) {
        diffInDays = 0;
      }

      let label = "";
      
      if (diffInDays === 0) {
        label = "Today";
      } else if (diffInDays === 1) {
        label = "Yesterday";
      } else if (diffInDays > 1 && diffInDays <= 7) {
        label = "This Week";
      } else if (diffInDays > 7 && diffInDays <= 30) {
        label = "This Month";
      } else {
        label = itemDate.toLocaleDateString("en-US", { month: "long", year: "numeric" }).toUpperCase();
      }

      if (!groups[label]) groups[label] = [];
      groups[label].push(item);
    });

    return groups;
  }

  return { "": items };
}
