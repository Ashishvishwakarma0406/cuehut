"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Loader2,
  AlertTriangle,
  CheckCircle,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { fetchAuthStatus } from "@/lib/cachedApi";
import ChangePasswordModal from "@/components/ChangePasswordModal";

export default function EditProfilePage() {
  const [form, setForm] = useState({ name: "", username: "", password: "" });
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  const router = useRouter();

  // -----------------------------
  // AUTH CHECK (SAME AS /myprompt)
  // -----------------------------
  useEffect(() => {
    let cancelled = false;

    const verify = async () => {
      try {
        // 1. Cached auth check
        const isAuthenticated = await fetchAuthStatus();

        if (!cancelled && isAuthenticated === false) {
          router.replace("/user/login");
          return;
        }

        // 2. Server-verified user fetch
        const res = await fetch("/api/user/me", {
          credentials: "include",
          cache: "no-store",
        });

        if (!res.ok) {
          router.replace("/user/login");
          return;
        }

        const data = await res.json();

        if (!cancelled && data?.user) {
          setUser(data.user);
          setForm({
            name: data.user.name || "",
            username: data.user.username || "",
            password: "",
          });
        }
      } catch (err) {
        console.error("Profile auth check failed:", err);
        if (!cancelled) router.replace("/user/login");
      } finally {
        if (!cancelled) setIsAuthLoading(false);
      }
    };

    verify();

    return () => {
      cancelled = true;
    };
  }, [router]);


  const handleChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  };

  const validateUsername = (u) => {
    // allow letters, numbers, underscores, hyphens, length 2-32
    return /^[a-zA-Z0-9_-]{2,32}$/.test(u);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setSuccess("");

    // basic client validation
    if (!form.name?.trim()) {
      setError("Name cannot be empty.");
      setIsLoading(false);
      return;
    }
    if (!form.username?.trim()) {
      setError("Username cannot be empty.");
      setIsLoading(false);
      return;
    }
    if (!validateUsername(form.username)) {
      setError(
        "Username must be 2-32 characters and contain only letters, numbers, underscores or hyphens."
      );
      setIsLoading(false);
      return;
    }
    if (!form.password) {
      setError("Please enter your password to confirm changes.");
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/user/update-profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          password: form.password,
          name: form.name,
          username: form.username,
        }),
      });

      const result = await res.json().catch(() => ({}));

      if (res.ok) {
        setSuccess(result.message || "Profile updated successfully!");
        setForm((p) => ({ ...p, password: "" }));
        // Update local state with returned user (if provided)
        if (result.user) {
          setUser((prev) => ({ ...prev, ...result.user }));
        }
      } else if (res.status === 409) {
        // username taken
        setError(result.error || "Username already taken. Please choose another.");
      } else if (res.status === 401) {
        setError(result.error || "Invalid password. Please try again.");
      } else {
        setError(result.error || "Failed to update profile.");
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex justify-center items-center p-6">
        <Loader2 className="w-12 h-12 text-orange-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col items-center px-4 sm:px-6 py-10">
      <div className="w-full max-w-3xl">
        <div className="mx-auto bg-white dark:bg-gray-800 p-6 sm:p-8 md:p-10 rounded-2xl shadow-lg">
          <div className="text-center mb-6 sm:mb-8">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-gray-100">
              Edit Your Profile
            </h2>
            <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400">
              Keep your information up to date.
            </p>
          </div>

          {error && (
            <div className="mb-4">
              <p className="bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-300 p-3 rounded-lg text-sm flex items-center gap-2">
                <AlertTriangle size={18} /> <span>{error}</span>
              </p>
            </div>
          )}
          {success && (
            <div className="mb-4">
              <p className="bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-300 p-3 rounded-lg text-sm flex items-center gap-2">
                <CheckCircle size={18} /> <span>{success}</span>
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email (read-only) */}
            <div className="relative">
              <Mail
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
                aria-hidden
              />
              <input
                type="email"
                value={user?.email || ""}
                className="pl-10 text-gray-500 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 p-3 rounded-lg w-full text-sm sm:text-base"
                disabled
                aria-label="Your email"
              />
            </div>

            {/* Responsive grid: username + name side-by-side on md+ */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Username */}
              <div className="relative">
                <User
                  className="absolute left-3 top-6 -translate-y-1/2 text-gray-400"
                  size={18}
                  aria-hidden
                />
                <input
                  name="username"
                  value={form.username}
                  placeholder="username"
                  className="pl-10 text-black dark:text-white bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 p-3 rounded-lg w-full text-sm sm:text-base focus:ring-2 focus:ring-orange-500"
                  onChange={handleChange}
                  required
                  aria-label="Username"
                />
                <p className="text-xs text-gray-400 mt-2">
                  Allowed: letters, numbers, underscores, hyphens. 2–32 chars.
                </p>
              </div>

              {/* Name */}
              <div className="relative">
                <User
                  className="absolute left-3 top-6 -translate-y-1/2 text-gray-400"
                  size={18}
                  aria-hidden
                />
                <input
                  name="name"
                  value={form.name}
                  placeholder="Your Full Name"
                  className="pl-10 text-black dark:text-white bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 p-3 rounded-lg w-full text-sm sm:text-base focus:ring-2 focus:ring-orange-500"
                  onChange={handleChange}
                  required
                  aria-label="Full name"
                />
              </div>
            </div>

            {/* Password (full width) */}
            <div className="relative">
              <Lock
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
                aria-hidden
              />
              <input
                name="password"
                type="password"
                value={form.password}
                placeholder="Enter password to confirm changes"
                className="pl-10 text-black dark:text-white bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 p-3 rounded-lg w-full text-sm sm:text-base focus:ring-2 focus:ring-orange-500"
                onChange={handleChange}
                required
                aria-label="Current password"
              />
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#8B5CF6] hover:bg-[#7D49E0] text-white font-bold px-4 py-3 rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed text-sm sm:text-base"
                aria-disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="animate-spin" size={16} /> <span>Saving...</span>
                  </>
                ) : (
                  "Save Changes"
                )}
              </button>
            </div>
          </form>

          {/* Security Section */}
          <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-3 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-purple-500" />
              Security
            </h3>
            <button
              type="button"
              onClick={() => setShowPasswordModal(true)}
              className="inline-flex items-center gap-2 text-sm text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300 font-medium hover:underline transition-colors"
            >
              <Lock className="w-4 h-4" />
              Change Password
            </button>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              Update your password or create one if you signed up with OAuth.
            </p>
          </div>
        </div>
      </div>

      {/* Change Password Modal */}
      <ChangePasswordModal
        open={showPasswordModal}
        user={user}
        onClose={() => setShowPasswordModal(false)}
      />
    </div>
  );
}
