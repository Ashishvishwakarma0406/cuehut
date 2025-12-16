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

  // show loader while auth check runs to avoid flicker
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
    } catch (e) {
      console.error("Send OTP error:", e);
      setErr("An unexpected error occurred.");
    } finally {
      setLoading(false);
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

    setLoading(true);
    try {
      const res = await fetch("/api/user/forgot/reset_password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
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
          <p className="text-sm text-gray-400">Checking authentication…</p>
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

        {err && <p className="text-red-400 text-sm mb-3">{err}</p>}
        {msg && <p className="text-green-400 text-sm mb-3">{msg}</p>}

        {/* STEP 1 */}
        {step === "identify" && (
          <form className="space-y-5" onSubmit={handleSendOtp}>
            <div>
              <label className="text-sm mb-1 block">Username or Email</label>
              <input
                type="text"
                className="w-full bg-[#1a1828] border border-[#3e3b4a] px-4 py-2 rounded-md"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>

            <button
              className="w-full bg-[#a083f2] py-3 rounded-md font-semibold hover:scale-105 transition"
              disabled={loading}
            >
              {loading ? "Checking..." : "Send OTP"}
            </button>
          </form>
        )}

        {/* STEP 2 */}
        {step === "otp" && (
          <form className="space-y-5" onSubmit={handleVerifyOtp}>
            <p className="text-sm text-gray-300">
              OTP sent to <strong>{email}</strong>
            </p>

            <input
              type="text"
              placeholder="Enter OTP"
              className="w-full bg-[#1a1828] border border-[#3e3b4a] px-4 py-2 rounded-md"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
            />

            <button
              className="w-full bg-[#a083f2] py-3 rounded-md font-semibold hover:scale-105 transition"
              disabled={loading}
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </button>
          </form>
        )}

        {/* STEP 3 */}
        {step === "reset" && (
          <form className="space-y-5" onSubmit={handleResetPassword}>
            <div>
              <label className="text-sm mb-1 block">New Password</label>
              <input
                type="password"
                name="password"
                className="w-full bg-[#1a1828] border border-[#3e3b4a] px-4 py-2 rounded-md"
                required
              />
            </div>

            <div>
              <label className="text-sm mb-1 block">Confirm Password</label>
              <input
                type="password"
                name="confirmPassword"
                className="w-full bg-[#1a1828] border border-[#3e3b4a] px-4 py-2 rounded-md"
                required
              />
            </div>

            <button
              className="w-full bg-[#a083f2] py-3 rounded-md font-semibold hover:scale-105 transition"
              disabled={loading}
            >
              {loading ? "Saving..." : "Reset Password"}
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
