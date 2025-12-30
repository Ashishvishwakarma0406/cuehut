// app/create-prompt/submitprompt/page.jsx
"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { fetchAuthStatus, fetchCategories } from '@/lib/cachedApi';
import { AlertCircle, X, FileWarning } from 'lucide-react';
import { validateMediaFiles } from '@/lib/media-validation';

const MAX_FILE_SIZE_MB = 10;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

const SubmitPromptForm = () => {
  const router = useRouter();
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    visibility: 'private',
    prompt: '',
  });
  const [files, setFiles] = useState([]);
  const [fileErrors, setFileErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);

  // PROTECTION: Check authentication first
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const isAuthenticated = await fetchAuthStatus();
        if (!cancelled) {
          if (isAuthenticated === false) {
            router.push("/user/login");
          } else {
            setAuthChecked(true);
          }
        }
      } catch (err) {
        console.error("Auth check failed:", err);
        if (!cancelled) router.push("/user/login");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  // Load categories with caching
  useEffect(() => {
    if (!authChecked) return;

    (async () => {
      try {
        setCatLoading(true);
        const cats = await fetchCategories();
        setCategories(cats);
      } catch (error) {
        console.error("Failed to load categories:", error);
        setCategories([]);
      } finally {
        setCatLoading(false);
      }
    })();
  }, [authChecked]);

  const handleInputChange = (e) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  // Format file size for display
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  // Validate and handle file selection - SINGLE IMAGE ONLY
  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);

    // Enforce single image rule
    if (selectedFiles.length > 1) {
      setFileErrors([{
        fileName: 'Multiple files',
        reason: 'Only one image is allowed per prompt. Please select a single image.',
      }]);
      setFiles([]);
      e.target.value = '';
      return;
    }

    // Validate using centralized validator
    const validation = validateMediaFiles(selectedFiles);

    if (!validation.valid) {
      setFileErrors(validation.errors.map(err => ({
        fileName: err.fileName,
        reason: err.error,
      })));
      setFiles([]);
      e.target.value = '';
      return;
    }

    // Single valid file
    setFiles(selectedFiles);
    setFileErrors([]);
  };

  // Remove a specific file from the list
  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Clear a specific error
  const clearError = (index) => {
    setFileErrors((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (fileErrors.length > 0) {
      setMessage('Please resolve file errors before submitting.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      let mediaUrls = [];

      // Only upload if there are files selected
      if (files.length > 0) {
        setMessage('Uploading media...');
        const uploadFormData = new FormData();
        files.forEach(file => uploadFormData.append('files', file));

        const uploadRes = await fetch('/api/prompts/upload', {
          method: 'POST',
          body: uploadFormData,
        });

        if (!uploadRes.ok) {
          const errorData = await uploadRes.json();
          throw new Error(errorData.error || 'Upload failed');
        }

        const uploadData = await uploadRes.json();
        mediaUrls = uploadData.paths || [];

        if (mediaUrls.length !== files.length) {
          throw new Error("Some files failed to upload. Please try again.");
        }
      }

      // 3. Submit Prompt Data (JSON)
      setMessage('Saving prompt...');
      const payload = {
        title: formData.title,
        category: formData.category,
        visibility: formData.visibility,
        prompt: formData.prompt,
        media: mediaUrls
      };

      const res = await fetch('/api/prompts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const responseData = await res.json();

      if (res.ok) {
        setMessage('Prompt and media submitted successfully!');
        setFormData({ title: '', category: '', visibility: 'private', prompt: '' });
        setFiles([]);
        setFileErrors([]);

        const fileInput = document.getElementById('file-upload');
        if (fileInput) fileInput.value = '';

        // Optional: redirect after success
        setTimeout(() => router.push("/myprompt"), 1500);

      } else {
        // Handle rate limiting specifically
        if (res.status === 429) {
          setMessage('Too many attempts. Please try again after some time.');
        } else {
          // Extract error message safely - responseData.error can be string or object
          let errorMessage = 'Submission failed. Please try again later.';
          if (typeof responseData.error === 'string') {
            errorMessage = responseData.error;
          } else if (responseData.error?.message) {
            errorMessage = responseData.error.message;
          } else if (responseData.message) {
            errorMessage = responseData.message;
          }
          setMessage(errorMessage);
        }
      }
    } catch (error) {
      console.error('Submission error:', error);
      // Ensure error.message is a string, not an object
      const msg = typeof error.message === 'string'
        ? error.message
        : 'An unexpected error occurred.';
      setMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  // Show nothing while checking auth
  if (!authChecked) {
    return (
      <div className="bg-[#121021] min-h-screen text-white flex items-center justify-center">
        <div className="flex items-center gap-3 text-blue-500">
          <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-blue-300 border-t-transparent" />
          <span>Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#121021] min-h-screen text-white font-sans py-16 px-4 sm:px-8 lg:px-20">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-extrabold text-white mb-4">Submit Your Prompt</h1>
          <p className="text-lg text-gray-400 max-w-2xl mx-auto">
            Share your best prompts and images for ChatGPT, Bard, Claude, or other LLMs with our community.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-[#1a1828] p-6 sm:p-8 rounded-2xl border border-[#2a273b]">
          <div className="flex items-center mb-6">
            <span className="inline-flex items-center justify-center w-8 h-8 bg-[#8B5CF6] text-white rounded-full font-bold mr-3">1</span>
            <h2 className="text-xl font-bold">Basic Information</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-1">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="title"
                placeholder="Give your prompt a clear, descriptive title"
                className="w-full p-3 rounded-lg bg-[#24223A] border border-[#3e3b4a] focus:outline-none focus:border-[#8B5CF6] placeholder-gray-500 transition-colors"
                value={formData.title}
                onChange={handleInputChange}
                required
              />
            </div>

            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-300 mb-1">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                id="category"
                className="w-full p-3 rounded-lg bg-[#24223A] border border-[#3e3b4a] focus:outline-none focus:border-[#8B5CF6] text-gray-400 transition-colors"
                value={formData.category}
                onChange={handleInputChange}
                required
                disabled={catLoading || categories.length === 0}
              >
                <option value="">{catLoading ? "Loading categories..." : "Select a category..."}</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-6">
            <label htmlFor="visibility" className="block text-sm font-medium text-gray-300 mb-1">
              Visibility <span className="text-red-500">*</span>
            </label>
            <select
              id="visibility"
              className="w-full p-3 rounded-lg bg-[#24223A] border border-[#3e3b4a] focus:outline-none focus:border-[#8B5CF6] text-gray-400 transition-colors"
              value={formData.visibility}
              onChange={handleInputChange}
              required
            >
              <option value="private">Private</option>
              <option value="public">Public</option>
            </select>
          </div>

          <hr className="border-t border-[#3e3b4a] my-8" />

          <div className="flex items-center mb-6">
            <span className="inline-flex items-center justify-center w-8 h-8 bg-[#8B5CF6] text-white rounded-full font-bold mr-3">2</span>
            <h2 className="text-xl font-bold">Prompt Content</h2>
          </div>

          <label htmlFor="prompt" className="block text-sm font-medium text-gray-300 mb-1">
            The Prompt <span className="text-red-500">*</span>
          </label>
          <textarea
            id="prompt"
            rows="6"
            placeholder="Enter your prompt text here."
            className="w-full p-3 rounded-lg bg-[#24223A] border border-[#3e3b4a] focus:outline-none focus:border-[#8B5CF6] placeholder-gray-500 resize-none transition-colors"
            value={formData.prompt}
            onChange={handleInputChange}
            required
          ></textarea>
          <p className="text-xs text-gray-500 mt-1">
            The actual prompt text that users will copy and use
          </p>

          <hr className="border-t border-[#3e3b4a] my-8" />

          <div>
            <div className="flex items-center mb-6">
              <span className="inline-flex items-center justify-center w-8 h-8 bg-[#8B5CF6] text-white rounded-full font-bold mr-3">3</span>
              <h2 className="text-xl font-bold">Photos and Videos</h2>
            </div>

            {/* File Size Warning */}
            <div className="mb-4 bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-300">
                <strong>One image allowed per prompt (max {MAX_FILE_SIZE_MB}MB).</strong>
                <p className="text-xs text-blue-400 mt-1">Supported formats: JPG, PNG, WebP</p>
              </div>
            </div>

            {/* File Upload Area */}
            <label
              htmlFor="file-upload"
              className="flex flex-col items-center justify-center border-2 border-dashed border-[#3e3b4a] rounded-lg p-8 text-center cursor-pointer hover:border-[#8B5CF6] transition-colors duration-200"
            >
              <svg className="w-12 h-12 text-gray-500 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              <p className="text-gray-400 mb-1">
                Drag & drop or <span className="text-[#8B5CF6] font-semibold">Browse</span>
              </p>
              <p className="text-xs text-gray-500">
                Max {MAX_FILE_SIZE_MB}MB - JPG, PNG, WebP - Single image only
              </p>
              <p className="text-gray-400 mb-1">
                <span className="text-[#e7761a] font-semibold">Prompt submission time depends on file size.</span>
              </p>
              <input
                type="file"
                id="file-upload"
                name="files"
                className="hidden"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
              />
            </label>

            {/* File Error Messages */}
            {fileErrors.length > 0 && (
              <div className="mt-4 space-y-2">
                {fileErrors.map((error, index) => (
                  <div
                    key={index}
                    className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 flex items-start gap-2"
                  >
                    <FileWarning className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-red-300 font-medium break-words">
                        {error.fileName}
                      </p>
                      <p className="text-xs text-red-400 mt-0.5">
                        {error.reason}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => clearError(index)}
                      className="text-red-400 hover:text-red-300 transition-colors"
                      aria-label="Dismiss error"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Selected Files List */}
            {files.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-medium text-gray-300 mb-2">
                  Selected Files ({files.length})
                </h3>
                <div className="space-y-2">
                  {files.map((file, index) => (
                    <div
                      key={index}
                      className="bg-[#24223A] border border-[#3e3b4a] rounded-lg p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white truncate">
                          {file.name}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {formatFileSize(file.size)} • {file.type.split('/')[0]}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="text-red-400 hover:text-red-300 transition-colors flex-shrink-0"
                        aria-label={`Remove ${file.name}`}
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-8 flex justify-center">
            <button
              type="submit"
              className="w-full text-center bg-emerald-500 hover:bg-emerald-600 text-white font-medium py-3 px-10 rounded-md transition-colors duration-200 max-w-sm disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading || fileErrors.length > 0}
            >
              {loading ? 'Submitting...' : 'Submit Prompt'}
            </button>
          </div>

          {message && (
            <div className={`mt-4 text-center p-3 rounded-lg ${message.includes('success')
              ? 'bg-green-500/10 border border-green-500/30'
              : 'bg-red-500/10 border border-red-500/30'
              }`}>
              <p className={`text-sm font-medium ${message.includes('success') ? 'text-green-400' : 'text-red-400'
                }`}>
                {message}
              </p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default SubmitPromptForm;