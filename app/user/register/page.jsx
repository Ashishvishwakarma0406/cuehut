
// app/user/register/page.jsx
"use client";

import React, { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FaGoogle } from "react-icons/fa";
import { Loader2 } from "lucide-react";

/**
 * Stable InputField — defined outside parent and memoized.
 * Keeps focus stable and avoids re-creating the component each render.
 */
const InputField = React.memo(function InputField({
  id,
  label,
  value,
  setValue,
  type = "text",
  placeholder = "",
  helperText,
  autoComplete,
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-white mb-1">
        {label}
      </label>

      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        required
        autoComplete={autoComplete}
        className="w-full px-4 py-2 rounded-md bg-[#1a1828] border border-[#3e3b4a] 
                   text-white focus:outline-none focus:ring-2 focus:ring-[#a083f2] transition"
        placeholder={placeholder}
      />

      {helperText && <p className="mt-1 text-xs text-gray-500">{helperText}</p>}
    </div>
  );
});

const AccountCreationForm = () => {
  const [step, setStep] = useState("form");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // auth-check state
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const router = useRouter();

  // Use useCallback wrappers for setter functions passed down so props are stable
  const setNameCb = useCallback((v) => setName(v), []);
  const setUsernameCb = useCallback((v) => setUsername(v), []);
  const setEmailCb = useCallback((v) => setEmail(v), []);
  const setPasswordCb = useCallback((v) => setPassword(v), []);
  const setConfirmPasswordCb = useCallback((v) => setConfirmPassword(v), []);
  const setOtpCb = useCallback((v) => setOtp(v), []);

  // AUTH CHECK: if user is logged in redirect to home immediately.
  useEffect(() => {
    let cancelled = false;

    const check = async () => {
      try {
        const res = await fetch("/api/user/me", {
          credentials: "include",
          cache: "no-store",
        });

        if (cancelled) return;

        if (res.ok) {
          // user is logged in -> redirect to home
          router.replace("/");
        } else {
          // not logged in -> show register form
          setIsCheckingAuth(false);
        }
      } catch (err) {
        // network error or other -> allow showing the page
        if (!cancelled) setIsCheckingAuth(false);
      }
    };

    check();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");

    if (!name || !email || !username || !password || !confirmPassword) {
      return setError("All fields are required.");
    }

    // Username must be 2-32 chars and only letters, numbers, underscores and hyphens
    if (!/^[a-zA-Z0-9_-]{2,32}$/.test(username)) {
      return setError("Allowed: letters, numbers, underscores, hyphens. 2–32 chars.");
    }

    if (password !== confirmPassword) {
      return setError("Passwords do not match.");
    }

    if (password.length < 6) {
      return setError("Password must be at least 6 characters long.");
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/user/send_register_otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, username, name, password }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMsg(`OTP sent to ${email}`);
        setStep("otp");
      } else {
        setError(data.error || "Failed to send OTP. Please try again.");
      }
    } catch (err) {
      console.error("Send OTP error:", err);
      setError("An unexpected error occurred. Please check your connection.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");

    if (!otp) return setError("Please enter the OTP.");

    setIsLoading(true);

    try {
      const res = await fetch("/api/user/verify_register_otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp, name, username, password }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setMsg("Registration successful! Redirecting...");
        window.location.href = "/";
      } else {
        setError(data.error || "Invalid OTP. Please try again.");
      }
    } catch (err) {
      console.error("Verify OTP error:", err);
      setError("An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const renderForm = () => (
    <form className="space-y-6" onSubmit={handleSendOtp}>
      <InputField
        id="fullName"
        label="Full Name"
        value={name}
        setValue={setNameCb}
        autoComplete="name"
        placeholder=""
      />

      <InputField
        id="username"
        label="Username"
        value={username}
        setValue={setUsernameCb}
        helperText="Allowed: letters, numbers, underscores, hyphens. 2–32 chars."
        autoComplete="username"
        placeholder=""
      />

      <InputField
        id="email"
        label="Email"
        type="email"
        value={email}
        setValue={setEmailCb}
        autoComplete="email"
        placeholder=""
      />

      <InputField
        id="password"
        label="Password"
        type="password"
        value={password}
        setValue={setPasswordCb}
        helperText="Minimum 6 characters"
        autoComplete="new-password"
        placeholder=""
      />

      <InputField
        id="confirmPassword"
        label="Confirm Password"
        type="password"
        value={confirmPassword}
        setValue={setConfirmPasswordCb}
        autoComplete="new-password"
        placeholder=""
      />

      <button
        type="submit"
        disabled={isLoading}
        className="w-full py-3 font-semibold text-lg bg-[#a083f2] text-white rounded-md
                   transition-transform hover:scale-105 disabled:opacity-50"
      >
        {isLoading ? "Sending OTP..." : "Create Account"}
      </button>

      {/* divider */}
      <div className="my-6 flex items-center gap-3">
        <hr className="flex-grow border-t border-[#3e3b4a]" />
        <span className="text-xs text-gray-400">or</span>
        <hr className="flex-grow border-t border-[#3e3b4a]" />
      </div>

      <button
        type="button"
        disabled={isLoading}
        onClick={() => {
          // Start Google OAuth login/registration
          try {
            // Redirect to backend OAuth route
            window.location.href = "/api/auth/";
          } catch {
            /* silently ignore */
          }
        }}
        className="w-full py-3 font-semibold text-lg bg-[#a083f2] text-white 
               rounded-md flex items-center justify-center gap-3 
               hover:scale-105 transition-transform disabled:opacity-50"
        aria-label="Continue with Google"
      >
        <FaGoogle className="w-5 h-5" />
        <span>Sign Up with Google</span>
      </button>

      <div className="text-center text-sm text-gray-400">
        Already have an account?{" "}
        <a href="/user/login" className="text-[#a083f2] hover:underline">
          Login here
        </a>
      </div>
    </form>
  );

  const renderOtp = () => (
    <form className="space-y-6" onSubmit={handleVerifyOtp}>
      <div className="text-center mb-2">
        <p className="text-sm text-gray-400">An OTP has been sent to your email.</p>
        {msg && <p className="text-sm font-bold text-white mt-1">{msg}</p>}
      </div>

      <InputField
        id="otp"
        label="Enter OTP"
        value={otp}
        setValue={setOtpCb}
        autoComplete="one-time-code"
      />

      <button
        type="submit"
        disabled={isLoading}
        className="w-full py-3 font-semibold text-lg bg-[#a083f2] text-white rounded-md
                   transition-transform hover:scale-105 disabled:opacity-50"
      >
        {isLoading ? "Verifying..." : "Verify OTP"}
      </button>
    </form>
  );

  // While auth check is running show a minimal loader to avoid flicker
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#110e19] text-white flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-lines opacity-20 pointer-events-none"></div>
        <div className="relative z-10">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-[#a083f2]" />
            <p className="text-sm text-gray-400">Checking authentication…</p>
          </div>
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
    <div className="min-h-screen bg-[#110e19] text-white flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-grid-lines opacity-20 pointer-events-none"></div>

      <div className="relative z-10 w-full max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10 px-2">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#a083f2] mb-2">Join Platform</h1>
          <p className="text-gray-400 text-sm sm:text-base max-w-xl mx-auto">
            Join our thriving community! Share your prompts, discover new ones, and help build the
            ultimate AI prompt database.
          </p>
        </div>

        {/* Card */}
        <div className="bg-[#2a273b] rounded-lg shadow-lg p-6 sm:p-10 max-w-md mx-auto">
          <h2 className="text-2xl font-bold text-center mb-6">Create Your Account</h2>

          {error && <p className="text-red-400 text-sm mb-4">{error}</p>}
          {msg && step === "form" && <p className="text-green-400 text-sm mb-4">{msg}</p>}

          {step === "form" ? renderForm() : renderOtp()}
        </div>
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
};

export default AccountCreationForm;
