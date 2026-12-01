import { supabase } from "@/lib/supabaseClient";

export type DeleteAccountResult = { ok: true } | { ok: false; error: string };

// All deletion happens server-side in the `delete-account` edge function, which identifies the caller from their token.
export async function deleteUserAccount(): Promise<DeleteAccountResult> {
    try {
        const { error } = await supabase.functions.invoke("delete-account", { method: "POST" });
        if (error) throw error;
    } catch (err) {
        console.error("Account deletion failed:", err);
        return { ok: false, error: "We couldn't finish deleting your account. Please try again; it's safe to retry." };
    }

    // The auth user no longer exists, so only clear the local session.
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    return { ok: true };
}
