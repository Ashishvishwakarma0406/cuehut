"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Shield,
  Truck,
  RotateCcw,
  Ban,
  FileText,
  Mail,
  ChevronRight,
  Menu,
  X,
  ArrowUpRight,
} from "lucide-react";

const sections = [
  { id: "privacy", label: "Privacy Policy", icon: Shield },
  { id: "terms", label: "Terms & Conditions", icon: FileText },
  { id: "shipping", label: "Shipping Policy", icon: Truck },
  { id: "cancellation", label: "Cancellation Policy", icon: Ban },
  { id: "refund", label: "Refund Policy", icon: RotateCcw },
  { id: "contact", label: "Contact Us", icon: Mail },
];

export default function LegalPage() {
  const [activeSection, setActiveSection] = useState("privacy");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const containerRef = useRef(null);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (!el) return;

    const offset = 96; // navbar height
    const y = el.getBoundingClientRect().top + window.scrollY - offset;

    window.scrollTo({ top: y, behavior: "smooth" });
    setActiveSection(id);
    setIsMobileMenuOpen(false);
  };

  // Track active section
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActiveSection(e.target.id);
        });
      },
      { rootMargin: "-30% 0px -55% 0px" }
    );

    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-[#110e19] text-slate-300">

      {/* Mobile section menu toggle (below Navbar) */}
      <div className="lg:hidden sticky top-[72px] z-30 backdrop-blur border-b border-white/5 px-4 py-3 flex justify-between items-center">
        <span className="text-white font-semibold">On this page</span>
        <button
          onClick={() => setIsMobileMenuOpen((v) => !v)}
          className="p-2 rounded-md hover:bg-white/5"
        >
          {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-20 bg-[#110e19] pt-[140px] px-4">
          <nav className="space-y-2">
            {sections.map((s) => (
              <button
                key={s.id}
                onClick={() => scrollToSection(s.id)}
                className={`w-full text-left px-4 py-3 rounded-lg ${activeSection === s.id
                  ? "bg-indigo-500/10 text-indigo-400"
                  : "hover:bg-white/5"
                  }`}
              >
                {s.label}
              </button>
            ))}
          </nav>
        </div>
      )}

      {/* Page content */}
      <div
        ref={containerRef}
        className="max-w-7xl mx-auto px-4 lg:px-8 pt-12 lg:pt-24"
      >
        <div className="flex flex-col lg:flex-row gap-12">

          {/* Desktop sidebar */}
          <aside className="hidden lg:block w-64 shrink-0">
            <div className="sticky top-28 space-y-6">
              <h3 className="text-xs uppercase tracking-wider text-slate-500">
                On this page
              </h3>
              <nav className="space-y-1 border-l border-white/5">
                {sections.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => scrollToSection(s.id)}
                    className={`block w-full text-left px-4 py-2 text-sm border-l ${activeSection === s.id
                      ? "border-indigo-500 text-indigo-400 bg-indigo-500/5"
                      : "border-transparent text-slate-400 hover:text-white"
                      }`}
                  >
                    {s.label}
                  </button>
                ))}
              </nav>
            </div>
          </aside>

          {/* Main content */}
          <main className="flex-1 max-w-3xl space-y-24">
            <header className="space-y-4">
              <h1 className="text-4xl font-bold text-white">Legal & Policy</h1>
              <p className="text-slate-400">
                Concise summaries of our Privacy Policy, Terms & Conditions,
                Shipping, Cancellation, and Refund policies.
              </p>
              <span className="inline-block text-xs bg-white/5 px-3 py-1 rounded-full">
                Effective Date: 14/12/2025
              </span>
            </header>

            {/* Cookie Policy */}
            <section id="cookie-policy" className="scroll-mt-28 space-y-6">
              <div className="flex items-center gap-3 text-indigo-400 mb-4">
                <FileText size={22} />
                <h2 className="text-2xl font-semibold text-white">Cookie Policy</h2>
              </div>

              <div className="bg-indigo-500/5 border border-indigo-500/10 rounded-2xl p-6 mb-6">
                <p className="text-indigo-200/80 text-sm">
                  We use essential cookies to maintain secure user authentication and session management.
                  These cookies are required for core website functionality, such as:
                </p>

                <div className="space-y-6">
                  {[
                    {
                      text:
                        "Logging in users using email/password or Google authentication.",
                    },
                    {
                      text:
                        "Maintaining authenticated sessions using JSON Web Tokens (JWT).",
                    },
                    {
                      text:
                        "Protecting user accounts and preventing unauthorized access.",
                    },
                  ].map((item, i) => (
                    <div key={i} className="flex gap-4">
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2.5 flex-shrink-0" />
                      <div>
                        <span className="text-slate-400 text-sm leading-relaxed">{item.text}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-indigo-200/80 m-3 text-sm">
                  These cookies do not track users across websites and are not used for advertising or analytics purposes.
                  By using this website, you consent to the use of these essential cookies.
                </p>
              </div>
            </section>




            {/* Privacy */}
            <section id="privacy" className="scroll-mt-28 space-y-6">
              <div className="flex items-center gap-3 text-indigo-400 mb-4">
                <Shield size={22} />
                <h2 className="text-2xl font-semibold text-white">Privacy Policy</h2>
              </div>

              <div className="prose prose-invert prose-slate max-w-none">
                <p className="text-slate-300 leading-7">
                  We collect and process only the personal information required to operate a free prompt-sharing platform. Typical data includes your name, email address, profile details,
                  and any prompts or content you submit. We do not collect payment information or billing data because all services are provided entirely free of charge.
                </p>

                <div className="grid gap-6 mt-6 sm:grid-cols-2">
                  {[
                    {
                      title: "Use",
                      text:
                        "Personal data is used to create and manage user accounts, enable prompt creation, sharing, liking, and browsing, improve platform functionality and ensure security. Communicate important updates or service-related notices",
                    },
                    {
                      title: "Security",
                      text:
                        "We use industry-standard technical and administrative safeguards - including encryption, restricted access, and monitoring - to protect user data.",
                    },
                    {
                      title: "Third parties",
                      text:
                        "We may share limited information with trusted infrastructure or analytics providers who support service operation and are required to protect user data.",
                    },
                    {
                      title: "User rights",
                      text:
                        "Users may request access, correction, export, or deletion of their personal data as permitted by applicable law.",
                    },
                  ].map((item, i) => (
                    <div key={i} className="bg-white/[0.02] border border-white/5 p-6 rounded-2xl hover:bg-white/[0.04] transition-colors">
                      <h3 className="text-white font-medium mb-2">{item.title}</h3>
                      <p className="text-sm text-slate-400 leading-relaxed">{item.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <hr className="border-white/5" />

            {/* Terms */}
            <section id="terms" className="scroll-mt-28 space-y-6">
              <div className="flex items-center gap-3 text-indigo-400 mb-4">
                <FileText size={22} />
                <h2 className="text-2xl font-semibold text-white">Terms and Conditions</h2>
              </div>

              <div className="bg-indigo-500/5 border border-indigo-500/10 rounded-2xl p-6 mb-6">
                <p className="text-indigo-200/80 text-sm">
                  By accessing or using our platform, you agree to comply with these Terms and Conditions. The service allows users to create, modify, browse, publish, and like prompts
                  and related AI-driven content. All features are provided on a free-to-use basis, with no paid plans or transactions.
                </p>
              </div>

              <div className="space-y-6">
                {[
                  {
                    title: "Accountability",
                    text:
                      "You are responsible for the accuracy of information you provide and for maintaining the confidentiality of your login credentials.",
                  },
                  {
                    title: "Payments",
                    text:
                      "The platform does not process payments, store card details, or engage in any financial transactions. All services—including prompt publishing, browsing, and use of AI tools—are provided at no cost.",
                  },
                  {
                    title: "Acceptable use",
                    text:
                      "Users may not upload harmful, illegal, discriminatory, or infringing content. Abuse, spam, scraping, or attempts to circumvent security measures may result in account suspension.",
                  },
                  {
                    title: "Limitation of liability",
                    text:
                      "We strive to provide a stable and secure service, but we are not liable for losses resulting from downtime, data loss, unauthorized access, or third-party actions to the fullest extent permitted by law.",
                  },
                ].map((item, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-2.5 flex-shrink-0" />
                    <div>
                      <span className="text-white font-medium block mb-1">{item.title}</span>
                      <span className="text-slate-400 text-sm leading-relaxed">{item.text}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <hr className="border-white/5" />

            {/* Shipping */}
            <section id="shipping" className="scroll-mt-28 space-y-6">
              <div className="flex items-center gap-3 text-indigo-400 mb-4">
                <Truck size={22} />
                <h2 className="text-2xl font-semibold text-white">Shipping Policy</h2>
              </div>

              <p className="text-slate-300 mb-6">
                Because the platform offers no physical goods and all features are delivered digitally and instantly, a shipping policy does not apply.
              </p>

              <div className="grid gap-4">
                {[
                  { label: "Processing time", val: "No physical products are sold or shipped" },
                  { label: "Delivery timelines", val: "No processing, delivery times, or tracking information are required" },
                  { label: "Tracking & carrier", val: "No tracking or carrier information is provided" },
                  { label: "Delays", val: "No delays are expected or applicable" },
                ].map((item, i) => (
                  <div key={i} className="bg-[#161221] border border-white/5 p-4 rounded-xl flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-4">
                    <span className="text-white font-medium whitespace-nowrap min-w-[160px]">{item.label}</span>
                    <span className="text-slate-400 text-sm leading-relaxed">{item.val}</span>
                  </div>
                ))}
              </div>
            </section>

            <hr className="border-white/5" />

            {/* Cancellation */}
            <section id="cancellation" className="scroll-mt-28 space-y-6">
              <div className="flex items-center gap-3 text-indigo-400 mb-4">
                <Ban size={22} />
                <h2 className="text-2xl font-semibold text-white">Cancellation Policy</h2>
              </div>

              <p className="text-slate-300">
                Since no purchases, subscriptions, or paid services exist on the platform, there is nothing for users to cancel in a traditional sense.
              </p>

              <div className="grid md:grid-cols-3 gap-6 mt-6">
                {[
                  { desc: "Users may delete their own prompts at any time" },
                  { desc: "Users may request account deletion through Support" },
                  { desc: "Users may stop using the service at any time without obligation. No cancellation fees or conditions apply." },
                ].map((item, i) => (
                  <div key={i} className="relative group">
                    <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="relative border border-white/10 p-6 rounded-2xl h-full">
                      <p className="text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <hr className="border-white/5" />

            {/* Refund */}
            <section id="refund" className="scroll-mt-28 space-y-6">
              <div className="flex items-center gap-3 text-indigo-400 mb-4">
                <RotateCcw size={22} />
                <h2 className="text-2xl font-semibold text-white">Refund Policy</h2>
              </div>

              <div className="bg-white/[0.02] border border-white/5 rounded-3xl p-6 space-y-6">
                <div>
                  <h3 className="text-white font-medium flex items-center gap-2">
                    <ChevronRight size={16} className="text-indigo-400" /> Eligibility
                  </h3>
                  <p className="text-slate-400 text-sm pl-6 border-l border-white/10 ml-2">
                    Because the platform is 100% free and does not sell goods, subscriptions, tokens, or digital products, refunds are not applicable.
                  </p>
                </div>

                <div className="bg-indigo-500/10 p-4 rounded-xl mt-2">
                  <p className="text-sm text-indigo-200">
                    <strong>How to request:</strong> If you experience a technical problem, data issue, or account concern, contact our Support team with details about the issue. We aim to respond within 7 business days.
                  </p>
                </div>
              </div>
            </section>

            <hr className="border-white/5" />

            {/* Contact */}
            <section id="contact" className="scroll-mt-28 pb-20">
              <div className="flex items-center gap-3 text-indigo-400 mb-4">
                <Mail size={22} />
                <h2 className="text-2xl font-semibold text-white">Contact Us</h2>
              </div>

              <div className="bg-gradient-to-r from-white/[0.03] to-transparent border border-white/5 rounded-2xl p-6">
                <p className="text-slate-400 mb-6">If a technical issue prevents access to the platform and for general support, contact our team:</p>

                <div className="grid sm:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Email</h4>
                    <a href="mailto:cuehut.official@gmail.com" className="text-white hover:text-indigo-400 transition-colors">cuehut.official@gmail.com</a>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Phone</h4>
                    <p className="text-white">+91 7898465162</p>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Address</h4>
                    <p className="text-white">Jamwantpur, Balrampur, Chhattisgarh, India</p>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Business Hours</h4>
                    <p className="text-white">Monday–Friday, 10:00–16:00 (IST)</p>
                    <p className="text-xs text-slate-500 mt-1">Response times may vary for high volume periods.</p>
                  </div>
                </div>
              </div>
            </section>

            <div className="text-center pt-8 ">
              <p className="text-xs text-slate-400 max-w-2xl mx-auto leading-relaxed">
                This page provides a concise summary for customer clarity.
              </p>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
