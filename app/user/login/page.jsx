// app/user/login/page.jsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FaGoogle } from "react-icons/fa";

const LoginForm = () => {
  const router = useRouter();
  const [form, setForm] = useState({ usernameEmail: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [checkingAuth, setCheckingAuth] = useState(true);

  const firstInputRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch("/api/user/me", {
          credentials: "include",
          cache: "no-store",
        });

        if (cancelled) return;

        // If logged in, redirect away to home (do not show login page)
        if (res.ok) {
          router.replace("/");
          return;
        }
      } catch (err) {
        // network error or not logged in — continue to show login
        console.error("Auth check failed:", err);
      } finally {
        if (!cancelled) setCheckingAuth(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    // autofocus the first field for better UX on desktop & mobile
    // only when auth check completed
    if (!checkingAuth) {
      try {
        firstInputRef.current?.focus();
      } catch { }
    }
  }, [checkingAuth]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.id]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/user/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(form),
      });

      // Ensure JSON before parsing
      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await res.text();
        console.error("Non-JSON response:", text);
        throw new Error("Server returned an invalid response. Please try again.");
      }

      const data = await res.json();

      if (!res.ok) {
        // Backend returns error: { code, message }
        // Sometimes legacy backends return error: "String"
        let msg = "Login failed";
        if (typeof data.error === 'string') {
          msg = data.error;
        } else if (data?.error?.message) {
          msg = data.error.message;
        }
        throw new Error(msg);
      }

      if (data.user) {
        try {
          localStorage.setItem("user", JSON.stringify(data.user));
        } catch {
          // ignore localStorage errors (e.g., storage disabled)
        }
      }

      // redirect to home (wrapped with try/catch)
      try {
        window.location.href = "/";
      } catch {
        // fallback: do nothing
      }
    } catch (err) {
      console.error("Login error:", err);
      setError(err.message || "An error occurred during login. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // While we are checking auth, render a minimal loader to avoid flicker.
  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#110e19] text-white flex items-center justify-center py-10 px-4">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-t-transparent border-white/40 mb-4" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#110e19] text-white flex items-center justify-center py-10 px-4">
      {/* subtle grid background */}
      <div className="absolute inset-0 z-0 bg-grid-lines opacity-10 pointer-events-none" />

      {/* container */}
      <div className="relative z-10 w-full max-w-3xl mx-auto">
        <div className="text-center mb-8 px-2 sm:px-0">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2 text-[#a083f2]">
            The Ultimate AI Prompt Database
          </h1>
          <p className="text-gray-400 mx-auto max-w-2xl text-sm sm:text-base">
            We’re glad you’re here! Please log in to continue exploring our
            comprehensive database of prompts and to show love to other prompt
            creators by upvoting the ones you love and use!
          </p>
        </div>

        {/* Card */}
        <div className="mx-auto bg-[#2a273b] rounded-lg shadow-lg max-w-md w-full p-6 sm:p-10">
          <h2 className="text-2xl font-bold text-center mb-6">Login</h2>

          {error && (
            <div
              role="alert"
              aria-live="assertive"
              className="mb-4 text-red-400 text-sm bg-red-900/10 border border-red-800/20 rounded-md p-3"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" aria-disabled={loading}>
            <div>
              <label
                htmlFor="usernameEmail"
                className="block text-sm font-medium text-white mb-1"
              >
                Username or Email
              </label>
              <input
                id="usernameEmail"
                name="usernameEmail"
                type="text"
                ref={firstInputRef}
                value={form.usernameEmail}
                onChange={handleChange}
                autoComplete="username"
                required
                className="w-full px-4 py-2 rounded-md bg-[#1a1828] border border-[#3e3b4a] text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#a083f2]"
                placeholder="Enter username or email"
                aria-label="Username or Email"
                disabled={loading}
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-white mb-1"
              >
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                autoComplete="current-password"
                required
                className="w-full px-4 py-2 rounded-md bg-[#1a1828] border border-[#3e3b4a] text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#a083f2]"
                placeholder="Enter your password"
                aria-label="Password"
                disabled={loading}
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <a
                href="/user/forgot-password"
                className="text-sm font-medium text-[#a083f2] hover:underline self-start"
              >
                Forgot password?
              </a>

              <button
                type="submit"
                disabled={loading}
                className="ml-0 sm:ml-auto inline-flex items-center justify-center py-2 px-6 font-semibold text-lg bg-[#a083f2] text-white rounded-md transition-transform hover:scale-105 disabled:opacity-60 disabled:cursor-not-allowed"
                aria-disabled={loading}
              >
                {loading ? "Logging in..." : "Login"}
              </button>
            </div>
          </form>

          {/* divider */}
          <div className="my-6 flex items-center gap-3">
            <hr className="flex-grow border-t border-[#3e3b4a]" />
            <span className="text-xs text-gray-400">or</span>
            <hr className="flex-grow border-t border-[#3e3b4a]" />
          </div>

          <button
            type="button"
            onClick={() => {
              try {
                window.location.href = "/api/oauth/google";
              } catch {
                /* fallback noop */
              }
            }}
            className="w-full py-3 font-semibold text-lg bg-[#a083f2] text-white rounded-md flex items-center justify-center gap-3 hover:scale-105 transition-transform"
            aria-label="Continue with Google"
            disabled={loading}
          >
            <FaGoogle className="w-5 h-5" />
            <span>Continue with Google</span>
          </button>
        </div>
      </div>

      {/* Inline CSS kept as before for grid background */}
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

        /* small accessibility / focus visible improvement */
        input:focus {
          outline: none;
        }
      `}</style>
    </div>
  );
};

export default LoginForm;
