"use client";

import React from "react";
import Link from "next/link";
import { FaBookOpen, FaWrench } from "react-icons/fa";

const HeroSection = () => {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative flex flex-col items-center justify-center text-center text-white bg-[#110e19] px-4"
    >
      {/* Adaptive height: smaller on phones so content is reachable without extreme scroll */}
      <div className="w-full z-0">
        <div className="bg-grid-lines opacity-20 absolute inset-0 pointer-events-none"></div>
      </div>

      <div className="relative z-10 w-full max-w-5xl mx-auto py-12 sm:py-16 md:py-20">
        {/* Top badge */}
        <span className="inline-block mb-6 px-4 py-1 text-sm font-medium tracking-wide text-[#a083f2] bg-[#221e2c] border border-[#3e3b4a] rounded-full">
          #1 AI Resource Hub
        </span>

        {/* Main heading */}
        <h1 id="hero-heading" className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-4 leading-tight">
          The World's Best
          <br />
          <span className="text-[#a083f2]">AI Prompt Database</span>
        </h1>

        {/* Description */}
        <p className="text-sm sm:text-base text-gray-400 max-w-2xl mx-auto mb-8 sm:mb-10 px-2">
          600+ curated prompts, powerful AI tools, and an active community of 10,000+ prompt engineers.
          Everything you need to master AI in one place.
        </p>

        {/* Stats: responsive grid so numbers don't wrap awkwardly */}
        <div className="mb-8">
          <div className="grid grid-cols-3 gap-4 sm:gap-8 max-w-md sm:max-w-none mx-auto">
            <div className="flex flex-col items-center">
              <span className="text-2xl sm:text-3xl md:text-4xl font-bold">600+</span>
              <span className="text-xs sm:text-sm text-gray-400 uppercase">Prompts</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-2xl sm:text-3xl md:text-4xl font-bold">15+</span>
              <span className="text-xs sm:text-sm text-gray-400 uppercase">AI Tools</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-2xl sm:text-3xl md:text-4xl font-bold">10K+</span>
              <span className="text-xs sm:text-sm text-gray-400 uppercase">Users</span>
            </div>
          </div>
        </div>

        {/* CTA Buttons: stack on small screens, inline on larger */}
        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 px-2">

          {/* Browse Prompts */}
          <Link
            href="/public-prompts"
            aria-label="Browse prompts"
            className="w-full sm:w-auto flex items-center justify-center gap-3 px-6 py-3 text-lg font-semibold bg-[#a083f2] text-white rounded-md transition-transform hover:scale-105 duration-200"
          >
            <FaBookOpen className="mr-1" aria-hidden />
            Browse Prompts
          </Link>

        </div>

      </div>

      {/* Grid background CSS (kept inline as before) */}
      <style jsx>{`
        .bg-grid-lines {
          background-image: 
            linear-gradient(to right, rgba(255, 255, 255, 0.05) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.05) 1px, transparent 1px);
          background-size: 30px 30px;
        }

        /* Ensure the pattern covers full hero area */
        :global(.bg-grid-lines) {
          position: absolute;
          inset: 0;
          z-index: 0;
        }
      `}</style>

      {/* Adaptive sizing to avoid forcing full viewport on small devices */}
      <style jsx global>{`
        /* Keep original large-hero feel on larger screens, but use shorter height on small devices */
        @media (min-width: 1024px) {
          .relative.flex {
            min-height: calc(100vh - 72px);
          }
        }
        @media (max-width: 1023px) {
          .relative.flex {
            min-height: 60vh;
          }
        }
      `}</style>
    </section>
  );
};

export default HeroSection;
