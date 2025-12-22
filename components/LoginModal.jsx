"use client";

export default function LoginModal({ open, onClose }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center">
      <div className="bg-[#121021] p-6 rounded-lg w-full max-w-sm">
        <h2 className="text-lg text-red-500 font-semibold mb-4">
          Login Required
        </h2>

        <p className="text-gray-400 mb-6">
          Please log in to continue.
        </p>

        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 rounded"
          >
            Cancel
          </button>

          <a
            href="/user/login"
            className="px-4 py-2 bg-[#8B5CF6] rounded"
          >
            Login
          </a>
        </div>
      </div>
    </div>
  );
}
