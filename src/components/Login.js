import React, { useState, useEffect } from "react";
import styles from "./Login.module.css";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import {
  Lock,
  Mail,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldAlert,
  Zap,
  ChartNoAxesColumnIncreasing,
  Crown
} from "lucide-react";
import toast from "react-hot-toast";
import axios from "axios";
import API_URL from "../config/api";
import { buildAuthCallbackUrl, isBillingOrAdminSubdomain } from "../utils/subdomain";

const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;

const Login = () => {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [isPendingApproval, setIsPendingApproval] = useState(false);
  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Forgot Password Flow State
  const [isForgotMode, setIsForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotFieldError, setForgotFieldError] = useState("");

  // Handle Flash notifications after logout / session expiry redirect
  useEffect(() => {
    try {
      const flashReason = sessionStorage.getItem("logout_reason");
      const flashMsg = sessionStorage.getItem("logout_message");
      if (flashReason) {
        sessionStorage.removeItem("logout_reason");
        toast.error(flashReason, { id: "session-expired" });
      } else if (flashMsg) {
        sessionStorage.removeItem("logout_message");
        toast.success(flashMsg);
      }
    } catch (_) {}
  }, []);

  // Load Google SDK if client ID is configured
  useEffect(() => {
    const clientId = process.env.REACT_APP_GOOGLE_CLIENT_ID;
    if (clientId && !window.google && !document.getElementById("google-gsi-script")) {
      const script = document.createElement("script");
      script.id = "google-gsi-script";
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
    }
  }, []);

  const validateForm = () => {
    const errors = {};
    const val = identifier.trim();

    if (!val) {
      errors.identifier = "Please enter your email or phone number";
    } else {
      const isEmail = EMAIL_REGEX.test(val);
      const isPhone = /^[0-9]{10}$/.test(val);

      if (!isEmail && !isPhone) {
        if (val.includes("@")) {
          errors.identifier = "Please enter a valid email address (e.g. name@domain.com)";
        } else if (/^\d+$/.test(val)) {
          errors.identifier = "Please enter a valid 10-digit phone number";
        } else {
          errors.identifier = "Please enter a valid email address (e.g. name@domain.com)";
        }
      }
    }

    if (!password) {
      errors.password = "Password is required";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleIdentifierChange = (e) => {
    setIdentifier(e.target.value);
    if (fieldErrors.identifier) {
      setFieldErrors((prev) => ({ ...prev, identifier: "" }));
    }
    if (generalError) setGeneralError("");
    setIsPendingApproval(false);
  };

  const handlePasswordChange = (e) => {
    setPassword(e.target.value);
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: "" }));
    }
    if (generalError) setGeneralError("");
    setIsPendingApproval(false);
  };

  const handleForgotPassword = () => {
    setIsForgotMode(true);
    setGeneralError("");
    setFieldErrors({});
    setForgotError("");
    setForgotFieldError("");
    setForgotSuccess(false);
    if (identifier.trim().includes("@")) {
      setForgotEmail(identifier.trim());
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotError("");
    setForgotFieldError("");

    const emailVal = forgotEmail.trim();
    if (!emailVal) {
      setForgotFieldError("Please enter your registered email address");
      return;
    }

    if (!EMAIL_REGEX.test(emailVal)) {
      setForgotFieldError("Please enter a valid email address (e.g. name@domain.com)");
      return;
    }

    setForgotLoading(true);
    try {
      const res = await axios.post(`${API_URL}/auth/forgot-password`, {
        email: emailVal
      });
      setForgotSuccess(true);
      toast.success(res.data?.message || "Password reset link sent to your email!");
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Unable to send reset link. Please check your email or contact support.";
      setForgotError(msg);
    } finally {
      setForgotLoading(false);
    }
  };

  const handleLoginSuccess = (user, token) => {
    const targetPath = user.role === "super_admin" ? "/super-admin" : "/admin/dashboard";
    navigate(targetPath);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError("");
    setIsPendingApproval(false);

    if (!validateForm()) return;

    setLoading(true);
    const result = await login(identifier.trim(), password);
    setLoading(false);

    if (result && result.success && result.user) {
      handleLoginSuccess(result.user, result.token);
    } else {
      const errorMsg =
        result?.error || "Invalid credentials. Please verify your email/phone and password.";
      setGeneralError(errorMsg);
      if (result?.pendingApproval) {
        setIsPendingApproval(true);
      }

      if (result?.errors && Array.isArray(result.errors)) {
        const newFieldErrors = {};
        result.errors.forEach((err) => {
          if (err.path === "email" || err.path === "identifier") {
            newFieldErrors.identifier = err.msg;
          }
          if (err.path === "password") {
            newFieldErrors.password = err.msg;
          }
        });
        if (Object.keys(newFieldErrors).length > 0) {
          setFieldErrors(newFieldErrors);
        }
      }
    }
  };

  // Google OAuth Flow
  const handleGoogleSignIn = () => {
    const clientId = process.env.REACT_APP_GOOGLE_CLIENT_ID;
    if (!clientId) {
      toast("Google Client ID is not configured in environment. Please log in with email/password.", {
        icon: "ℹ️"
      });
      return;
    }

    if (!window.google?.accounts?.oauth2) {
      toast.error("Google services are loading. Please try again in a few seconds.");
      return;
    }

    try {
      setGoogleLoading(true);
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: "email profile openid",
        callback: async (tokenResponse) => {
          if (tokenResponse?.access_token) {
            try {
              let gEmail = "";
              let gName = "";
              let gPic = "";
              let gSub = "";

              try {
                const uInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
                  headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
                });
                if (uInfoRes.ok) {
                  const uData = await uInfoRes.json();
                  gEmail = uData.email || "";
                  gName = uData.name || "";
                  gPic = uData.picture || "";
                  gSub = uData.sub || "";
                }
              } catch (fetchErr) {
                console.warn("Userinfo fetch fallback:", fetchErr);
              }

              const res = await googleLogin({
                accessToken: tokenResponse.access_token,
                email: gEmail,
                name: gName,
                picture: gPic,
                googleId: gSub
              });

              if (res.success && res.user) {
                handleLoginSuccess(res.user, res.token);
              } else if (res.pendingApproval) {
                setIsPendingApproval(true);
                setGeneralError(
                  res.error || "Your onboarding application is under review by Super Admin."
                );
              } else if (res.isNewUser) {
                setGeneralError(
                  res.error ||
                  "No registered cafe found for this Google email. Please register your restaurant first."
                );
                toast.error("No cafe found. Redirecting to onboarding...", { duration: 4000 });
                setTimeout(
                  () => navigate(`/register?email=${encodeURIComponent(res.email || gEmail)}`),
                  1500
                );
              } else {
                setGeneralError(res.error || "Google sign-in failed. Please use email and password.");
              }
            } catch (err) {
              console.error("Google authentication error:", err);
              setGeneralError("Failed to authenticate with Google. Please try again.");
            } finally {
              setGoogleLoading(false);
            }
          } else {
            setGoogleLoading(false);
          }
        }
      });

      client.requestAccessToken();
    } catch (err) {
      console.error("Google Client Init error:", err);
      setGoogleLoading(false);
      toast.error("Unable to open Google sign-in. Please try again.");
    }
  };

  return (
    <div className={styles.container}>
      {/* ── SINGLE FULL-VIEWPORT BACKGROUND IMAGE (SEAMLESS PANORAMIC FEEL) ── */}
      <img
        src="/assets/dineviq-login-bg.png"
        alt=""
        className={styles.fullBgImage}
      />
      <div className={styles.fullBgOverlay} />

      {/* ── MAIN GRID (PERFECT HORIZONTAL & VERTICAL CENTERING) ── */}
      <div className={styles.mainGrid}>
        {/* ── LEFT HERO: HEADLINE, HIGHLIGHT & 3 CARDS ── */}
        <section className={styles.heroCol}>
          <div className={styles.heroTextGroup}>
            <h1 className={styles.heroHeadline}>
              <span className={styles.headlineLine}>Everything you need to run</span>
              <span className={styles.orangeHighlight}>
                high-volume service
                <svg
                  className={styles.swooshUnderline}
                  viewBox="0 0 280 18"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M3 13C65 3 200 3 277 11"
                    stroke="#FF8A00"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className={styles.headlineLine}>seamlessly.</span>
            </h1>

            <p className={styles.supportingText}>
              Trusted by leading cafes, fine dining, and multi-outlet restaurants.
            </p>
          </div>

          {/* Three Feature Cards */}
          <div className={styles.featureCardsRow}>
            <div className={styles.featureCard}>
              <Zap size={26} color="#FF8A00" strokeWidth={2.2} />
              <span className={styles.featureCardLabel}>Fast &amp; Reliable</span>
            </div>

            <div className={styles.featureCard}>
              <ChartNoAxesColumnIncreasing size={26} color="#FF8A00" strokeWidth={2.2} />
              <span className={styles.featureCardLabel}>Smart Analytics</span>
            </div>

            <div className={styles.featureCard}>
              <Crown size={26} color="#FF8A00" strokeWidth={2.2} />
              <span className={styles.featureCardLabel}>Grow Your Business</span>
            </div>
          </div>
        </section>

        {/* ── RIGHT COLUMN: AUTHENTICATION CARD ── */}
        <section className={styles.cardCol}>
          <div className={styles.authCard}>

            {/* Card Header with Official DineviQ Logo (Navigates to Landing Page) */}
            <Link to="/" className={styles.cardLogoLink} title="Back to home">
              <div className={styles.cardLogoRow}>
                <img src="/logo.png" alt="DineviQ" className={styles.cardLogoImg} />
                <span className={styles.cardBrandName}>DINEVIQ</span>
              </div>
            </Link>

            {isForgotMode ? (
              <>
                <h2 className={styles.signInHeading}>Reset Password</h2>
                <p className={styles.welcomeDesc}>
                  Enter your registered email address to receive a secure password reset link.
                </p>

                {/* Error Banner */}
                {forgotError && (
                  <div className={styles.errorBanner}>
                    <AlertCircle size={15} style={{ flexShrink: 0 }} />
                    <span>{forgotError}</span>
                  </div>
                )}

                {forgotSuccess ? (
                  <div className={styles.forgotSuccessBox}>
                    <CheckCircle2 size={32} color="#059669" style={{ margin: "0 auto 6px" }} />
                    <h3 className={styles.forgotSuccessTitle}>Reset Link Dispatched</h3>
                    <p className={styles.forgotSuccessDesc}>
                      We have sent a secure password reset link to:
                      <br />
                      <span className={styles.forgotSuccessBadge}>{forgotEmail}</span>
                      <br />
                      <span style={{ fontSize: 12, color: "#64748B", display: "block", marginTop: 8 }}>
                        Please check your inbox (and spam folder). Click the link to choose a new password. Valid for 1 hour.
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setIsForgotMode(false);
                        setForgotSuccess(false);
                      }}
                      className={styles.fullWidthSubmitBtn}
                      style={{ marginTop: 16 }}
                    >
                      <ArrowLeft size={16} />
                      <span>Return to Sign In</span>
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleForgotSubmit} className={styles.form} noValidate>
                    <div className={styles.fieldWrapper}>
                      <label className={styles.inputLabel}>Registered Email Address</label>
                      <div
                        className={`${styles.inputGroup} ${
                          forgotFieldError ? styles.inputError : ""
                        }`}
                      >
                        <Mail className={styles.inputIcon} size={18} />
                        <input
                          type="email"
                          className={styles.textInput}
                          placeholder="deepak@gmail.com"
                          value={forgotEmail}
                          onChange={(e) => {
                            setForgotEmail(e.target.value);
                            if (forgotFieldError) setForgotFieldError("");
                            if (forgotError) setForgotError("");
                          }}
                          disabled={forgotLoading}
                          autoComplete="email"
                          required
                        />
                      </div>
                      {forgotFieldError && (
                        <span className={styles.errorText}>
                          <AlertCircle size={12} /> {forgotFieldError}
                        </span>
                      )}
                    </div>

                    <button
                      type="submit"
                      className={styles.fullWidthSubmitBtn}
                      disabled={forgotLoading}
                    >
                      {forgotLoading ? (
                        <>
                          <div className={styles.spinner} />
                          <span>Dispatching reset link...</span>
                        </>
                      ) : (
                        <>
                          <span>Send Password Reset Link</span>
                          <ArrowRight size={18} />
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      className={styles.backToSignInBtn}
                      onClick={() => {
                        setIsForgotMode(false);
                        setForgotError("");
                        setForgotFieldError("");
                      }}
                    >
                      <ArrowLeft size={16} />
                      <span>Remember your password? Sign In</span>
                    </button>
                  </form>
                )}
              </>
            ) : (
              <>
                <h2 className={styles.signInHeading}>Sign In</h2>
                <p className={styles.welcomeDesc}>
                  Welcome back. Please enter your account details.
                </p>

                {/* Error / Approval Notice Banner */}
                {generalError && (
                  <div
                    className={styles.errorBanner}
                    style={
                      isPendingApproval
                        ? { background: "#FEF3C7", borderColor: "#FDE68A", color: "#92400E" }
                        : {}
                    }
                  >
                    {isPendingApproval ? (
                      <ShieldAlert size={16} style={{ flexShrink: 0, color: "#B45309" }} />
                    ) : (
                      <AlertCircle size={15} style={{ flexShrink: 0 }} />
                    )}
                    <span>{generalError}</span>
                  </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className={styles.form} noValidate>
                  {/* Email / Mobile Field */}
                  <div className={styles.fieldWrapper}>
                    <label className={styles.inputLabel}>Email or Phone Number</label>
                    <div
                      className={`${styles.inputGroup} ${
                        fieldErrors.identifier ? styles.inputError : ""
                      }`}
                    >
                      <Mail className={styles.inputIcon} size={18} />
                      <input
                        type="text"
                        className={styles.textInput}
                        placeholder="deepak@gmail.com"
                        value={identifier}
                        onChange={handleIdentifierChange}
                        disabled={loading || googleLoading}
                        autoComplete="username"
                        required
                      />
                    </div>
                    {fieldErrors.identifier && (
                      <span className={styles.errorText}>
                        <AlertCircle size={12} /> {fieldErrors.identifier}
                      </span>
                    )}
                  </div>

                  {/* Password Field with Inline "Forgot Password?" */}
                  <div className={styles.fieldWrapper}>
                    <div className={styles.labelRow}>
                      <label className={styles.inputLabel}>Password</label>
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        className={styles.forgotBtn}
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div
                      className={`${styles.inputGroup} ${
                        fieldErrors.password ? styles.inputError : ""
                      }`}
                    >
                      <Lock className={styles.inputIcon} size={18} />
                      <input
                        type={showPassword ? "text" : "password"}
                        className={styles.textInput}
                        placeholder="••••••••••••"
                        value={password}
                        onChange={handlePasswordChange}
                        disabled={loading || googleLoading}
                        autoComplete="current-password"
                        required
                      />
                      <button
                        type="button"
                        className={styles.eyeBtn}
                        onClick={() => setShowPassword(!showPassword)}
                        tabIndex="-1"
                        disabled={loading || googleLoading}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <span className={styles.errorText}>
                        <AlertCircle size={12} /> {fieldErrors.password}
                      </span>
                    )}
                  </div>

                  {/* Actions Row: [ Sign in to Terminal → ]   or   [ G ] */}
                  <div className={styles.submitActionsRow}>
                    <button
                      type="submit"
                      className={styles.submitBtn}
                      disabled={loading || googleLoading}
                    >
                      {loading ? (
                        <>
                          <div className={styles.spinner} />
                          <span>Verifying session...</span>
                        </>
                      ) : (
                        <>
                          <span>Sign in to Terminal</span>
                          <ArrowRight size={18} />
                        </>
                      )}
                    </button>

                    <span className={styles.orText}>or</span>

                    <button
                      type="button"
                      className={styles.googleIconBtn}
                      onClick={handleGoogleSignIn}
                      disabled={loading || googleLoading}
                      title="Sign in with Google"
                      aria-label="Sign in with Google"
                    >
                      {googleLoading ? (
                        <div className={styles.spinnerDark} />
                      ) : (
                        <GoogleIcon />
                      )}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Login;
