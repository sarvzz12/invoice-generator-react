import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, FileText, KeyRound } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";

function ResetPassword() {
  const navigate = useNavigate();
  const { session, loading, updatePassword } = useAuth();
  const toast = useToast();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await updatePassword(password);
      toast.success("Password updated successfully.");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setErrorMsg(err?.message || "Failed to update password.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="auth-loading-screen">
        <div className="spinner" />
        <p>Verifying recovery session…</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="auth-shell">
        <div className="auth-card auth-centered">
          <div className="auth-icon-circle">
            <KeyRound size={24} />
          </div>
          <h1>Recovery link expired</h1>
          <p className="auth-subcopy">
            This password reset link is invalid or has expired. Request a new
            recovery link to continue.
          </p>
          <div className="auth-verify-actions">
            <Link to="/forgot-password" className="btn btn-primary btn-full">
              Request new reset link
            </Link>
            <Link to="/login" className="btn btn-outline btn-full">
              Back to Sign in
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark">
            <FileText size={18} strokeWidth={2.2} />
          </div>
          <span>InvoiceEasy</span>
        </div>

        <div className="auth-header">
          <h1>Set a new password</h1>
          <p>Choose a strong password to secure your InvoiceEasy account.</p>
        </div>

        {errorMsg && (
          <div className="alert-banner alert-error" role="alert">
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-field">
            <label htmlFor="reset-password">New password</label>
            <div className="password-input-wrap">
              <input
                id="reset-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="reset-confirm">Confirm new password</label>
            <input
              id="reset-confirm"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting}
          >
            {submitting ? "Updating password…" : "Update password"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default ResetPassword;
