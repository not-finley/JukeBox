import type { ISearchUser } from "@/types";

// The line under a suggested person: why they are suggested, if we know. Nothing beats "0 mutual follows".
export function suggestionNote(person: Pick<ISearchUser, "reason" | "mutual_count">): string {
    if (person.reason) return person.reason;
    const mutual = person.mutual_count ?? 0;
    return mutual > 0 ? `${mutual} mutual follow${mutual === 1 ? "" : "s"}` : "";
}
