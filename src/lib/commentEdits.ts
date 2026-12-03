// A comment's updated_at can be filled in when it is first posted, so "was it edited" can't just mean "updatedAt is set".
// An edit counts when it came more than a minute after posting; fixing a typo straight away isn't worth a label.
const EDIT_GRACE_MS = 60_000;

export function commentWasEdited(createdAt?: string | null, updatedAt?: string | null): boolean {
    if (!createdAt || !updatedAt) return false;
    const created = new Date(createdAt).getTime();
    const updated = new Date(updatedAt).getTime();
    if (Number.isNaN(created) || Number.isNaN(updated)) return false;
    return updated - created > EDIT_GRACE_MS;
}
