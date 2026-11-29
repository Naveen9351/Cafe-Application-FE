import React, { useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import styles from "./ResetPassword.module.css";
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle2, ArrowLeft, ArrowRight } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import API_URL from "../config/api";

const API_BASE_URL = API_URL;

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token") || "";
  const email = searchParams.get("email") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(!token || !email ? "Invalid or missing reset token. Please request a new password reset link." : "");
  const [success, setSuccess] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const validate = () => {
    const errs = {};
    if (!password) {
      errs.password = "Password is required";
    } else if (password.length < 6) {
      errs.password = "Password must be at least 6 characters";
    }

    if (!confirmPassword) {
      errs.confirmPassword = "Please confirm your password";
    } else if (password !== confirmPassword) {
      errs.confirmPassword = "Passwords do not match";
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!token || !email) {
      setError("Reset link is invalid. Please use the link sent to your email.");
      return;
    }

    if (!validate()) return;

    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/auth/reset-password`, {
        email,
        token,
        password
      });

      setSuccess(true);
      toast.success(res.data?.message || "Password updated successfully!");

      // Auto redirect to login after 3 seconds
      setTimeout(() => {
        navigate("/login");
      }, 3000);
    } catch (err) {
      const msg = err.response?.data?.error || err.response?.data?.message || "Failed to reset password. Please try again or request a new link.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      {/* Background Image & Ambient Overlay */}
      <img
        src="/assets/dineviq-login-bg.png"
        alt=""
        className={styles.fullBgImage}
      />
      <div className={styles.fullBgOverlay} />

      <div className={styles.cardWrapper}>
        <div className={styles.card}>
          <Link to="/" className={styles.logoRow}>
            <img src="/logo.png" alt="DineviQ" className={styles.logoImg} />
            <span className={styles.brandName}>DINEVIQ</span>
          </Link>

          <h1 className={styles.heading}>Create New Password</h1>
          <p className={styles.subheading}>
            {email ? (
              <>
                Setting new credentials for <span className={styles.emailBadge}>{email}</span>
              </>
            ) : (
              "Enter and confirm your new secure password."
            )}
          </p>

          {error && (
            <div className={styles.errorBanner}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          {success ? (
            <div className={styles.successBanner}>
              <CheckCircle2 size={36} color="#059669" style={{ margin: "0 auto 10px" }} />
              <h2 className={styles.successTitle}>Password Reset Complete!</h2>
              <p className={styles.successDesc}>
                Your password has been securely updated. You can now log in using your new credentials.
              </p>
              <button
                type="button"
                onClick={() => navigate("/login")}
                className={styles.submitBtn}
                style={{ marginTop: 20 }}
              >
                <span>Continue to Sign In</span>
                <ArrowRight size={18} />
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className={styles.form} noValidate>
              {/* New Password */}
              <div className={styles.fieldWrapper}>
                <label className={styles.label}>New Password</label>
                <div className={`${styles.inputGroup} ${fieldErrors.password ? styles.inputError : ""}`}>
                  <Lock className={styles.inputIcon} size={18} />
                  <input
                    type={showPassword ? "text" : "password"}
                    className={styles.textInput}
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors(prev => ({ ...prev, password: "" }));
                      if (error) setError("");
                    }}
                    disabled={loading || !token}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className={styles.eyeBtn}
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex="-1"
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

              {/* Confirm Password */}
              <div className={styles.fieldWrapper}>
                <label className={styles.label}>Confirm New Password</label>
                <div className={`${styles.inputGroup} ${fieldErrors.confirmPassword ? styles.inputError : ""}`}>
                  <Lock className={styles.inputIcon} size={18} />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    className={styles.textInput}
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (fieldErrors.confirmPassword) setFieldErrors(prev => ({ ...prev, confirmPassword: "" }));
                      if (error) setError("");
                    }}
                    disabled={loading || !token}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className={styles.eyeBtn}
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    tabIndex="-1"
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {fieldErrors.confirmPassword && (
                  <span className={styles.errorText}>
                    <AlertCircle size={12} /> {fieldErrors.confirmPassword}
                  </span>
                )}
              </div>

              <button
                type="submit"
                className={styles.submitBtn}
                disabled={loading || !token}
              >
                {loading ? (
                  <>
                    <div className={styles.spinner} />
                    <span>Updating password...</span>
                  </>
                ) : (
                  <>
                    <span>Save New Password</span>
                    <ArrowRight size={18} />
                  </>
                )}
              </button>

              <button
                type="button"
                className={styles.backLink}
                onClick={() => navigate("/login")}
              >
                <ArrowLeft size={16} />
                <span>Back to Sign In</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
