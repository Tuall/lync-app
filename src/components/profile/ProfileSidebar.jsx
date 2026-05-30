import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Avatar from "../common/Avatar";

export default function ProfileSidebar({ user }) {
  const { currentUser } = useAuth();
  if (!user) return null;
  return (
    <div className="feed-layout__sidebar">
      <div className="card profile-sidebar__card">
        <div className="profile-sidebar__cover">
          {user.coverPhoto && <img src={user.coverPhoto} alt="" />}
        </div>
        <div className="profile-sidebar__body">
          <Avatar user={user} size="lg" className="profile-sidebar__avatar" />
          <h3 className="profile-sidebar__name">{user.displayName}</h3>
          {user.headline && (
            <p className="profile-sidebar__headline">{user.headline}</p>
          )}
          <Link
            to={`/profile/${currentUser?.uid}`}
            className="profile-sidebar__cta"
          >
            <button className="btn btn-secondary btn-sm btn-full">
              View Profile
            </button>
          </Link>
        </div>
        <div className="profile-sidebar__stats">
          {[
            ["Connections", user.connections?.length || 0],
            ["Followers", user.followers?.length || 0],
          ].map(([label, value]) => (
            <div key={label} className="profile-sidebar__stat">
              <span className="profile-sidebar__stat-label">{label}</span>
              <span className="profile-sidebar__stat-value">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
