import { useEffect, useState, useRef } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import defaultAvatar from "/assets/icons/profile-placeholder.svg";
import { useUserContext } from "@/lib/AuthContext";
import { Heart, Pencil } from "lucide-react";
import { useNavigate } from "react-router-dom";



import {
  addLikeToReview,
  removeLikeFromReview,
  checkIfUserLikedReview,
  getReviewById,
  addCommentToReview,
  updateReview,
  updateComment,
  deleteComment,
  deleteReview,
  timeAgo,
} from "@/lib/supabase/api";
import ReviewEditForm from "@/components/ReviewEditForm";
import ConfirmDeleteButton from "@/components/ConfirmDeleteButton";
import CommentEditForm from "@/components/CommentEditForm";
import { commentWasEdited } from "@/lib/commentEdits";
import { useToast } from "@/hooks/use-toast";
import { ReviewPageSkeleton } from "@/components/shared/PageSkeletons";
import { Comment } from "@/types";
import ModerationMenu from "@/components/shared/ModerationMenu";
import ShareButton from "@/components/shared/ShareButton";
import { filterBlocked, useBlockedUsers } from "@/lib/blockedUsers";
import AuthModal from "@/components/shared/AuthModal";
import NotFound from "@/components/shared/NotFound";




export default function ReviewPage() {
  const { id } = useParams(); // review id from URL
  const { user, isAuthenticated } = useUserContext();
  const navigate = useNavigate();

  const [review, setReview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentInput, setCommentInput] = useState("");
  const [openRepliesFor, setOpenRepliesFor] = useState<string | null>(null);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [showCommentInput, setShowCommentInput] = useState(false);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [showAuthModal, setShowAuthModal] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { blocked, isBlocked, unblock } = useBlockedUsers();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [editing, setEditing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const isOwn = !!review && isAuthenticated && review.creator?.accountId === user.accountId;

  // "Edit" links from other pages arrive as ?edit=1: open the editor once, then tidy the address.
  useEffect(() => {
    if (searchParams.get("edit") !== "1" || !review) return;
    if (isOwn) setEditing(true);
    setSearchParams({}, { replace: true });
  }, [searchParams, review, isOwn, setSearchParams]);

  const handleDelete = async () => {
    const ok = await deleteReview(review.reviewId);
    if (!ok) {
      toast({ title: "Couldn't delete the review", description: "Please try again.", variant: "destructive" });
      return false;
    }
    toast({ title: "Review deleted" });
    navigate(`/${review.type === "song" ? "song" : "album"}/${review.id}`, { replace: true });
    return true;
  };

  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [savingComment, setSavingComment] = useState(false);
  const isOwnComment = (c: Comment) => isAuthenticated && c.creator?.accountId === user.accountId;

  const handleDeleteComment = async (commentId: string) => {
    const ok = await deleteComment(commentId);
    if (!ok) {
      toast({ title: "Couldn't delete the comment", description: "Please try again.", variant: "destructive" });
      return false;
    }
    // Replies go with their comment.
    setComments((list) => list.filter((c) => c.commentId !== commentId && c.parentId !== commentId));
    toast({ title: "Comment deleted" });
    return true;
  };

  const handleSaveComment = async (commentId: string, text: string) => {
    setSavingComment(true);
    const saved = await updateComment(commentId, user.accountId, text);
    setSavingComment(false);
    if (!saved) {
      toast({ title: "Couldn't save your comment", description: "Please try again.", variant: "destructive" });
      return;
    }
    setComments((list) => list.map((c) => (c.commentId === commentId ? { ...c, text: saved.text, updatedAt: saved.updatedAt } : c)));
    setEditingCommentId(null);
  };

  const handleSaveEdit = async ({ title, text }: { title: string; text: string }) => {
    setSavingEdit(true);
    const saved = await updateReview(review.reviewId, user.accountId, { title, text });
    setSavingEdit(false);
    if (!saved) {
      toast({ title: "Couldn't save your changes", description: "Please try again.", variant: "destructive" });
      return;
    }
    setReview((r: typeof review) => ({ ...r, text: saved.text, title: saved.title, updatedAt: saved.updatedAt }));
    setEditing(false);
    toast({ title: "Review updated" });
  };


  useEffect(() => {
    const fetchFullData = async () => {
      setLoading(true);
      try {
        await loadReview();
        if (user?.accountId && id) {
          await loadLikeStatus();
        }
      } catch (error) {
        console.error("Failed to load review page:", error);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchFullData();
  }, [id, user?.accountId]);

  const loadReview = async () => {
    const data = await getReviewById(id || "");
    if (data) {
      setReview(data);
      setLikeCount(data.likes || 0);
      setComments(data.comments || []);
    } else {
      setReview(null);
    }
  };

  const loadLikeStatus = async () => {
    const hasLiked = await checkIfUserLikedReview(id!, user.accountId);
    setLiked(hasLiked);
  };

  const handleLikeClick = async () => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    if (liked) {
      const success = await removeLikeFromReview(id!, user.accountId);
      if (success) {
        setLiked(false);
        setLikeCount((n) => n - 1);
      }
    } else {
      const success = await addLikeToReview(id!, user.accountId);
      if (success) {
        setLiked(true);
        setLikeCount((n) => n + 1);
      }
    }
  };

  const handleAddComment = async () => {
    if (!id) return alert("can't add a comment to a non existant review");
    await addCommentToReview(id, user.accountId, commentInput);
    setCommentInput("");
    setShowCommentInput(false);
    loadReview();
  }


  const handleReply = async (parentId: string) => {
    if (!replyText.trim()) return;

    await addCommentToReview(id!, user.accountId, replyText, parentId);

    setReplyTo(null);
    setReplyText("");

    loadReview();
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCommentInput(e.target.value);
    
    // Auto-resize logic
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"; // Reset height to recalculate
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100dvh-145px)] w-full max-w-2xl mx-auto px-4 py-6">
        <ReviewPageSkeleton />
      </div>
    );
  }

  // 2. If finished loading and review is null, show 404
  if (!review) {
    return <NotFound />;
  }

  // A blocked person's review is replaced by a notice, and their comments (and replies) are left out.
  if (isBlocked(review.creator.accountId)) {
    return (
      <div className="min-h-[calc(100dvh-145px)] w-full max-w-2xl mx-auto px-4 py-10 text-center">
        <p className="text-white font-semibold mb-1">You blocked @{review.creator.username}</p>
        <p className="text-gray-400 text-sm mb-4">Their review is hidden. Unblock them to read it.</p>
        <div className="flex justify-center gap-3">
          <button onClick={() => unblock(review.creator.accountId)} className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-sm font-bold text-white">Unblock</button>
          <button onClick={() => navigate(-1)} className="px-4 py-2 rounded-lg text-sm text-gray-400 hover:text-white">Go back</button>
        </div>
      </div>
    );
  }

  const visibleComments = filterBlocked(comments, blocked, (c) => c.creator?.accountId);

  return (

    <div className=" min-h-[calc(100dvh-145px)] w-full max-w-2xl mx-auto px-4 py-6">
      {review && (
        <>
          {/* Back */}
          <button onClick={() => {
            if (window.history.length > 2) navigate(-1);
            else navigate(`${review.type == "song" ? `/song/${review.id}` : `/album/${review.id}`}`);
          }} className="text-gray-400 hover:text-white mb-4 inline-block">
            ← Back
          </button>

          {/* Review Header */}
          <div className="flex items-center gap-3 mb-4">
            <Link to={`/profile/${review.creator.accountId}`}>
              <img
                src={review.creator?.imageUrl || defaultAvatar}
                key={review.creator?.imageUrl} // Force reset on change
                alt=""
                className="h-12 w-12 rounded-full object-cover border border-gray-700"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  if (target.src !== window.location.origin + defaultAvatar) {
                    target.src = defaultAvatar;
                  }
                }}
              />
            </Link>
            <div>
              <Link
                to={`/profile/${review.creator.accountId}`}
                className="underline text-white hover:text-success-400"
              >
                <p className="text-gray-300 font-semibold hover:text-success-400">
                  {review.creator?.username}
                </p>
              </Link>
              <p className="text-gray-500 text-sm">{review.created_at}</p>
            </div>
          </div>

          <Link
            to={
              review.type == "song"
                ? `/song/${review.id}`
                : `/album/${review.id}`
            }
            className="flex items-center gap-3 mb-4 hover:opacity-80 transition"
          >
            <img
              src={review.album_cover_url}
              alt={review.name}
              className="w-16 h-16 rounded-md object-cover border border-gray-700"
            />
            <div>
              <p className="text-white font-semibold">{review.name}</p>
              <p className="text-gray-400 text-sm">
                {review.type == "song" ? "Song" : "Album"}
              </p>
            </div>
          </Link>

          {editing ? (
            <ReviewEditForm
              initialTitle={review.title ?? ""}
              initialText={review.text}
              saving={savingEdit}
              onSave={handleSaveEdit}
              onCancel={() => setEditing(false)}
            />
          ) : (
            <>
              {review.title && (
                <h1 className="text-2xl font-bold text-white mb-2 italic">
                  {review.title}
                </h1>
              )}

              {/* Review Text */}
              <p className="text-gray-100 text-lg mb-4 whitespace-pre-wrap break-words">{review.text}</p>
            </>
          )}

          {/* Like Section */}
          <div className="flex items-center gap-2 mb-6 w-full">
            <button onClick={handleLikeClick} className="relative flex items-center">
              <Heart
                size={26}
                className={`transition-all duration-200 ${liked ? "text-transparent scale-110" : "text-gray-400 hover:text-danger-400"
                  }`}
                fill={liked ? "red" : "none"}
              />
            </button>

            <span className="text-gray-300">{likeCount} likes</span>


            <span className="text-gray-500 text-sm ml-auto">
              {timeAgo(review.createdAt)}
              {review.updatedAt && <span title={`Edited ${timeAgo(review.updatedAt)}`}> · edited</span>}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-6 -mt-3">
            {isOwn && !editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-white transition-colors"
              >
                <Pencil size={13} aria-hidden />
                Edit review
              </button>
            )}
            {isOwn && !editing && <ConfirmDeleteButton message="Delete this review? Its comments and likes go too." onDelete={handleDelete} />}
            <ShareButton
              kind="review"
              path={`/review/${review.reviewId}`}
              title={`@${review.creator.username}'s review`}
              text={review.title || undefined}
            />
            <ModerationMenu
              appearance="inline"
              align="left"
              targetType="review"
              targetId={review.reviewId}
              reportedUserId={review.creator.accountId}
              username={review.creator.username}
              snapshot={[review.title, review.text].filter(Boolean).join("\n")}
            />
          </div>


          <h2 className="text-white font-semibold mb-3">Comments</h2>

          <div className="space-y-4 mb-6">
            {visibleComments.length === 0 && (
              <p className="text-gray-500">No comments yet. Be the first!</p>
            )}



            {visibleComments
              .filter((r) => !r.parentId)
              .map((c) => {
                const replies = visibleComments.filter(r => r.parentId === c.commentId);
                return (<div>
                  <div key={c.commentId} className="flex items-start gap-3">
                    {/* Avatar */}
                    <Link to={`/profile/${c.creator.accountId}`}>
                      <img
                        src={c.creator?.imageUrl || defaultAvatar}
                        key={c.creator?.imageUrl}
                        className="h-9 w-9 rounded-full object-cover border border-gray-700"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          if (target.src !== window.location.origin + defaultAvatar) {
                            target.src = defaultAvatar;
                          }
                        }}
                      />
                    </Link>

                    {/* Comment Bubble */}
                    <div className="flex-1 bg-gray-800/40 border border-gray-700 rounded-xl p-3">
                      <p className="text-sm text-gray-200 leading-snug">
                        <Link to={`/profile/${c.creator.accountId}`}>
                          <span className="font-semibold text-white hover:underline cursor-pointer">
                            {c.creator?.username}
                          </span>{" "}
                        </Link>
                        {editingCommentId !== c.commentId && c.text}
                      </p>
                      {editingCommentId === c.commentId && (
                        <div className="mt-2">
                          <CommentEditForm initialText={c.text} saving={savingComment} onSave={(t) => handleSaveComment(c.commentId, t)} onCancel={() => setEditingCommentId(null)} />
                        </div>
                      )}

                      {/* Meta Row */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-gray-500">
                        <span className="whitespace-nowrap">{timeAgo(c.createdAt)}{commentWasEdited(c.createdAt, c.updatedAt) && " · edited"}</span>
                        <button
                          className="hover:text-gray-300 transition cursor-pointer"
                          onClick={() => {
                            if (!isAuthenticated) {
                              setShowAuthModal(true);
                            } else {
                              setReplyTo(c.commentId)
                            }
                          }}
                        >
                          Reply
                        </button>
                        {isOwnComment(c) && editingCommentId !== c.commentId && (
                          <button className="hover:text-gray-300 transition cursor-pointer" onClick={() => setEditingCommentId(c.commentId)}>
                            Edit
                          </button>
                        )}
                        {isOwnComment(c) && editingCommentId !== c.commentId && (
                          <ConfirmDeleteButton
                            message={replies.length > 0 ? "Delete this comment and its replies?" : "Delete this comment?"}
                            onDelete={() => handleDeleteComment(c.commentId)}
                          />
                        )}
                        <span className="ml-auto">
                          <ModerationMenu appearance="inline" targetType="comment" targetId={c.commentId} reportedUserId={c.creator.accountId} username={c.creator.username} snapshot={c.text} />
                        </span>
                      </div>

                      {/* Reply Input Field */}
                      {replyTo === c.commentId && (
                        <div className="flex gap-2 mt-2 ml-1">
                          <input
                            type="text"
                            placeholder="Write a reply..."
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            className="flex-1 bg-gray-900 border border-gray-700 text-white rounded-lg px-2 py-1 text-sm"
                          />
                          <button
                            onClick={() => handleReply(c.commentId)}
                            className="bg-green-500 hover:bg-green-400 text-on-accent text-sm px-3 py-1 rounded-lg"
                          >
                            Send
                          </button>
                        </div>
                      )}

                    </div>

                  </div>
                  {/* Replies */}
                  {replies.length > 0 && (
                    <button
                      className="text-xs text-gray-400 hover:text-white ml-12"
                      onClick={() => setOpenRepliesFor(
                        openRepliesFor === c.commentId ? null : c.commentId
                      )}
                    >
                      {openRepliesFor === c.commentId
                        ? "Hide replies"
                        : `View ${replies.length} replies`}
                    </button>
                  )}

                  {openRepliesFor === c.commentId && replies.map((reply) => (
                    <div key={reply.commentId} className="flex gap-3 mt-3 ml-10">
                      <Link to={`/profile/${c.creator.accountId}`}>
                        <img
                          src={reply.creator?.imageUrl || defaultAvatar}
                          key={reply.creator?.imageUrl}
                          className="h-7 w-7 rounded-full border border-gray-700"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            if (target.src !== window.location.origin + defaultAvatar) {
                              target.src = defaultAvatar;
                            }
                          }}
                          />
                      </Link>
                      <div className="bg-gray-800/30 border border-gray-700 p-2 rounded-xl">
                        <p className="text-sm text-gray-300">
                          <Link to={`/profile/${c.creator.accountId}`}>
                            <span className="font-semibold text-white hover:underline cursor-pointer">
                              {reply.creator?.username}
                            </span>
                          </Link>{" "}
                          {editingCommentId !== reply.commentId && reply.text}
                        </p>
                        {editingCommentId === reply.commentId && (
                          <div className="mt-2">
                            <CommentEditForm initialText={reply.text} saving={savingComment} onSave={(t) => handleSaveComment(reply.commentId, t)} onCancel={() => setEditingCommentId(null)} />
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-gray-500">
                          <span className="whitespace-nowrap">{timeAgo(reply.createdAt)}{commentWasEdited(reply.createdAt, reply.updatedAt) && " · edited"}</span>
                          {isOwnComment(reply) && editingCommentId !== reply.commentId && (
                            <button className="hover:text-gray-300 transition cursor-pointer" onClick={() => setEditingCommentId(reply.commentId)}>
                              Edit
                            </button>
                          )}
                          {isOwnComment(reply) && editingCommentId !== reply.commentId && (
                            <ConfirmDeleteButton message="Delete this reply?" onDelete={() => handleDeleteComment(reply.commentId)} />
                          )}
                          <span className="ml-auto">
                            <ModerationMenu appearance="inline" targetType="comment" targetId={reply.commentId} reportedUserId={reply.creator.accountId} username={reply.creator.username} snapshot={reply.text} />
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}

                </div>)
              }

              )}
          </div>

          {showCommentInput ? (
            <div className="sticky bottom-4 mt-6 p-4 bg-gray-900/80 backdrop-blur-lg border border-gray-700 rounded-2xl shadow-2xl transition-all">
              <div className="flex items-start gap-3">
                <img
                  src={user.imageUrl || defaultAvatar}
                  key={user.imageUrl}
                  className="h-9 w-9 rounded-full object-cover hidden sm:block border border-gray-700"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    if (target.src !== window.location.origin + defaultAvatar) {
                      target.src = defaultAvatar;
                    }
                  }}
                />
                
                <div className="flex-1 flex flex-col gap-2">
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    placeholder="Write a comment..."
                    value={commentInput}
                    onChange={handleInput}
                    className="w-full bg-gray-800/50 border border-gray-700 text-white rounded-xl px-4 py-3 focus:outline-none text-sm focus:border-emerald-500/50 transition-all resize-none overflow-hidden min-h-[46px] max-h-[200px]"
                  />
                  
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setShowCommentInput(false)}
                      className="text-gray-400 hover:text-white px-4 py-2 text-sm font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleAddComment}
                      disabled={!commentInput.trim()}
                      className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 disabled:hover:bg-emerald-500 text-on-accent px-6 py-2 rounded-xl font-bold text-sm transition-all"
                    >
                      Post
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <button
              onClick={() => {
                if (!isAuthenticated) {
                  setShowAuthModal(true);
                } else {
                  setShowCommentInput(true);
                }
              }}
              className="w-full mt-4 py-4 border-t border-gray-800 text-gray-500 hover:text-accent-400 transition-colors text-left text-sm"
            >
              Add a comment...
            </button>
          )}
        </>)}
        <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
    </div>

  );
}
