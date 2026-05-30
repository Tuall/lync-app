import React, { useState, useEffect } from "react";
import {
  collection,
  getDocs,
  query,
  limit,
  where,
  onSnapshot,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../contexts/AuthContext";
import {
  sendConnectionRequest,
  acceptConnectionRequest,
  declineConnectionRequest,
  getUserProfile,
} from "../firebase/services";
import { Link } from "react-router-dom";
import Avatar from "../components/common/Avatar";
import LoadingSpinner from "../components/common/LoadingSpinner";
import toast from "react-hot-toast";

export default function PeoplePage() {
  const { currentUser, userProfile, fetchUserProfile } = useAuth();
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("discover");
  const [sentRequests, setSentRequests] = useState({}); // local optimistic
  const [loadingActions, setLoadingActions] = useState({}); // uid -> bool
  const [incomingReqs, setIncomingReqs] = useState([]); // {id, senderId}
  const [incomingUsers, setIncomingUsers] = useState([]);
  const [connectionUsers, setConnectionUsers] = useState([]);

  // Load all users
  useEffect(() => {
    async function load() {
      setLoading(true);
      const snap = await getDocs(query(collection(db, "users"), limit(40)));
      setPeople(
        snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((u) => u.id !== currentUser?.uid),
      );
      setLoading(false);
    }
    load();
  }, [currentUser]);

  // Real-time listener on connectionRequests sent TO this user
  useEffect(() => {
    if (!currentUser) return;
    const q = query(
      collection(db, "connectionRequests"),
      where("receiverId", "==", currentUser.uid),
      where("status", "==", "pending"),
    );
    const unsub = onSnapshot(q, async (snap) => {
      const reqs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setIncomingReqs(reqs);
      const profiles = await Promise.all(
        reqs.map((r) => getUserProfile(r.senderId)),
      );
      setIncomingUsers(profiles.filter(Boolean));
    });
    return unsub;
  }, [currentUser]);

  // Load connection user profiles
  useEffect(() => {
    async function loadConnections() {
      if (!userProfile?.connections?.length) {
        setConnectionUsers([]);
        return;
      }
      const profiles = await Promise.all(
        userProfile.connections.map((id) => getUserProfile(id)),
      );
      setConnectionUsers(profiles.filter(Boolean));
    }
    loadConnections();
  }, [userProfile?.connections]);

  const setActionLoad = (uid, val) =>
    setLoadingActions((s) => ({ ...s, [uid]: val }));

  const handleConnect = async (uid) => {
    setActionLoad(uid, true);
    try {
      await sendConnectionRequest(currentUser.uid, uid);
      setSentRequests((s) => ({ ...s, [uid]: true }));
      toast.success("Request sent!");
    } catch (err) {
      toast.error("Failed to send request");
      console.error(err);
    } finally {
      setActionLoad(uid, false);
    }
  };

  const handleAccept = async (senderId) => {
    setActionLoad(senderId, true);
    try {
      await acceptConnectionRequest(currentUser.uid, senderId);
      await fetchUserProfile(currentUser.uid);
      toast.success("Connected!");
    } catch (err) {
      toast.error("Failed to accept");
      console.error(err);
    } finally {
      setActionLoad(senderId, false);
    }
  };

  const handleDecline = async (senderId) => {
    setActionLoad(`decline_${senderId}`, true);
    try {
      await declineConnectionRequest(currentUser.uid, senderId);
      toast("Request declined");
    } catch (err) {
      toast.error("Failed");
      console.error(err);
    } finally {
      setActionLoad(`decline_${senderId}`, false);
    }
  };

  // Who has already sent a request to this user (keyed by senderId)
  const pendingSenderIds = new Set(incomingReqs.map((r) => r.senderId));

  const filtered = people.filter(
    (p) =>
      !search ||
      p.displayName?.toLowerCase().includes(search.toLowerCase()) ||
      p.headline?.toLowerCase().includes(search.toLowerCase()),
  );

  const discover = filtered.filter(
    (p) =>
      !userProfile?.connections?.includes(p.id) &&
      !sentRequests[p.id] &&
      !pendingSenderIds.has(p.id) &&
      !(userProfile?.sentRequests || []).includes(p.id),
  );

  return (
    <div className="page-inner">
      <h1 className="people-page__title">People</h1>
      <div className="people-tabs">
        {[
          ["discover", "Discover"],
          ["connections", "My Connections"],
          ["requests", `Pending (${incomingUsers.length})`],
        ].map(([t, l]) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`btn btn-sm ${tab === t ? "btn-primary" : "btn-ghost"}`}
          >
            {l}
          </button>
        ))}
      </div>

      {tab !== "requests" && (
        <input
          className="input people-search"
          placeholder="Search by name or headline..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      )}

      {loading ? (
        <div className="spinner-wrap-full">
          <LoadingSpinner size="md" />
        </div>
      ) : tab === "discover" ? (
        <div className="people-grid">
          {discover.map((p) => (
            <PersonCard
              key={p.id}
              person={p}
              action={
                sentRequests[p.id] ? (
                  <button
                    className="btn btn-secondary btn-sm btn-full"
                    disabled
                  >
                    Sent ✓
                  </button>
                ) : (
                  <button
                    className="btn btn-primary btn-sm btn-full"
                    onClick={() => handleConnect(p.id)}
                    disabled={loadingActions[p.id]}
                  >
                    {loadingActions[p.id] ? "Sending..." : "+ Connect"}
                  </button>
                )
              }
            />
          ))}
          {discover.length === 0 && (
            <p className="no-results no-results-grid">No people found</p>
          )}
        </div>
      ) : tab === "connections" ? (
        <div className="people-grid">
          {connectionUsers
            .filter(
              (p) =>
                !search ||
                p.displayName?.toLowerCase().includes(search.toLowerCase()),
            )
            .map((p) => (
              <PersonCard
                key={p.id}
                person={p}
                action={
                  <Link
                    to="/messages"
                    className="btn btn-secondary btn-sm btn-full"
                  >
                    Message
                  </Link>
                }
              />
            ))}
          {connectionUsers.length === 0 && (
            <p className="no-results no-results-grid">No connections yet</p>
          )}
        </div>
      ) : (
        <div className="incoming-list">
          {incomingUsers.length === 0 ? (
            <p className="no-results">No pending requests</p>
          ) : (
            incomingUsers.map((p) => (
              <div key={p.id} className="card incoming-item">
                <Link to={`/profile/${p.id}`} className="incoming-item__link">
                  <Avatar user={p} size="md" />
                  <div>
                    <div className="incoming-item__name">{p.displayName}</div>
                    <div className="incoming-item__role">
                      {p.headline || "Member"}
                    </div>
                  </div>
                </Link>
                <div className="incoming-item__actions">
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => handleAccept(p.id)}
                    disabled={loadingActions[p.id]}
                  >
                    {loadingActions[p.id] ? "..." : "Accept"}
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleDecline(p.id)}
                    disabled={loadingActions[`decline_${p.id}`]}
                  >
                    {loadingActions[`decline_${p.id}`] ? "..." : "Decline"}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function PersonCard({ person, action }) {
  return (
    <div className="card person-card">
      <Link to={`/profile/${person.id}`} className="person-card__link">
        <Avatar user={person} size="lg" />
        <div className="person-card__name">{person.displayName}</div>
        {person.headline && (
          <div className="person-card__headline">{person.headline}</div>
        )}
        {person.skills?.length > 0 && (
          <div className="person-card__skills">
            {person.skills.slice(0, 3).map((s) => (
              <span key={s} className="badge badge-accent badge-xs">
                {s}
              </span>
            ))}
          </div>
        )}
      </Link>
      {action}
    </div>
  );
}
