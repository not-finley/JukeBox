export type TypeFilter = "all" | "album" | "song";

export const itemPath = (type: "song" | "album", id: string) => (type === "song" ? `/song/${id}` : `/album/${id}`);

export const formatDate = (value: Date) => value.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

export const whoPhrase = (isCurrentUser: boolean, username: string) => (isCurrentUser ? "You haven't" : `${username} hasn't`);

