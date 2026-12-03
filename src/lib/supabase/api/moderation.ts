import { supabase } from "@/lib/supabaseClient";
import { removeFollow } from "./social";
import { deleteComment, deleteReview } from "./reviews";

export type ReportTargetType = "review" | "comment" | "user";
export type ReportStatus = "open" | "resolved" | "dismissed";

export const REPORT_REASONS = [
    "Spam or advertising",
    "Harassment or bullying",
    "Hate speech",
    "Sexual or explicit content",
    "Violence or threats",
    "Impersonation",
    "Something else",
] as const;

export interface ReportInput {
    reporterId: string;
    targetType: ReportTargetType;
    targetId: string;
    reportedUserId?: string;
    reason: string;
    details?: string;
    // The text being reported, kept so it can still be read if the author edits or deletes it.
    snapshot?: string;
}

export async function reportContent(input: ReportInput): Promise<boolean> {
    try {
        const { error } = await supabase.from("content_reports").insert({
            reporter_id: input.reporterId,
            target_type: input.targetType,
            target_id: input.targetId,
            reported_user_id: input.reportedUserId ?? null,
            reason: input.reason,
            details: input.details?.trim() || null,
            snapshot: input.snapshot?.slice(0, 2000) ?? null,
        });
        if (error) throw error;
        return true;
    } catch (error) {
        console.error("Failed to send report:", error);
        return false;
    }
}

export async function getBlockedIds(userId: string): Promise<string[]> {
    try {
        const { data, error } = await supabase.from("user_blocks").select("blocked_id").eq("blocker_id", userId);
        if (error) throw error;
        return (data ?? []).map((row) => row.blocked_id as string);
    } catch (error) {
        console.error("Failed to load blocked users:", error);
        return [];
    }
}

export async function blockUser(blockerId: string, blockedId: string): Promise<boolean> {
    try {
        const { error } = await supabase
            .from("user_blocks")
            .upsert({ blocker_id: blockerId, blocked_id: blockedId }, { onConflict: "blocker_id,blocked_id", ignoreDuplicates: true });
        if (error) throw error;
        // Blocking someone also stops you following them. Their follow of you is theirs to remove, so it is left alone.
        await removeFollow(blockedId, blockerId);
        return true;
    } catch (error) {
        console.error("Failed to block user:", error);
        return false;
    }
}

export async function unblockUser(blockerId: string, blockedId: string): Promise<boolean> {
    try {
        const { error } = await supabase.from("user_blocks").delete().eq("blocker_id", blockerId).eq("blocked_id", blockedId);
        if (error) throw error;
        return true;
    } catch (error) {
        console.error("Failed to unblock user:", error);
        return false;
    }
}

export async function checkIsAdmin(userId: string): Promise<boolean> {
    try {
        const { data, error } = await supabase.from("admins").select("user_id").eq("user_id", userId).maybeSingle();
        if (error) throw error;
        return !!data;
    } catch (error) {
        console.error("Failed to check moderator access:", error);
        return false;
    }
}

export interface ReportRow {
    id: string;
    targetType: ReportTargetType;
    targetId: string;
    reason: string;
    details: string | null;
    snapshot: string | null;
    status: ReportStatus;
    createdAt: string;
    reporter: { id: string; username: string } | null;
    reported: { id: string; username: string } | null;
}

export async function getReports(status: ReportStatus | "all"): Promise<ReportRow[]> {
    let query = supabase
        .from("content_reports")
        .select(
            "id, target_type, target_id, reason, details, snapshot, status, created_at, reporter:users!content_reports_reporter_id_fkey(user_id, username), reported:users!content_reports_reported_user_id_fkey(user_id, username)"
        )
        .order("created_at", { ascending: false })
        .limit(200);
    if (status !== "all") query = query.eq("status", status);

    const { data, error } = await query;
    if (error) throw error;

    // The joins come back as single objects; the generated types describe them loosely.
    type Joined = { user_id: string; username: string } | null;
    return (data ?? []).map((r) => {
        const reporter = r.reporter as unknown as Joined;
        const reported = r.reported as unknown as Joined;
        return {
            id: r.id,
            targetType: r.target_type as ReportTargetType,
            targetId: r.target_id,
            reason: r.reason,
            details: r.details,
            snapshot: r.snapshot,
            status: r.status as ReportStatus,
            createdAt: r.created_at,
            reporter: reporter ? { id: reporter.user_id, username: reporter.username } : null,
            reported: reported ? { id: reported.user_id, username: reported.username } : null,
        };
    });
}

export async function setReportStatus(reportId: string, status: ReportStatus, adminId: string): Promise<boolean> {
    try {
        const { error } = await supabase
            .from("content_reports")
            .update({
                status,
                resolved_at: status === "open" ? null : new Date().toISOString(),
                resolved_by: status === "open" ? null : adminId,
            })
            .eq("id", reportId);
        if (error) throw error;
        return true;
    } catch (error) {
        console.error("Failed to update report:", error);
        return false;
    }
}

// Takes the reported review or comment down. Users are not deleted here; that stays a manual decision.
export async function removeReportedContent(report: Pick<ReportRow, "targetType" | "targetId">): Promise<boolean> {
    try {
        if (report.targetType === "review") {
            // Also clears the review's comments, likes and notifications, which a plain delete would trip over.
            if (!(await deleteReview(report.targetId))) return false;
        } else if (report.targetType === "comment") {
            // Also takes the replies down with it, which a plain delete would trip over.
            if (!(await deleteComment(report.targetId))) return false;
        } else {
            return false;
        }
        return true;
    } catch (error) {
        console.error("Failed to remove content:", error);
        return false;
    }
}

export async function getUsernames(ids: string[]): Promise<Record<string, string>> {
    if (ids.length === 0) return {};
    try {
        const { data, error } = await supabase.from("users").select("user_id, username").in("user_id", ids);
        if (error) throw error;
        return Object.fromEntries((data ?? []).map((u) => [u.user_id as string, u.username as string]));
    } catch (error) {
        console.error("Failed to load usernames:", error);
        return {};
    }
}
