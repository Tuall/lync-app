import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import {
  getUserProfile,
  updateUserProfile,
  uploadProfilePicture,
  uploadCoverPhoto,
  sendConnectionRequest,
  acceptConnectionRequest,
  removeConnection,
  followUser,
  unfollowUser,
  recordProfileView,
} from "../firebase/services";
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
  getDoc,
  doc,
} from "firebase/firestore";
import { db } from "../firebase/config";
import Avatar from "../components/common/Avatar";
import PostCard from "../components/feed/PostCard";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { compressAvatar, compressCover } from "../utils/imageUtils";
import toast from "react-hot-toast";

export default function ProfilePage() {
  const { uid } = useParams();
  const { currentUser, userProfile, setUserProfile, fetchUserProfile } =
    useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState({});
  const [saving, setSaving] = useState(false);
  const [skillInput, setSkillInput] = useState("");
  const [tab, setTab] = useState("posts");
  // Connection request states from the new collection
  const [hasSentRequest, setHasSentRequest] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [hasReceivedRequest, setHasReceivedRequest] = useState(false);

  const isOwn = uid === currentUser?.uid;
  const isConnected = userProfile?.connections?.includes(uid);
  const isFollowing = userProfile?.following?.includes(uid);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const p = await getUserProfile(uid);
      setProfile(p);
      setEditData({
        displayName: p?.displayName || "",
        headline: p?.headline || "",
        bio: p?.bio || "",
        location: p?.location || "",
        website: p?.website || "",
        skills: p?.skills || [],
        education: p?.education || [],
      });
      const snap = await getDocs(
        query(
          collection(db, "posts"),
          where("authorId", "==", uid),
          orderBy("createdAt", "desc"),
        ),
      );
      setPosts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
      if (!isOwn && currentUser) recordProfileView(uid, currentUser.uid);
    }
    load();
  }, [uid]);

  // Check connectionRequests collection for pending state
  useEffect(() => {
    if (!currentUser || isOwn) return;
    async function checkRequests() {
      // Did I send a request?
      const sentSnap = await getDoc(
        doc(db, "connectionRequests", `${currentUser.uid}_${uid}`),
      );
      setHasSentRequest(
        sentSnap.exists() && sentSnap.data().status === "pending",
      );
      // Did they send me a request?
      const recvSnap = await getDoc(
        doc(db, "connectionRequests", `${uid}_${currentUser.uid}`),
      );
      setHasReceivedRequest(
        recvSnap.exists() && recvSnap.data().status === "pending",
      );
    }
    checkRequests();
  }, [uid, currentUser, isOwn]);

  const handleConnect = async () => {
    if (actionLoading) return;
    setActionLoading(true);
    try {
      if (isConnected) {
        await removeConnection(currentUser.uid, uid);
        await fetchUserProfile(currentUser.uid);
        toast.success("Connection removed");
      } else if (hasSentRequest) {
        toast("Request already sent");
      } else {
        await sendConnectionRequest(currentUser.uid, uid);
        setHasSentRequest(true);
        toast.success("Request sent!");
      }
    } catch (err) {
      toast.error("Action failed");
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleAccept = async () => {
    if (actionLoading) return;
    setActionLoading(true);
    try {
      await acceptConnectionRequest(currentUser.uid, uid);
      await fetchUserProfile(currentUser.uid);
      setHasReceivedRequest(false);
      toast.success("Connected!");
    } catch (err) {
      toast.error("Failed");
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleFollow = async () => {
    if (actionLoading) return;
    setActionLoading(true);
    try {
      if (isFollowing) await unfollowUser(currentUser.uid, uid);
      else await followUser(currentUser.uid, uid);
      await fetchUserProfile(currentUser.uid);
    } catch (err) {
      toast.error("Failed");
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateUserProfile(currentUser.uid, editData);
      setProfile((p) => ({ ...p, ...editData }));
      setUserProfile((p) => ({ ...p, ...editData }));
      setEditMode(false);
      toast.success("Profile updated!");
    } catch {
      toast.error("Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      toast("Compressing...", { icon: "🖼" });
      const base64 = await compressAvatar(file);
      const url = await uploadProfilePicture(currentUser.uid, base64);
      setProfile((p) => ({ ...p, profilePicture: url }));
      setUserProfile((p) => ({ ...p, profilePicture: url }));
      toast.success("Photo updated!");
    } catch (err) {
      toast.error(err.message || "Upload failed");
    }
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      toast("Compressing...", { icon: "🖼" });
      const base64 = await compressCover(file);
      const url = await uploadCoverPhoto(currentUser.uid, base64);
      setProfile((p) => ({ ...p, coverPhoto: url }));
      toast.success("Cover updated!");
    } catch (err) {
      toast.error(err.message || "Upload failed");
    }
  };

  const addSkill = () => {
    const s = skillInput.trim();
    if (!s || editData.skills.includes(s)) return;
    setEditData((d) => ({ ...d, skills: [...d.skills, s] }));
    setSkillInput("");
  };
  const removeSkill = (s) =>
    setEditData((d) => ({ ...d, skills: d.skills.filter((x) => x !== s) }));

  if (loading)
    return (
      <div className="spinner-wrap-full">
        <LoadingSpinner size="lg" />
      </div>
    );
  if (!profile)
    return (
      <div className="empty-state">
        <p>User not found</p>
      </div>
    );

  return (
    <div className="page-inner">
      <div className="card card-flush-mb">
        <div className="profile-cover-wrap">
          {profile.coverPhoto ? (
            <img
              src={profile.coverPhoto}
              alt=""
              className="profile-cover-img"
            />
          ) : (
            <div className="profile-cover-default" />
          )}
          {isOwn && (
            <div className="profile-cover-upload">
              <label className="profile-cover-upload-label">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="sr-only"
                />
                📷 Change cover
              </label>
            </div>
          )}
        </div>

        <div className="profile-body">
          <div className="profile-top-row">
            <div className="profile-avatar-wrap">
              <Avatar
                user={profile}
                size="xl"
                className="profile-avatar-border"
              />
              {isOwn && (
                <div className="profile-avatar-add">
                  <label className="profile-avatar-add-btn">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="sr-only"
                    />
                    +
                  </label>
                </div>
              )}
            </div>
            <div className="profile-actions">
              {!isOwn && (
                <>
                  {hasReceivedRequest ? (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={handleAccept}
                      disabled={actionLoading}
                    >
                      {actionLoading ? "..." : "Accept Request"}
                    </button>
                  ) : (
                    <button
                      className={`btn btn-sm ${isConnected ? "btn-secondary" : "btn-primary"}`}
                      onClick={handleConnect}
                      disabled={actionLoading}
                    >
                      {actionLoading
                        ? "..."
                        : isConnected
                          ? "Connected ✓"
                          : hasSentRequest
                            ? "Request Sent"
                            : "+ Connect"}
                    </button>
                  )}
                  <button
                    className={`btn btn-sm ${isFollowing ? "btn-secondary" : "btn-ghost"}`}
                    onClick={handleFollow}
                    disabled={actionLoading}
                  >
                    {isFollowing ? "Following" : "Follow"}
                  </button>
                </>
              )}
              {isOwn && !editMode && (
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setEditMode(true)}
                >
                  Edit Profile
                </button>
              )}
            </div>
          </div>

          {!editMode ? (
            <div className="profile-info">
              <h1 className="profile-name">{profile.displayName}</h1>
              {profile.headline && (
                <p className="profile-headline">{profile.headline}</p>
              )}
              {profile.location && (
                <p className="profile-location">📍 {profile.location}</p>
              )}
              {profile.bio && <p className="profile-bio">{profile.bio}</p>}
              {profile.website && (
                <a
                  href={profile.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="profile-website"
                >
                  🔗 {profile.website}
                </a>
              )}
              <div className="profile-counters">
                {[
                  ["Connections", profile.connections?.length || 0],
                  ["Followers", profile.followers?.length || 0],
                  ["Following", profile.following?.length || 0],
                ].map(([l, v]) => (
                  <div key={l}>
                    <span className="profile-counter-value">{v}</span>
                    <span className="profile-counter-label">{l}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="profile-edit-form">
              {[
                ["displayName", "Full Name"],
                ["headline", "Headline"],
                ["location", "Location"],
                ["website", "Website"],
              ].map(([k, label]) => (
                <div key={k} className="input-group">
                  <label className="input-label">{label}</label>
                  <input
                    className="input"
                    value={editData[k]}
                    onChange={(e) =>
                      setEditData((d) => ({ ...d, [k]: e.target.value }))
                    }
                  />
                </div>
              ))}
              <div className="input-group">
                <label className="input-label">Bio</label>
                <textarea
                  className="input"
                  value={editData.bio}
                  onChange={(e) =>
                    setEditData((d) => ({ ...d, bio: e.target.value }))
                  }
                />
              </div>
              <div className="input-group">
                <label className="input-label">Skills</label>
                <div className="profile-skills-list skills-list-mb">
                  {editData.skills.map((s) => (
                    <span key={s} className="tag">
                      {s}
                      <button onClick={() => removeSkill(s)}>×</button>
                    </span>
                  ))}
                </div>
                <div className="profile-skills-input-row">
                  <input
                    className="input"
                    placeholder="Add skill..."
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addSkill();
                      }
                    }}
                  />
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={addSkill}
                  >
                    Add
                  </button>
                </div>
              </div>
              <div className="profile-edit-actions">
                <button
                  className="btn btn-primary"
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => setEditMode(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {profile.skills?.length > 0 && !editMode && (
        <div className="card profile-skills-section">
          <h3 className="profile-skills-title">Skills</h3>
          <div className="profile-skills-list">
            {profile.skills.map((s) => (
              <span key={s} className="badge badge-accent">
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="profile-tabs">
        {["posts", "about"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`btn btn-sm tab-capitalize ${tab === t ? "btn-primary" : "btn-ghost"}`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "posts" &&
        (posts.length === 0 ? (
          <div className="card empty-state">
            <p>No posts yet</p>
          </div>
        ) : (
          posts.map((p) => <PostCard key={p.id} post={p} />)
        ))}
      {tab === "about" && (
        <div className="card">
          <h3 className="about-title">About</h3>
          {profile.bio ? (
            <p className="about-bio">{profile.bio}</p>
          ) : (
            <p className="about-no-bio">No bio added yet.</p>
          )}
          {profile.education?.length > 0 && (
            <div className="education-section">
              <h4>Education</h4>
              {profile.education.map((e, i) => (
                <div key={i} className="education-item">
                  <div className="education-institution">{e.institution}</div>
                  <div className="education-degree">
                    {e.degree} · {e.year}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
