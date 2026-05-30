import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { getFeedPosts } from "../firebase/services";
import CreatePost from "../components/feed/CreatePost";
import PostCard from "../components/feed/PostCard";
import ProfileSidebar from "../components/profile/ProfileSidebar";
import SuggestedPeople from "../components/profile/SuggestedPeople";
import LoadingSpinner from "../components/common/LoadingSpinner";

export default function FeedPage() {
  const { userProfile } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userProfile) return;
    const unsub = getFeedPosts(
      userProfile.connections,
      userProfile.uid,
      (snap) => {
        setPosts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
    );
    return unsub;
  }, [userProfile]);

  return (
    <div className="feed-layout">
      <aside className="feed-layout__sidebar-left">
        <ProfileSidebar user={userProfile} />
      </aside>

      <main className="feed-layout__main">
        <CreatePost />
        {loading ? (
          <div className="spinner-wrap">
            <LoadingSpinner size="md" />
          </div>
        ) : posts.length === 0 ? (
          <div className="card feed-empty">
            <div className="feed-empty__icon">◎</div>
            <h3 className="feed-empty__title">Your feed is empty</h3>
            <p className="feed-empty__desc">
              Connect with people to see their posts, or create your first post!
            </p>
          </div>
        ) : (
          posts.map((post) => <PostCard key={post.id} post={post} />)
        )}
      </main>

      <aside className="feed-layout__right">
        <SuggestedPeople />
      </aside>
    </div>
  );
}
