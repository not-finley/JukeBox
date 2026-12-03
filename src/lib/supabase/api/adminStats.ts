import { supabase } from "@/lib/supabaseClient";

export interface DailyStat {
    day: string;
    signups: number;
    active: number;
    listens: number;
    reviews: number;
    follows: number;
}

export interface AdminStats {
    days: number;
    totals: {
        users: number;
        album_listens: number;
        song_listens: number;
        reviews: number;
        follows: number;
        active_1d: number;
        active_7d: number;
        active_30d: number;
    };
    daily: DailyStat[];
    // People who signed up in the window and have had a week to do something.
    cohort: { size: number; came_back: number; reviewed: number; followed: number };
}

// Admins only: the function refuses everyone else, so this throws for them.
export async function getAdminStats(days: number): Promise<AdminStats> {
    const { data, error } = await supabase.rpc("admin_stats", { p_days: days });
    if (error) throw error;
    return data as unknown as AdminStats;
}
