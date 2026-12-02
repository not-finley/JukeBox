import type { User } from "@supabase/supabase-js";
import { Album, INewUser, IUser, ISearchUser } from "@/types";
import { supabase } from "@/lib/supabaseClient";
import { processProfileImage } from "./utils/images";

function slugFromString(value: string): string {
    const s = value
        .toLowerCase()
        .replace(/[^a-z0-9_]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 24);
    return s || "user";
}

async function pickUniqueUsername(base: string): Promise<string> {
    const slug = slugFromString(base).toLowerCase();
    
    for (let i = 0; i <= 20; i++) {
        const candidate = i === 0 ? slug : `${slug}${i}`;
        
        const { data } = await supabase
            .from("users")
            .select("user_id")
            .eq("username", candidate)
            .maybeSingle();

        if (!data) return candidate.slice(0, 30);
    }

    return `${slug}_${Math.random().toString(36).slice(2, 5)}`.slice(0, 30);
}
/**
 * Ensures a `users` row exists for the given auth user (email/password or OAuth).
 */
export async function ensureUserRowFromAuth(user: User): Promise<void> {
    const { data: existing } = await supabase
        .from("users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (existing) return;

    const meta = user.user_metadata ?? {};
    const email = user.email ?? "";

    const name =
        (typeof meta.full_name === "string" && meta.full_name.trim()) ||
        (typeof meta.name === "string" && meta.name.trim()) ||
        email.split("@")[0] ||
        "Jukeboxd User";

    const usernameBase =
        (typeof meta.username === "string" && meta.username.trim()) ||
        (typeof meta.preferred_username === "string" && meta.preferred_username.trim()) ||
        email.split("@")[0] ||
        "user";

    const username = await pickUniqueUsername(usernameBase);

    const { error } = await supabase.from("users").upsert({
        user_id: user.id,
        name,
        email: email || `${user.id}@oauth.placeholder`,
        username,
        avatar_url: meta.avatar_url || meta.picture || null,
    });

    if (error) {
        console.error("Fallback user creation failed:", error.message);
    }

    await supabase.auth.updateUser({
        data: { name, username },
    });
}
export const getProfileUrl = (userId: string, avatarUrl?: string | null): string => {
    if (avatarUrl && avatarUrl.startsWith("http")) return avatarUrl;

    if (userId) {
        const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "akneztqjuwaharlzqwvc";
        return `https://${PROJECT_ID}.supabase.co/storage/v1/object/public/profiles/${userId}/profile.jpg`;
    }

    return "/assets/icons/profile-placeholder.svg";
};

export async function getCurrentUser() {
    const {
        data: { session },
        error,
    } = await supabase.auth.getSession();
    if (error) throw error;
    return session?.user || null;
}

// Throws on failure so the form can show the real reason (email taken, weak password, rate limit).
export async function createUserAccount(user: INewUser) {
    const { data: authData, error: authError } = await supabase.auth.signUp({
        email: user.email,
        password: user.password,
        options: {
            data: {
                name: user.name,
                username: user.username,
            },
        },
    });

    if (authError) throw authError;
    if (!authData.user) throw new Error("Failed to create user");
    // With email confirmation on, signing up an existing email returns a user with no identities instead of an error.
    if (authData.user.identities?.length === 0) throw new Error("An account with this email already exists.");

    return authData.user;
}

// ILIKE treats % and _ as wildcards, and underscores are valid in usernames.
export const escapeLikePattern = (value: string) => value.replace(/[\\%_]/g, "\\$&");

// Never throws: if the check cannot run, signing up is still allowed and the server enforces uniqueness.
export async function isUsernameTaken(username: string): Promise<boolean> {
    try {
        const { data, error } = await supabase
            .from("users")
            .select("user_id")
            .ilike("username", escapeLikePattern(username))
            .limit(1);
        if (error) throw error;
        return (data?.length ?? 0) > 0;
    } catch (error) {
        console.error("Username check failed:", error);
        return false;
    }
}

export async function updateUser({
    accountId,
    bio,
    imageFile,
    topFive, 
}: {
    accountId: string;
    bio: string;
    imageFile?: File | null;
    topFive?: any[]; 
}) {
    try {
        if (imageFile) {
            const processedImage = await processProfileImage(imageFile);
            const fileName = `profile.jpg`;
            const filePath = `${accountId}/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from("profiles")
                .upload(filePath, processedImage, { upsert: true });

            if (uploadError) throw uploadError;
        }

        // Update user info including the new top_five column
        const { data, error } = await supabase
            .from("users")
            .update({
                bio,
                top_five: topFive, 
            })
            .eq("user_id", accountId)
            .select()
            .single();

        if (error) throw error;
        return data;
    } catch (err) {
        console.error("Error updating user:", err);
        throw err;
    }
}

export async function updateUsername(userId: string, newUsername: string) {
    const { data, error: tableError } = await supabase
        .from("users")
        .update({ username: newUsername })
        .eq("user_id", userId)
        .select()
        .single();

    if (tableError) throw tableError;

    const { error: authError } = await supabase.auth.updateUser({
        data: { username: newUsername }
    });

    if (authError) console.error("Auth metadata sync failed, but table updated.");

    return data;
}

export async function searchUsers(query: string): Promise<ISearchUser[]> {
    try {
        if (!query) return [];

        // Search in username or name columns
        const { data: usersData, error } = await supabase
            .from("users")
            .select("user_id, username, name")
            .or(`username.ilike.%${query}%,name.ilike.%${query}%`)
            .limit(20);

        if (error) throw error;
        if (!usersData) return [];

        const results = usersData.map((user: any) => ({
            id: user.user_id,
            username: user.username,
            name: user.name,
            avatar_url: getProfileUrl(user.user_id, user.avatar_url),
        }))
        

        return results;
    } catch (error) {
        console.error("Failed to search users:", error);
        return [];
    }
}

export async function getUserById(userId: string): Promise<IUser | null> {
    try {

        const { data: userData, error: userError } = await supabase
            .from("users")
            .select("*")
            .eq("user_id", userId)
            .maybeSingle();

        if (userError) throw userError;
        if (!userData) return null;

        const { data: followersData, error: followersError } = await supabase
            .from("followers")
            .select("follower_id", { count: 'exact' })
            .eq("following_id", userId);

        const { data: followingData, error: followingError } = await supabase
            .from("followers")
            .select("following_id", { count: 'exact' })
            .eq("follower_id", userId);
        if (followersError) console.error("Error fetching followers count:", followersError);
        if (followingError) console.error("Error fetching following count:", followingError);

        const followersCount = followersData ? followersData.length : 0;
        const followingCount = followingData ? followingData.length : 0;


        const user: IUser = {
            accountId: userData.user_id,
            name: userData.name ?? "",
            username: userData.username,
            email: userData.email ?? "",
            imageUrl: await getProfileUrl(userId, userData.avatar_url),
            bio: userData.bio ?? "",
            followersCount,
            followingCount, 
            top_five: (userData.top_five as unknown as Album[] | null) ?? undefined
        };

        return user;
    } catch (error) {
        console.error('Failed to fetch user:', error);
        return null;
    }
}
