import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import toast from "react-hot-toast";

export default function AuthPage() {
  const [mode, setMode] = useState("login"); // "login", "signup", or "forgot"
  const [form, setForm] = useState({
    email: "",
    password: "",
    displayName: "",
  });
  const [loading, setLoading] = useState(false);
  const { login, signup, loginWithGoogle, resetPassword } = useAuth();
  const navigate = useNavigate();

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "login") {
        await login(form.email, form.password);
        navigate("/feed");
      } else if (mode === "signup") {
        await signup(form.email, form.password, form.displayName);
        navigate("/feed");
      } else if (mode === "forgot") {
        await resetPassword(form.email);
        toast.success("Password reset email sent! Check your inbox.");
        setMode("login"); // Toggle back to login mode
      }
    } catch (err) {
      toast.error(
        err.message
          .replace("Firebase: ", "")
          .replace(/\(.*\)/, "")
          .trim(),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      await loginWithGoogle();
      navigate("/feed");
    } catch {
      toast.error("Google sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-box">
        <div className="auth-logo">
          <h1>LYNC</h1>
          <p>Connect. Grow. Succeed.</p>
        </div>

        <div className="card auth-card">
          {/* Tabs are hidden when resetting password */}
          {mode !== "forgot" ? (
            <div className="auth-tabs">
              {["login", "signup"].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`auth-tab${mode === m ? " active" : ""}`}
                >
                  {m === "login" ? "Sign in" : "Sign up"}
                </button>
              ))}
            </div>
          ) : (
            <div className="auth-forgot-header">
              <h3>Reset Password</h3>
              <p>Enter your email address to receive a recovery link.</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === "signup" && (
              <div className="input-group">
                <label className="input-label">Full Name</label>
                <input
                  className="input"
                  placeholder="Jane Smith"
                  value={form.displayName}
                  onChange={(e) => set("displayName", e.target.value)}
                  required
                />
              </div>
            )}

            <div className="input-group">
              <label className="input-label">Email</label>
              <input
                className="input"
                type="email"
                placeholder="jane@example.com"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                required
              />
            </div>

            {mode !== "forgot" && (
              <div className="input-group">
                <div className="input-label-row">
                  <label className="input-label">Password</label>
                  {mode === "login" && (
                    <button
                      type="button"
                      className="auth-link-btn"
                      onClick={() => setMode("forgot")}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  className="input"
                  type="password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => set("password", e.target.value)}
                  required
                  minLength={6}
                />
              </div>
            )}

            <button
              className="btn btn-primary btn-lg btn-full auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                  ? "Sign in"
                  : mode === "signup"
                    ? "Create account"
                    : "Send Reset Link"}
            </button>

            {mode === "forgot" && (
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={() => setMode("login")}
                disabled={loading}
              >
                Back to Sign In
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
