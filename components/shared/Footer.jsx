// components/shared/Footer.jsx
"use client";

import React from "react";
import Link from "next/link";
import { FaFacebook, FaYoutube, FaInstagram, } from "react-icons/fa";

export default function Footer() {
    const currentYear = new Date().getFullYear();

    return (
        <footer
            className="border-t border-white/10 bg-[#1a1828] px-6 py-12 text-white sm:px-12"
            role="contentinfo"
        >
            <div className="mx-auto max-w-7xl">
                {/* ================= TOP ROW ================= */}
                <div className="flex flex-col items-center gap-8 md:flex-row md:justify-between md:gap-12">
                    {/* ---------- BRAND ---------- */}
                    <div className="max-w-xl space-y-4 text-center md:text-left">
                        <Link
                            href="/"
                            aria-label="Cuehut homepage"
                            className="group inline-flex items-center justify-center gap-2 md:justify-start"
                        >
                            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/10 transition-colors group-hover:bg-indigo-500/20">
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    className="h-6 w-6 text-indigo-400"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={2}
                                    aria-hidden="true"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m14-6h2m-2 6h2M12 3c-1.105 0-2 .895-2 2v14c0 1.105.895 2 2 2s2-.895 2-2V5c0-1.105-.895-2-2-2zM4 9c0 1.105.895 2 2 2h12c1.105 0 2-.895 2-2s-.895-2-2-2H6c-1.105 0-2 .895-2 2zm0 6c0 1.105.895 2 2 2h12c1.105 0 2-.895 2-2s-.895-2-2-2H6c-1.105 0-2 .895-2 2z"
                                    />
                                </svg>
                            </span>
                            <span className="text-xl font-bold tracking-tight">
                                Cuehut
                            </span>
                        </Link>

                        <p className="text-sm leading-relaxed text-slate-400">
                            The authenticated prompt management and discovery platform.
                            Built for power users to organize and navigate the evolving AI landscape.
                        </p>
                    </div>

                    {/* ---------- SOCIAL LINKS ---------- */}
                    <nav
                        aria-label="Social media links"
                        className="flex items-center gap-4"
                    >
                        {[
                            {
                                href: "https://www.facebook.com/",
                                label: "Facebook",
                                Icon: FaFacebook,
                            },
                            {
                                href: "https://youtube.com/",
                                label: "YouTube",
                                Icon: FaYoutube,
                            },
                            {
                                href: "https://www.instagram.com/cuehutofficial/",
                                label: "Instagram",
                                Icon: FaInstagram,
                            },
                        ].map(({ href, label, Icon }) => (
                            <a
                                key={label}
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={label}
                                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#2a273b] text-slate-400 transition-all duration-300 hover:bg-indigo-500 hover:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                                <Icon className="h-5 w-5" aria-hidden="true" />
                            </a>
                        ))}
                    </nav>
                </div>

                {/* ================= DIVIDER ================= */}
                <hr className="my-8 border-white/10" />

                {/* ================= BOTTOM BAR ================= */}
                <div className="flex flex-col items-center gap-4 text-xs text-slate-500 sm:flex-row sm:justify-between">
                    <span>
                        © {currentYear} Cuehut. All rights reserved.
                    </span>

                    <nav
                        aria-label="Footer legal links"
                        className="flex gap-6"
                    >
                        <Link
                            href="/legal#cookie-policy"
                            className="transition-colors hover:text-indigo-400"
                        >
                            Cookie Policy
                        </Link>
                        <Link
                            href="/legal#privacy"
                            className="transition-colors hover:text-indigo-400"
                        >
                            Privacy Policy
                        </Link>
                        <Link
                            href="/legal#terms"
                            className="transition-colors hover:text-indigo-400"
                        >
                            Terms of Service
                        </Link>
                        <Link
                            href="/#about-hero"
                            className="transition-colors hover:text-indigo-400"
                        >
                            About Us
                        </Link>
                    </nav>
                </div>
            </div>
        </footer>
    );
}
