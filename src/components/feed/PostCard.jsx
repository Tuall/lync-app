import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import {
  likePost,
  addComment,
  getPostComments,
  deletePost,
  getUserProfile,
} from "../../firebase/services";
import Avatar from "../common/Avatar";
import { formatDistanceToNow } from "date-fns";
import toast from "react-hot-toast";

const IconHeart = ({ filled }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);

const IconMessageSquare = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

const IconTrash = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6" />
    <path d="M14 11v6" />
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </svg>
);

export default function PostCard({ post }) {
  const { currentUser } = useAuth();
  const [author, setAuthor] = useState(null);
  const [comments, setComments] = useState([]);
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [commentLoading, setCommentLoading] = useState(false);
  const [likeLoading, setLikeLoading] = useState(false);
  const [commentAuthors, setCommentAuthors] = useState({});

  const isLiked = post.likes?.includes(currentUser?.uid);
  const isOwner = post.authorId === currentUser?.uid;

  useEffect(() => {
    getUserProfile(post.authorId).then(setAuthor);
  }, [post.authorId]);

  useEffect(() => {
    if (!showComments) return;
    const unsub = getPostComments(post.id, async (snap) => {
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setComments(data);
      const ids = [...new Set(data.map((c) => c.authorId))];
      const profiles = await Promise.all(ids.map((id) => getUserProfile(id)));
      const map = {};
      ids.forEach((id, i) => {
        map[id] = profiles[i];
      });
      setCommentAuthors(map);
    });
    return unsub;
  }, [showComments, post.id]);

  const handleLike = async () => {
    if (likeLoading) return;
    setLikeLoading(true);
    try {
      await likePost(post.id, currentUser.uid);
    } catch {
      toast.error("Failed to like");
    } finally {
      setLikeLoading(false);
    }
  };
  const handleDelete = async () => {
    if (!window.confirm("Delete this post?")) return;
    try {
      await deletePost(post.id, currentUser.uid);
      toast.success("Post deleted");
    } catch {
      toast.error("Failed");
    }
  };
  const handleComment = async () => {
    if (!newComment.trim()) return;
    setCommentLoading(true);
    try {
      await addComment(post.id, currentUser.uid, newComment.trim());
      setNewComment("");
    } catch {
      toast.error("Failed to comment");
    } finally {
      setCommentLoading(false);
    }
  };

  const time = post.createdAt?.toDate
    ? formatDistanceToNow(post.createdAt.toDate(), { addSuffix: true })
    : "Just now";

  return (
    <div className="card post-card animate-fade">
      <div className="post-card__header">
        <Link to={`/profile/${post.authorId}`} className="post-card__author">
          <Avatar user={author} size="md" />
          <div>
            <div className="post-card__name">
              {author?.displayName || "..."}
            </div>
            <div className="post-card__meta">
              {author?.headline && <span>{author.headline} · </span>}
              {time}
            </div>
          </div>
        </Link>
        {isOwner && (
          <button
            onClick={handleDelete}
            className="btn btn-ghost btn-icon post-card__delete"
            title="Delete post"
          >
            <IconTrash />
          </button>
        )}
      </div>

      {post.content && <p className="post-card__content">{post.content}</p>}
      {post.imageUrl && (
        <img src={post.imageUrl} alt="" className="post-card__image" />
      )}

      <div className="post-card__stats">
        {post.likeCount > 0 && (
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <IconHeart filled /> {post.likeCount}{" "}
            {post.likeCount === 1 ? "like" : "likes"}
          </span>
        )}
        {post.commentCount > 0 && (
          <span
            className="post-card__comment-count"
            onClick={() => setShowComments((v) => !v)}
          >
            {post.commentCount}{" "}
            {post.commentCount === 1 ? "comment" : "comments"}
          </span>
        )}
      </div>

      <div className="post-card__actions">
        <button
          onClick={handleLike}
          className={`btn btn-ghost btn-sm post-card__action${isLiked ? " liked" : ""}`}
          disabled={likeLoading}
        >
          <IconHeart filled={isLiked} /> {isLiked ? "Liked" : "Like"}
        </button>
        <button
          onClick={() => setShowComments((v) => !v)}
          className={`btn btn-ghost btn-sm post-card__action${showComments ? " active-comment" : ""}`}
        >
          <IconMessageSquare /> Comment
        </button>
      </div>

      {showComments && (
        <div className="post-card__comments">
          {comments.map((c) => (
            <div key={c.id} className="post-card__comment">
              <Avatar user={commentAuthors[c.authorId]} size="sm" />
              <div className="post-card__comment-bubble">
                <span className="post-card__comment-author">
                  {commentAuthors[c.authorId]?.displayName || "..."}
                </span>
                <span className="post-card__comment-text">{c.content}</span>
              </div>
            </div>
          ))}
          <div className="post-card__comment-form">
            <input
              className="input post-card__comment-input"
              placeholder="Write a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleComment();
              }}
            />
            <button
              className="btn btn-primary btn-sm"
              onClick={handleComment}
              disabled={commentLoading || !newComment.trim()}
            >
              Post
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
