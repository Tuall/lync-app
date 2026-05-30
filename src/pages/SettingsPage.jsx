import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import {
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "firebase/auth";
import { auth } from "../firebase/config";
import toast from "react-hot-toast";

export default function SettingsPage() {
  const { currentUser, userProfile, logout } = useAuth();
  const [tab, setTab] = useState("account");
  const [passwords, setPasswords] = useState({
    current: "",
    newPass: "",
    confirm: "",
  });
  const [loading, setLoading] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.newPass !== passwords.confirm) {
      toast.error("Passwords don't match");
      return;
    }
    setLoading(true);
    try {
      const credential = EmailAuthProvider.credential(
        currentUser.email,
        passwords.current,
      );
      await reauthenticateWithCredential(currentUser, credential);
      await updatePassword(currentUser, passwords.newPass);
      toast.success("Password updated!");
      setPasswords({ current: "", newPass: "", confirm: "" });
    } catch (err) {
      toast.error(
        err.code === "auth/wrong-password"
          ? "Current password is incorrect"
          : "Update failed",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-inner">
      <h1 className="settings-page__title">Settings</h1>
      <div className="settings-tabs">
        {[
          ["account", "Account"],
          ["privacy", "Privacy"],
          ["danger", "Danger Zone"],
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

      {tab === "account" && (
        <div className="settings-section">
          <div className="card">
            <h3 className="settings-card__title">Account Info</h3>
            <div className="settings-info-list">
              {[
                ["Name", userProfile?.displayName],
                ["Email", currentUser?.email],
                [
                  "Member since",
                  currentUser?.metadata?.creationTime
                    ? new Date(
                        currentUser.metadata.creationTime,
                      ).toLocaleDateString()
                    : "—",
                ],
              ].map(([l, v]) => (
                <div key={l} className="settings-info-row">
                  <span className="settings-info-label">{l}</span>
                  <span>{v}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <h3 className="settings-card__title">Change Password</h3>
            <form
              onSubmit={handlePasswordChange}
              className="settings-password-form"
            >
              {[
                ["current", "Current Password"],
                ["newPass", "New Password"],
                ["confirm", "Confirm New Password"],
              ].map(([k, l]) => (
                <div key={k} className="input-group">
                  <label className="input-label">{l}</label>
                  <input
                    className="input"
                    type="password"
                    value={passwords[k]}
                    onChange={(e) =>
                      setPasswords((p) => ({ ...p, [k]: e.target.value }))
                    }
                    required
                  />
                </div>
              ))}
              <button
                className="btn btn-primary"
                type="submit"
                disabled={loading}
              >
                {loading ? "Updating..." : "Update Password"}
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === "privacy" && (
        <div className="card">
          <h3 className="settings-card__title">Privacy Settings</h3>
          <div className="settings-privacy-list">
            {[
              ["Profile visibility", "Visible to all logged-in users"],
              ["Contact info", "Email visible to connections only"],
              ["Connection requests", "Anyone can send you a request"],
              ["Messaging", "Only connections can message you"],
            ].map(([title, desc]) => (
              <div key={title} className="settings-privacy-row">
                <div className="settings-privacy-title">{title}</div>
                <div className="settings-privacy-desc">{desc}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "danger" && (
        <div className="card settings-card danger">
          <h3 className="settings-card__title">Danger Zone</h3>
          <p className="settings-card__sub">
            These actions are irreversible. Please be careful.
          </p>
          <div>
            <div className="settings-danger-row">
              <div>
                <div className="settings-danger-title">Sign out</div>
                <div className="settings-danger-desc">
                  Log out of your current session
                </div>
              </div>
              <button className="btn btn-danger btn-sm" onClick={logout}>
                Sign Out
              </button>
            </div>
            <div className="settings-danger-row">
              <div>
                <div className="settings-danger-title">Delete account</div>
                <div className="settings-danger-desc">
                  Permanently delete all your data
                </div>
              </div>
              <button
                className="btn btn-danger btn-sm"
                onClick={() =>
                  toast.error("Contact support to delete your account")
                }
              >
                Delete Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
