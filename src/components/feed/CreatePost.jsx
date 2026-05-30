import React, { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { createPost, uploadPostImage } from "../../firebase/services";
import Avatar from "../common/Avatar";
import toast from "react-hot-toast";
import { compressPostImage } from "../../utils/imageUtils";

export default function CreatePost({ onPostCreated }) {
  const { currentUser, userProfile } = useAuth();
  const [content, setContent] = useState("");
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5MB");
      return;
    }
    setImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const reset = () => {
    setFocused(false);
    setContent("");
    setImage(null);
    setImagePreview(null);
  };

  const handleSubmit = async () => {
    if (!content.trim() && !image) return;
    setLoading(true);
    try {
      let imageUrl = null;
      if (image) {
        const base64 = await compressPostImage(image);
        imageUrl = await uploadPostImage(currentUser.uid, base64);
      }
      await createPost(currentUser.uid, content.trim(), imageUrl);
      reset();
      toast.success("Post shared!");
      if (onPostCreated) onPostCreated();
    } catch (err) {
      toast.error(err.message || "Failed to post");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`card create-post${focused ? " focused" : ""}`}>
      <div className="create-post__body">
        <Avatar user={userProfile} size="md" />
        <div className="create-post__fields">
          <textarea
            className={`input create-post__textarea${focused ? " expanded" : ""}`}
            placeholder="Share something with your network..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onFocus={() => setFocused(true)}
          />

          {imagePreview && (
            <div className="create-post__preview">
              <img src={imagePreview} alt="" />
              <button
                className="create-post__remove-img"
                onClick={() => {
                  setImage(null);
                  setImagePreview(null);
                }}
              >
                ×
              </button>
            </div>
          )}

          {focused && (
            <div className="create-post__actions">
              <label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImage}
                  className="sr-only"
                />
                <span className="btn btn-ghost btn-sm photo-btn">📷 Photo</span>
              </label>
              <div className="create-post__actions-right">
                <button className="btn btn-secondary btn-sm" onClick={reset}>
                  Cancel
                </button>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={handleSubmit}
                  disabled={loading || (!content.trim() && !image)}
                >
                  {loading ? "Posting..." : "Post"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
