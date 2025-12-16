// components/shared/Navbar.jsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

/**
 * Navbar — same design, dropdown fixed
 *
 * Changes:
 * - Protect navigation to public prompts / prompt DB by checking auth before routing.
 * - Profile dropdown LinkItem accepts an optional onClick (for protected nav).
 * - No other UI/design changes.
 */

export default function Navbar() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // fetch current user
  useEffect(() => {
    let cancelled = false;
    const fetchUser = async () => {
      try {
        const res = await fetch("/api/user/me", { credentials: "include", cache: "no-store" });
        if (!res.ok) {
          if (!cancelled) setUser(null);
          return;
        }
        const data = await res.json();
        if (!cancelled) setUser(data.user || null);
      } catch (err) {
        console.error("Failed to fetch user:", err);
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchUser();
    return () => {
      cancelled = true;
    };
  }, []);

  // logout handler (keeps behavior)
  const handleLogout = async () => {
    try {
      await fetch("/api/user/logout", { method: "POST", credentials: "include" });
    } catch (err) {
      console.error("Logout failed", err);
    } finally {
      window.location.href = "/";
    }
  };

  // small helper to show avatar letter
  const avatarLetter = (u) => {
    if (!u) return "";
    const name = u.username || u.name || "";
    return name ? name.charAt(0).toUpperCase() : "";
  };

  // Protected navigation helper used by buttons/links that require auth.
  // It checks /api/user/me; if OK navigates to `href`, otherwise sends to login.
  const navigateWithAuth = async (href) => {
    try {
      const res = await fetch("/api/user/me", { credentials: "include", cache: "no-store" });
      if (!res.ok) {
        router.push("/user/login");
        return;
      }
      router.push(href);
    } catch (err) {
      console.error("Auth check failed:", err);
      router.push("/user/login");
    }
  };

  return (
    <header className="bg-[#121021] text-white w-full shadow-md">
      <div className="max-w-7xl mx-auto">

        {/* MOBILE BAR */}
        <div className="sm:hidden flex items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-[#8B5CF6]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m14-6h2m-2 6h2M12 3c-1.105 0-2 .895-2 2v14c0 1.105.895 2 2 2s2-.895 2-2V5c0-1.105-.895-2-2-2zM4 9c0 1.105.895 2 2 2h12c1.105 0 2-.895 2-2s-.895-2-2-2H6c-1.105 0-2 .895-2 2zm0 6c0 1.105.895 2 2 2h12c1.105 0 2-.895 2-2s-.895-2-2-2H6c-1.105 0-2 .895-2 2z" />
            </svg>
            <span className="text-base font-semibold">Platform</span>
          </Link>

          <div className="flex items-center gap-2">
            {!loading && user ? (
              <>
                {/* Protected: Prompt DB - call navigateWithAuth */}
                <button
                  type="button"
                  onClick={() => navigateWithAuth("/public-prompts")}
                  className="px-3 py-1.5 rounded-md bg-[#8B5CF6] hover:bg-[#7D49E0] text-sm font-medium"
                >
                  Prompt DB
                </button>

                <button
                  type="button"
                  onClick={() => navigateWithAuth("/create-prompt")}
                  className="px-3 py-1.5 rounded-md bg-[#8B5CF6] hover:bg-[#7D49E0] text-sm font-medium"
                >
                  Add Prompt
                </button>

                {/* ProfileMenu (mobile instance) */}
                <ProfileMenu avatar={avatarLetter(user)} user={user} onLogout={handleLogout} navigateWithAuth={navigateWithAuth} />
              </>
            ) : (
              <>
                <Link href="/user/register" className="px-3 py-1.5 rounded-md bg-[#8B5CF6] hover:bg-[#7D49E0] text-sm font-medium">Sign Up</Link>
                <Link href="/user/login" className="px-3 py-1.5 rounded-md bg-[#24223A] hover:bg-[#312E48] text-sm font-medium">Login</Link>
              </>
            )}
          </div>
        </div>

        {/* DESKTOP / TABLET BAR */}
        <div className="hidden sm:flex items-center justify-between px-4 sm:px-8 lg:px-20 h-16">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2 text-xl font-bold">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-[#8B5CF6]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m14-6h2m-2 6h2M12 3c-1.105 0-2 .895-2 2v14c0 1.105.895 2 2 2s2-.895 2-2V5c0-1.105-.895-2-2-2zM4 9c0 1.105.895 2 2 2h12c1.105 0 2-.895 2-2s-.895-2-2-2H6c-1.105 0-2 .895-2 2zm0 6c0 1.105.895 2 2 2h12c1.105 0 2-.895 2-2s-.895-2-2-2H6c-1.105 0-2 .895-2 2z" />
              </svg>
              <span className="hidden lg:inline">Platform</span>
            </Link>

            {/* Protected link - use button to run auth-check before navigation */}
            <button
              type="button"
              onClick={() => navigateWithAuth("/public-prompts")}
              className="bg-[#8B5CF6] hover:bg-[#7D49E0] text-white font-medium py-2 px-6 rounded-md transition-colors duration-200 flex items-center gap-2"
            >
              Prompt Databases
            </button>
          </div>

          <div className="flex items-center gap-4">
            {loading ? (
              <span className="text-gray-400 text-sm">Loading...</span>
            ) : !user ? (
              <>
                <Link href="/user/register" className="bg-[#8B5CF6] hover:bg-[#7D49E0] text-white font-medium py-2 px-6 rounded-md transition-colors duration-200">Sign Up</Link>
                <Link href="/user/login" className="bg-[#24223A] hover:bg-[#312E48] text-white font-medium py-2 px-6 rounded-md transition-colors duration-200">Login</Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigateWithAuth("/create-prompt")}
                  className="bg-[#8B5CF6] hover:bg-[#7D49E0] text-white font-medium py-2 px-6 rounded-md transition-colors duration-200 flex items-center gap-2"
                >
                  <span className="text-lg">+</span> Add Prompt
                </button>

                {/* ProfileMenu (desktop instance) */}
                <ProfileMenu avatar={avatarLetter(user)} user={user} onLogout={handleLogout} navigateWithAuth={navigateWithAuth} />
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

/**
 * ProfileMenu: independent component for avatar + dropdown
 * Keeps its own ref and outside-click handling so multiple instances (mobile/desktop) work independently.
 *
 * Props:
 * - avatar
 * - user
 * - onLogout
 * - navigateWithAuth (optional) — used to protect certain links
 */
function ProfileMenu({ avatar, user, onLogout, navigateWithAuth }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function onDocClick(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function onKey(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((s) => !s);
        }}
        className="w-9 h-9 rounded-full bg-[#24223A] flex items-center justify-center text-sm font-bold"
        aria-haspopup="true"
        aria-expanded={open}
        title={user?.username || user?.name || "Profile"}
      >
        {user?.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.imageUrl} alt={user.username || user.name || "User"} className="w-9 h-9 rounded-full object-cover" />
        ) : (
          <span>{avatar}</span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-48 bg-[#1A192B] rounded-md shadow-lg z-20">
          {/* "My Prompts" is internal; no protection */}
          <LinkItem href="/myprompt" text="📚 My Prompts" />

          {/* Protected: Browse Database */}
          <LinkItem
            href="/public-prompts"
            text="🔍 Browse Database"
            onClick={(e) => {
              e.preventDefault();
              setOpen(false);
              if (navigateWithAuth) navigateWithAuth("/public-prompts");
            }}
          />

          <hr className="border-gray-700 my-2" />
          <LinkItem href="/user/profile" text="⚙️ Account" />
          <button
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-[#2A283D]"
          >
            ↩️ Logout
          </button>
        </div>
      )}
    </div>
  );
}

/* LinkItem: renders a Link by default. If onClick provided, uses button-like behavior while keeping styles identical */
const LinkItem = ({ href, text, onClick }) => {
  const baseClass = "flex items-center gap-2 px-4 py-2 text-sm text-gray-300 hover:bg-[#2A283D] hover:text-white transition-colors duration-200";
  if (onClick) {
    return (
      <a href={href} onClick={onClick} className={baseClass}>
        {text}
      </a>
    );
  }
  return (
    <Link href={href} className={baseClass}>
      {text}
    </Link>
  );
};
