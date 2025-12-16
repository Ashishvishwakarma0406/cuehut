// app/create-prompt/page.jsx
"use client";

import React from "react";
import Link from "next/link";

const ContentCard = ({ icon, title, description, buttonText, buttonLink }) => (
  <div className="bg-[#1a1828] p-6 sm:p-8 rounded-2xl border border-[#2a273b] hover:border-[#8B5CF6] transition-colors duration-300 transform hover:-translate-y-2 max-w-xl w-full">
    <div className="flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 bg-[#2a273b] rounded-full mb-6 mx-auto">
      {icon}
    </div>

    <h3 className="text-xl sm:text-2xl font-bold text-white mb-3 text-center">{title}</h3>

    <p className="text-sm sm:text-base text-gray-400 mb-6 text-center">{description}</p>

    <div className="mt-4">
      <Link
        href={buttonLink}
        className="block w-full text-center bg-[#8B5CF6] hover:bg-[#7D49E0] text-white font-medium py-3 px-4 rounded-md transition-colors duration-200"
        aria-label={buttonText}
      >
        {buttonText}
      </Link>
    </div>
  </div>
);

const ShareContent = () => {
  // Inline SVG icons to replace react-icons/fa
  const faFileAlt = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="w-6 h-6 sm:w-8 sm:h-8 text-[#8B5CF6]"
      viewBox="0 0 512 512"
      fill="currentColor"
      aria-hidden
    >
      <path d="M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM216 336h24V272H216c-13.3 0-24-10.7-24-24s10.7-24 24-24h48c13.3 0 24 10.7 24 24v88h8c13.3 0 24 10.7 24 24s-10.7 24-24 24H216c-13.3 0-24-10.7-24-24s10.7-24 24-24zM248 120a24 24 0 1 1 0 48 24 24 0 1 1 0-48z" />
    </svg>
  );

  return (
    <section className="bg-[#121021] py-16 px-4 sm:px-8">
      <div className="max-w-7xl mx-auto text-center">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white mb-3 leading-tight">
          Share Your Content
        </h2>

        <p className="text-base sm:text-lg text-gray-400 mb-10 max-w-3xl mx-auto">
          Join our community by contributing your prompts, images, GPTs, or AI tools. Choose your
          submission type below.
        </p>

        {/* Centered card container */}
        <div className="flex justify-center items-start px-4">
          <ContentCard
            icon={faFileAlt}
            title="Submit a Prompt"
            description="Share your best prompts for ChatGPT, Bard, Claude, or other LLMs with our community."
            buttonText="Submit Prompt"
            buttonLink="/create-prompt/submitprompt"
          />
        </div>
      </div>
    </section>
  );
};

export default ShareContent;
