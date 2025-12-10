// components/shared/Footer.jsx
"use client";

import React from "react";
import Link from "next/link";


import { FaTwitter, FaYoutube, FaLinkedinIn } from "react-icons/fa";

export default function Footer() {
    return (
        <footer className="bg-[#1a1828] text-white py-12 px-6 sm:px-12">
            <div className="max-w-7xl mx-auto">
                {/* Main content grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-10 md:gap-12">
                    {/* Company Info (spans two columns on md+) */}
                    <div className="md:col-span-2 space-y-4">
                        <div className="flex items-center gap-3">
                            <Link href="/" className="flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-[#8B5CF6]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m14-6h2m-2 6h2M12 3c-1.105 0-2 .895-2 2v14c0 1.105.895 2 2 2s2-.895 2-2V5c0-1.105-.895-2-2-2zM4 9c0 1.105.895 2 2 2h12c1.105 0 2-.895 2-2s-.895-2-2-2H6c-1.105 0-2 .895-2 2zm0 6c0 1.105.895 2 2 2h12c1.105 0 2-.895 2-2s-.895-2-2-2H6c-1.105 0-2 .895-2 2z" />
                                </svg>
                                <span className="text-base font-semibold">Platform</span>
                            </Link>
                        </div>

                        <div className="text-sm text-gray-400 max-w-xl">
                            <p>
                                The world's largest open-source library of prompts, GPTs, and AI tools. Created by and
                                for the prompt engineering community.
                            </p>
                        </div>

                        <div className="flex items-center gap-3">
                            <a
                                href="#"
                                aria-label="Twitter"
                                className="p-2 bg-[#2a273b] rounded-full text-gray-400 hover:text-white transition-colors duration-200"
                                rel="noopener noreferrer"
                            >
                                <FaTwitter className="w-4 h-4" />
                            </a>

                            <a
                                href="#"
                                aria-label="YouTube"
                                className="p-2 bg-[#2a273b] rounded-full text-gray-400 hover:text-white transition-colors duration-200"
                                rel="noopener noreferrer"
                            >
                                <FaYoutube className="w-4 h-4" />
                            </a>

                            <a
                                href="#"
                                aria-label="LinkedIn"
                                className="p-2 bg-[#2a273b] rounded-full text-gray-400 hover:text-white transition-colors duration-200"
                                rel="noopener noreferrer"
                            >
                                <FaLinkedinIn className="w-4 h-4" />
                            </a>
                        </div>
                    </div>

                    {/* Platform Links */}
                    <div>
                        <h3 className="text-lg font-bold mb-4">Platform</h3>
                        <ul className="space-y-2 text-sm text-gray-400">
                            <li>
                                <a href="#" className="hover:text-white">
                                    Prompt Database
                                </a>
                            </li>
                            <li>
                                <a href="#" className="hover:text-white">
                                    GPTs
                                </a>
                            </li>
                            <li>
                                <a href="#" className="hover:text-white">
                                    Image Prompts
                                </a>
                            </li>
                            <li>
                                <a href="#" className="hover:text-white">
                                    AI Toolbox
                                </a>
                            </li>
                        </ul>
                    </div>

                    {/* Community Links */}
                    <div>
                        <h3 className="text-lg font-bold mb-4">Community</h3>
                        <ul className="space-y-2 text-sm text-gray-400">
                            <li>
                                <a href="#" className="hover:text-white">
                                    Submit Content
                                </a>
                            </li>
                            <li>
                                <a href="#" className="hover:text-white">
                                    Leaderboard
                                </a>
                            </li>
                            <li>
                                <a href="#" className="hover:text-white">
                                    Telegram Group
                                </a>
                            </li>
                            <li>
                                <a href="#" className="hover:text-white">
                                    Blog
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>

                <hr className="border-t border-[#3e3b4a] my-8" />

                {/* Copyright and Legal Links */}
                <div className="flex flex-col sm:flex-row justify-between items-center text-xs text-gray-500 gap-3">
                    <span className="whitespace-nowrap">© 2025 The Prompt Index. All rights reserved.</span>

                    <div className="flex flex-wrap gap-4 justify-center sm:justify-end">
                        <a href="/legal" className="hover:text-white">
                            Privacy Policy
                        </a>
                        <a href="/legal" className="hover:text-white">
                            Terms of Service
                        </a>
                        <a href="/legal" className="hover:text-white">
                            Cookie Preferences
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
