// components/AboutSection.jsx
import React from "react";
import {
    Globe,
    User,
    ExternalLink,
    Heart,
    Database,
    Users,
    Lock,
    Sparkles,
    Code,
    Layers,
} from "lucide-react";

export default function AboutPage() {
    return (
        <main className="min-h-screen overflow-x-hidden bg-[#110e19] font-sans text-slate-300 selection:bg-indigo-500/30">
            {/* ================= HERO ================= */}
            <header className="relative border-b border-white/5">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full bg-indigo-500/5 blur-3xl opacity-20"
                />
                <div className="relative z-10 mx-auto max-w-4xl px-6 py-10 text-center sm:py-24 lg:py-28">
                    <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1">
                        <Sparkles size={14} aria-hidden="true" className="text-indigo-400" />
                        <span className="text-xs font-medium uppercase tracking-wide text-indigo-200">
                            Est. 2025
                        </span>
                    </div>

                    <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-6xl">
                        We organize the{" "}
                        <span className="bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
                            AI revolution
                        </span>
                        .
                    </h1>
                </div>
            </header>

            {/* ================= CONTENT + PROMPT CARD ================= */}
            <section className="mx-auto max-w-5xl px-6 py-16 sm:py-20 lg:py-24">
                <div className="grid grid-cols-1 gap-16 lg:grid-cols-10">
                    {/* ================= LEFT SIDE ================= */}
                    <aside id="about-hero" className="lg:col-span-4 lg:sticky lg:top-24 self-start">
                        <article className="mx-auto max-w-sm overflow-hidden rounded-2xl border border-[#2a273b] bg-[#1a1828]">
                            {/* Image */}
                            <div className="relative">
                                <img
                                    src="/images/Demoimage.jpg"
                                    alt="Prompt preview"
                                    className="h-56 w-full object-cover"
                                />
                                <span className="absolute left-4 top-4 flex items-center gap-1 rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold">
                                    <Globe className="h-3 w-3" />
                                    Public
                                </span>
                            </div>

                            {/* Contents */}
                            <div className="flex flex-col p-5">
                                <span className="mb-2 w-fit rounded-full bg-[#24223A] px-3 py-1 text-xs font-bold text-[#8B5CF6]">
                                    Social Media
                                </span>

                                <h3 className="mb-2 truncate text-lg font-semibold text-white">
                                    Mooday Black & White studio portrait
                                </h3>

                                <p className="mb-4 line-clamp-2 text-sm text-gray-400">
                                    Use the model to create a black-and-white studio photo, featuring a
                                    young man sitting casually on a metal folding chair with his legs crossed.
                                </p>

                                <div className="mb-5 flex items-center gap-2">
                                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#24223A]">
                                        <User className="h-4 w-4 text-[#8B5CF6]" />
                                    </span>
                                    <span className="text-sm text-gray-300">
                                        Cuehut
                                    </span>
                                </div>

                                <div className="mt-auto flex items-center justify-between border-t border-[#2a273b] pt-4">
                                    <button className="flex items-center gap-2 rounded-lg border border-[#3e3b4a] px-4 py-2 text-sm hover:border-[#8B5CF6]">
                                        <ExternalLink className="h-4 w-4" />
                                        Share
                                    </button>


                                    <button className="flex items-center gap-2 rounded-lg border border-[#3e3b4a] px-4 py-2 text-sm hover:border-[#8B5CF6]">
                                        <ExternalLink className="h-4 w-4" />
                                        Details
                                    </button>

                                    <div className="flex items-center gap-1 text-sm text-gray-300">
                                        <Heart className="h-4 w-4 text-pink-500" />
                                        128
                                    </div>
                                </div>
                            </div>
                        </article>
                    </aside>




                    {/* ================= RIGHT SIDE ================= */}
                    <div className="lg:col-span-6 flex flex-col gap-20">
                        {/* ---------- WHO WE ARE ---------- */}
                        <section>
                            <h2 className="mb-6 flex items-center gap-3 text-xl font-semibold text-white sm:text-2xl">
                                <Users size={24} aria-hidden="true" className="text-indigo-400" />
                                About Us
                            </h2>

                            <div className="prose prose-invert prose-lg max-w-xl text-slate-400">
                                <p>
                                    <strong>Cuehut</strong> is a platform created to help developers and AI enthusiasts manage and organize prompts in a
                                    structured and reliable way. well-designed prompts play a key role in getting accurate and meaningful results from AI tools.
                                </p>
                                <p>
                                    Our platform offers a secure, searchable prompt library where users can save, refine, and discover prompts with features
                                    such as version history, privacy controls, and media support.
                                </p>
                            </div>
                        </section>

                        {/* ---------- CORE PILLARS ---------- */}
                        <section aria-labelledby="core-pillars">
                            <h2 id="core-pillars" className="sr-only">
                                Core pillars
                            </h2>

                            <div className="max-w-xl">
                                <div className="grid gap-6 sm:grid-cols-2">
                                    <article className="rounded-2xl border border-white/5 bg-white/[0.02] p-6 transition-colors hover:bg-white/[0.04]">
                                        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10">
                                            <Database
                                                size={24}
                                                aria-hidden="true"
                                                className="text-indigo-400"
                                            />
                                        </div>
                                        <h3 className="mb-2 text-lg font-semibold text-white">
                                            Structured Library
                                        </h3>
                                        <p className="text-sm leading-relaxed text-slate-400">
                                            PostgreSQL-backed storage ensures prompts are indexed,
                                            searchable, and always retrievable.
                                        </p>
                                    </article>
                                </div>
                            </div>
                        </section>
                    </div>

                    {/* ================= RIGHT SIDE ================= */}

                </div>
            </section>

            {/* ================= TECHNOLOGY ================= */}
            <section className="mx-auto max-w-5xl px-6 pb-24">
                <div className="rounded-3xl border border-white/5 bg-gradient-to-br from-[#161221] to-[#110e19] p-8 sm:p-10 lg:p-12">
                    <div className="flex flex-col gap-12 lg:flex-row">
                        <div className="lg:w-1/3">
                            <div className="mb-4 inline-flex items-center gap-2 text-indigo-400">
                                <Code size={20} aria-hidden="true" />
                                <span className="text-xs font-semibold uppercase tracking-wider">
                                    Our Technology
                                </span>
                            </div>

                            <h2 className="mb-4 text-2xl font-bold text-white sm:text-3xl">
                                Built on Modern Fundamentals
                            </h2>
                            <p className="text-slate-400 leading-relaxed">
                                Cuehut is engineered with performance, security, and scalability
                                as first-class concerns.
                            </p>
                        </div>

                        <div className="grid gap-8 sm:grid-cols-2 lg:w-2/3">
                            <div>
                                <h3 className="mb-2 flex items-center gap-2 font-medium text-white">
                                    <Lock size={16} aria-hidden="true" className="text-emerald-400" />
                                    Secure Authentication
                                </h3>
                                <p className="text-sm text-slate-500">
                                    JWT-based sessions with OTP-backed email verification protect
                                    account integrity.
                                </p>
                            </div>

                            <div>
                                <h3 className="mb-2 flex items-center gap-2 font-medium text-white">
                                    <Layers size={16} aria-hidden="true" className="text-blue-400" />
                                    Next.js App Router
                                </h3>
                                <p className="text-sm text-slate-500">
                                    Server rendering and modern routing ensure speed and SEO.
                                </p>
                            </div>

                            <div>
                                <h3 className="mb-2 flex items-center gap-2 font-medium text-white">
                                    <Database
                                        size={16}
                                        aria-hidden="true"
                                        className="text-purple-400"
                                    />
                                    Data Integrity
                                </h3>
                                <p className="text-sm text-slate-500">
                                    High-availability PostgreSQL with CDN-delivered media assets.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ================= CTA ================= */}
            <footer className="px-6 py-4 text-center">
                <h3 className="mb-4 font-medium text-white">
                    Have questions about our platform?
                </h3>
                <p className="mb-6 text-slate-500">
                    We are committed to a transparent and secure experience.
                </p>
                <a
                    href="mailto:cuehut.official@gmail.com"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-white/10 bg-white/5 px-6 py-3 font-medium text-white transition-colors hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                    Contact Support
                </a>
            </footer>
        </main>
    );
}
