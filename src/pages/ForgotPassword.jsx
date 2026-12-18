import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, FileText, Mail } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";

function ForgotPassword() {
  const { sendPasswordReset } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!email.trim()) {
      setErrorMsg("Please enter the email associated with your account.");
      return;
    }

    setSubmitting(true);
    try {
      await sendPasswordReset(email.trim());
      setSent(true);
      toast.success("Password reset link sent.");
    } catch (err) {
      setErrorMsg(err?.message || "Failed to send reset link.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="auth-shell">
        <div className="auth-card auth-centered">
          <div className="auth-icon-circle">
            <Mail size={24} />
          </div>
          <h1>Reset link sent</h1>
          <p className="auth-subcopy">
            If an account exists for <strong>{email}</strong>, we&apos;ve sent a
            link to reset your password.
          </p>
          <div className="auth-verify-actions">
            <button
              type="button"
              className="btn btn-outline btn-full"
              onClick={() => setSent(false)}
            >
              Try a different email
            </button>
            <Link to="/login" className="btn btn-primary btn-full">
              Return to Sign in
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
          <h1>Reset your password</h1>
          <p>Enter your account email and we&apos;ll send you a recovery link.</p>
        </div>

        {errorMsg && (
          <div className="alert-banner alert-error" role="alert">
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <div className="form-field">
            <label htmlFor="forgot-email">Email address</label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting}
          >
            {submitting ? "Sending link…" : "Send reset link"}
          </button>
        </form>

        <p className="auth-footer-text">
          <Link to="/login" className="inline-back-link">
            <ArrowLeft size={14} />
            <span>Back to Sign in</span>
          </Link>
        </p>
      </div>
    </div>
  );
}

export default ForgotPassword;
