import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, FileText, MailCheck } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { signInWithPassword, resendVerification } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState(location.state?.registeredEmail || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);

  const verifiedParam = searchParams.get("verified") === "1";
  const fromPath = location.state?.from?.pathname || "/dashboard";

  useEffect(() => {
    if (verifiedParam) {
      toast.success("Email verified! You can now sign in to your account.");
    }
  }, [verifiedParam, toast]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setNeedsVerification(false);

    if (!email.trim() || !password) {
      setErrorMsg("Please enter both your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      await signInWithPassword({ email: email.trim(), password });
      toast.success("Welcome back!");
      navigate(fromPath, { replace: true });
    } catch (err) {
      const msg = err?.message || "Invalid email or password.";
      setErrorMsg(msg);
      if (msg.toLowerCase().includes("email not confirmed")) {
        setNeedsVerification(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) return;
    setResending(true);
    try {
      await resendVerification(email.trim());
      toast.success("Verification email resent. Please check your inbox.");
    } catch (err) {
      toast.error(err?.message || "Failed to resend verification email.");
    } finally {
      setResending(false);
    }
  };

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
          <h1>Sign in to your account</h1>
          <p>Manage clients, create invoices, and track revenue in one place.</p>
        </div>

        {verifiedParam && (
          <div className="alert-banner alert-success">
            <MailCheck size={16} />
            <span>Your email is verified. Sign in below to continue.</span>
          </div>
        )}

        {errorMsg && (
          <div className="alert-banner alert-error" role="alert">
            <div>
              <p>{errorMsg}</p>
              {needsVerification && (
                <button
                  type="button"
                  className="inline-link-btn"
                  onClick={handleResend}
                  disabled={resending}
                >
                  {resending ? "Sending…" : "Resend verification email"}
                </button>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleLogin} className="auth-form" noValidate>
          <div className="form-field">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <div className="field-label-row">
              <label htmlFor="login-password">Password</label>
              <Link to="/forgot-password" className="text-link">
                Forgot password?
              </Link>
            </div>
            <div className="password-input-wrap">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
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

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting}
          >
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="auth-footer-text">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="text-link">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
