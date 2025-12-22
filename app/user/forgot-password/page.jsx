// app/user/forgot-password/page.jsx
"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function ForgotPassword() {
  const router = useRouter();
  const [step, setStep] = useState("identify"); // identify → otp → reset
  const [identifier, setIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  // Resend OTP state
  const [resendLoading, setResendLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Show loader while auth check runs to avoid flicker
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // Redirect authenticated users away — they should not see forgot-password page
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch("/api/user/me", {
          credentials: "include",
          cache: "no-store",
        });
        if (cancelled) return;
        // if user is logged in, redirect them to home
        if (res.ok) {
          router.replace("/");
          return;
        }
      } catch (e) {
        // ignore network errors — treat as not logged in
      } finally {
        if (!cancelled) setIsCheckingAuth(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // Cooldown timer for resend OTP
  useEffect(() => {
    if (resendCooldown <= 0) return;

    const timer = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Step 1 — Check user & send OTP
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");

    setLoading(true);
    try {
      const res = await fetch("/api/user/forgot/send_otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier }),
      });

      const data = await res.json();
      if (!res.ok) {
        return setErr(data.error || "Something went wrong.");
      }

      setMsg(data.message);
      setEmail(data.email);
      setStep("otp");
      setResendCooldown(60); // 60 seconds cooldown
    } catch (e) {
      console.error("Send OTP error:", e);
      setErr("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP function
  const handleResendOtp = async () => {
    if (resendCooldown > 0) return; // Prevent spam

    setErr("");
    setMsg("");
    setResendLoading(true);

    try {
      const res = await fetch("/api/user/forgot/send_otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: email }), // Use email to resend
      });

      const data = await res.json();
      if (!res.ok) {
        return setErr(data.error || "Failed to resend OTP.");
      }

      setMsg("OTP resent successfully!");
      setResendCooldown(60); // Reset cooldown to 60 seconds

      // Clear success message after 3 seconds
      setTimeout(() => setMsg(""), 3000);
    } catch (e) {
      console.error("Resend OTP error:", e);
      setErr("Failed to resend OTP. Please try again.");
    } finally {
      setResendLoading(false);
    }
  };

  // Step 2 — Verify OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");

    setLoading(true);
    try {
      const res = await fetch("/api/user/forgot/verify_otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });

      const data = await res.json();
      if (!res.ok) {
        return setErr(data.error || "Invalid OTP");
      }

      setMsg("OTP Verified!");
      setStep("reset");
    } catch (e) {
      console.error("Verify OTP error:", e);
      setErr("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  // Step 3 — Reset password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");

    const form = e.target;
    const password = form.password.value;
    const confirm = form.confirmPassword.value;

    if (password !== confirm) {
      return setErr("Passwords do not match.");
    }

    if (password.length < 8) {
      return setErr("Password must be at least 8 characters long.");
    }

    setLoading(true);
    try {
      const res = await fetch("/api/user/forgot/reset_password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          otp,        // ✅ REQUIRED
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        return setErr(data.error || "Failed to reset password");
      }

      setMsg("Password reset successful. Redirecting...");
      setTimeout(() => (window.location.href = "/user/login"), 2000);
    } catch (e) {
      console.error("Reset password error:", e);
      setErr("An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };


  // While checking auth, render a minimal loader to avoid flicker
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#110e19] p-4 text-white relative">
        <div className="absolute inset-0 bg-grid-lines opacity-20 pointer-events-none" />
        <div className="relative z-10 flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-[#a083f2]" />
        </div>

        <style jsx>{`
          .bg-grid-lines {
            background-image: linear-gradient(
                to right,
                rgba(255, 255, 255, 0.05) 1px,
                transparent 1px
              ),
              linear-gradient(
                to bottom,
                rgba(255, 255, 255, 0.05) 1px,
                transparent 1px
              );
            background-size: 30px 30px;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#110e19] p-4 text-white relative">
      <div className="absolute inset-0 bg-grid-lines opacity-20 pointer-events-none" />

      <div className="relative bg-[#2a273b] max-w-md w-full p-6 sm:p-10 rounded-xl shadow-lg">
        <h1 className="text-2xl font-bold text-center mb-6 text-[#a083f2]">
          Forgot Password
        </h1>

        {err && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 mb-4">
            <p className="text-red-400 text-sm">{err}</p>
          </div>
        )}

        {msg && (
          <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 mb-4">
            <p className="text-green-400 text-sm">{msg}</p>
          </div>
        )}

        {/* STEP 1 - IDENTIFY USER */}
        {step === "identify" && (
          <form className="space-y-5" onSubmit={handleSendOtp}>
            <div>
              <label className="text-sm mb-1 block font-medium">
                Username or Email
              </label>
              <input
                type="text"
                className="w-full bg-[#1a1828] border border-[#3e3b4a] px-4 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-[#a083f2] transition-all"
                placeholder="Enter here"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#a083f2] py-3 rounded-md font-semibold hover:bg-[#8f6ee0] hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Checking...
                </span>
              ) : (
                "Send OTP"
              )}
            </button>

            <div className="text-center text-sm text-gray-400 mt-4">
              Remember your password?{" "}
              <a href="/user/login" className="text-[#a083f2] hover:underline">
                Login here
              </a>
            </div>
          </form>
        )}

        {/* STEP 2 - VERIFY OTP */}
        {step === "otp" && (
          <form className="space-y-5" onSubmit={handleVerifyOtp}>
            <div className="bg-[#1a1828] border border-[#3e3b4a] rounded-lg p-4 mb-4">
              <p className="text-sm text-gray-300">
                OTP sent to:{" "}
                <strong className="text-white">{email}</strong>
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Check your email inbox (and spam folder)
              </p>
            </div>

            <div>
              <label className="text-sm mb-1 block font-medium">
                Enter OTP
              </label>
              <input
                type="text"
                placeholder="6-digit code"
                className="w-full bg-[#1a1828] border border-[#3e3b4a] px-4 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-[#a083f2] transition-all text-center text-2xl tracking-widest"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                maxLength={6}
                required
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#a083f2] py-3 rounded-md font-semibold hover:bg-[#8f6ee0] hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying...
                </span>
              ) : (
                "Verify OTP"
              )}
            </button>

            {/* RESEND OTP BUTTON */}
            <div className="text-center">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resendCooldown > 0 || resendLoading}
                className="text-sm text-[#a083f2] hover:underline disabled:text-gray-500 disabled:no-underline disabled:cursor-not-allowed transition-colors"
              >
                {resendLoading ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Sending...
                  </span>
                ) : resendCooldown > 0 ? (
                  `Resend OTP in ${resendCooldown}s`
                ) : (
                  "Resend OTP"
                )}
              </button>
            </div>

            <div className="text-center text-sm text-gray-400">
              <button
                type="button"
                onClick={() => {
                  setStep("identify");
                  setOtp("");
                  setErr("");
                  setMsg("");
                }}
                className="text-[#a083f2] hover:underline"
              >
                ← Back to identifier
              </button>
            </div>
          </form>
        )}

        {/* STEP 3 - RESET PASSWORD */}
        {step === "reset" && (
          <form className="space-y-5" onSubmit={handleResetPassword}>
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 mb-4">
              <p className="text-green-400 text-sm">
                ✓ OTP verified! Now set your new password.
              </p>
            </div>

            <div>
              <label className="text-sm mb-1 block font-medium">
                New Password
              </label>
              <input
                type="password"
                name="password"
                className="w-full bg-[#1a1828] border border-[#3e3b4a] px-4 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-[#a083f2] transition-all"
                placeholder="Minimum 6 characters"
                minLength={6}
                required
              />
            </div>

            <div>
              <label className="text-sm mb-1 block font-medium">
                Confirm Password
              </label>
              <input
                type="password"
                name="confirmPassword"
                className="w-full bg-[#1a1828] border border-[#3e3b4a] px-4 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-[#a083f2] transition-all"
                placeholder="Re-enter your password"
                minLength={6}
                required
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#a083f2] py-3 rounded-md font-semibold hover:bg-[#8f6ee0] hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </span>
              ) : (
                "Reset Password"
              )}
            </button>
          </form>
        )}
      </div>

      <style jsx>{`
        .bg-grid-lines {
          background-image: linear-gradient(
              to right,
              rgba(255, 255, 255, 0.05) 1px,
              transparent 1px
            ),
            linear-gradient(
              to bottom,
              rgba(255, 255, 255, 0.05) 1px,
              transparent 1px
            );
          background-size: 30px 30px;
        }
      `}</style>
    </div>
  );
}