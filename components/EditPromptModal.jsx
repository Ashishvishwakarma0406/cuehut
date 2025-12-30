// components/EditPromptModal.jsx
"use client";

import { useEffect, useState } from "react";
import { X, Loader2, Upload } from "lucide-react";
import { validateMediaFiles } from "@/lib/media-validation";

export default function EditPromptModal({ open, prompt, categories, catLoading, onClose, onSaved }) {
    const [form, setForm] = useState({
        title: "",
        category: "",
        visibility: "private",
        prompt: "",
    });

    const [newFiles, setNewFiles] = useState([]);
    const [fileErrors, setFileErrors] = useState([]);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    // ----------------------------
    // Initialize form on open
    // ----------------------------
    useEffect(() => {
        if (!open || !prompt) return;

        setForm({
            title: prompt.title || "",
            category: prompt.category || "",
            visibility: prompt.visibility || "private",
            prompt: prompt.promptContent || "",
        });

        setNewFiles([]);
        setFileErrors([]);
        setError("");
    }, [open, prompt]);

    if (!open || !prompt) return null;

    const handleChange = (e) => {
        const { id, value } = e.target;
        setForm((p) => ({ ...p, [id]: value }));
    };

    // Handle file selection - SINGLE IMAGE ONLY (replacement allowed)
    const handleFileChange = (e) => {
        const selectedFiles = Array.from(e.target.files);

        // Enforce single image rule
        if (selectedFiles.length > 1) {
            setFileErrors([{
                fileName: 'Multiple files',
                reason: 'Only one image is allowed per prompt.',
            }]);
            setNewFiles([]);
            e.target.value = '';
            return;
        }

        // Validate files (images only, 10MB limit)
        const validation = validateMediaFiles(selectedFiles);

        if (!validation.valid) {
            setFileErrors(validation.errors.map(err => ({
                fileName: err.fileName,
                reason: err.error,
            })));
            setNewFiles([]);
            e.target.value = '';
            return;
        }

        // Single valid file - will REPLACE existing image
        setNewFiles(selectedFiles);
        setFileErrors([]);
    };

    // ----------------------------
    // Submit update
    // ----------------------------
    const handleSave = async () => {
        setSaving(true);
        setError("");

        try {
            // 1. Upload new files if selected
            let mediaUrls = undefined;

            if (newFiles.length > 0) {
                // Upload ORIGINAL files directly to GCS via server API
                const formData = new FormData();
                newFiles.forEach(file => formData.append('files', file));

                const uploadRes = await fetch('/api/prompts/upload', {
                    method: 'POST',
                    body: formData,
                });

                if (!uploadRes.ok) {
                    const errorData = await uploadRes.json();
                    throw new Error(errorData.error || 'Upload failed');
                }

                const { paths: uploaded } = await uploadRes.json();

                if (!uploaded || uploaded.length !== newFiles.length) {
                    throw new Error("Some files failed to upload");
                }
                mediaUrls = uploaded;
            }

            // 2. Prepare JSON payload
            const payload = {
                title: form.title,
                category: form.category,
                visibility: form.visibility,
                prompt: form.prompt,
            };

            if (mediaUrls) {
                payload.media = mediaUrls;
            }

            // 3. Send JSON PATCH
            const res = await fetch(`/api/prompts/${prompt.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Update failed");
            }

            onSaved?.(data);
            onClose();
        } catch (err) {
            setError(err.message || "Something went wrong");
        } finally {
            setSaving(false);
        }
    };


    // ----------------------------
    // UI
    // ----------------------------
    return (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center px-4">
            <div className="bg-[#121021] w-full max-w-3xl rounded-xl shadow-xl border border-[#2a273b]">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a273b]">
                    <h2 className="text-lg font-semibold text-white">Edit Prompt</h2>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-md hover:bg-[#2a253f]"
                        aria-label="Close edit modal"
                    >
                        <X className="w-5 h-5 text-gray-400" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
                    {error && (
                        <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg text-sm">
                            {error}
                        </div>
                    )}

                    {/* Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Title */}
                        <div>
                            <label htmlFor="title" className="block text-sm text-gray-300 mb-1">
                                Title
                            </label>
                            <input
                                id="title"
                                value={form.title}
                                onChange={handleChange}
                                className="w-full rounded-lg bg-[#24223A] border border-[#3e3b4a] px-3 py-2 text-white focus:ring-2 focus:ring-[#8B5CF6]"
                            />
                        </div>

                        {/* Category */}
                        <div>
                            <label htmlFor="category" className="block text-sm text-gray-300 mb-1">
                                Category
                            </label>
                            <select
                                id="category"
                                value={form.category}
                                onChange={handleChange}
                                disabled={catLoading}
                                className="w-full rounded-lg bg-[#24223A] border border-[#3e3b4a] px-3 py-2 text-gray-300 focus:ring-2 focus:ring-[#8B5CF6]"
                            >
                                <option value="">
                                    {catLoading ? "Loading..." : "Select category"}
                                </option>
                                {categories.map((c) => (
                                    <option key={c} value={c}>
                                        {c}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Visibility */}
                        <div>
                            <label htmlFor="visibility" className="block text-sm text-gray-300 mb-1">
                                Visibility
                            </label>
                            <select
                                id="visibility"
                                value={form.visibility}
                                onChange={handleChange}
                                className="w-full rounded-lg bg-[#24223A] border border-[#3e3b4a] px-3 py-2 text-gray-300 focus:ring-2 focus:ring-[#8B5CF6]"
                            >
                                <option value="private">Private</option>
                                <option value="public">Public</option>
                            </select>
                        </div>

                        {/* Prompt */}
                        <div className="sm:col-span-2">
                            <label htmlFor="prompt" className="block text-sm text-gray-300 mb-1">
                                Prompt Content
                            </label>
                            <textarea
                                id="prompt"
                                rows={6}
                                value={form.prompt}
                                onChange={handleChange}
                                className="w-full rounded-lg bg-[#24223A] border border-[#3e3b4a] px-3 py-2 text-gray-200 resize-y focus:ring-2 focus:ring-[#8B5CF6]"
                            />
                        </div>

                        {/* Media replace */}
                        <div className="sm:col-span-2">
                            <label className="block text-sm text-gray-300 mb-1">
                                Replace Image (new image will replace existing)
                            </label>

                            <label
                                htmlFor="edit-upload"
                                className="flex flex-col items-center justify-center border-2 border-dashed border-[#3e3b4a]
                           rounded-lg p-6 cursor-pointer hover:border-[#8B5CF6] transition"
                            >
                                <Upload className="w-8 h-8 text-gray-400 mb-2" />
                                <p className="text-sm text-gray-400">
                                    Drag & drop or <span className="text-[#8B5CF6]">browse</span>
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                    JPG, PNG, WebP - Max 10MB - Replaces existing image
                                </p>

                                <input
                                    id="edit-upload"
                                    type="file"
                                    className="hidden"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleFileChange}
                                />
                            </label>

                            {fileErrors.length > 0 && (
                                <div className="mt-2 text-xs text-red-400">
                                    {fileErrors[0].reason}
                                </div>
                            )}

                            {!!newFiles.length && (
                                <p className="mt-2 text-xs text-green-400">
                                    New image selected: {newFiles[0].name}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex justify-end gap-3 px-6 py-4 border-t border-[#2a273b]">
                    <button
                        onClick={onClose}
                        disabled={saving}
                        className="px-4 py-2 rounded-lg bg-[#2a253f] text-gray-300 hover:bg-[#3a3455]"
                    >
                        Cancel
                    </button>

                    <button
                        onClick={handleSave}
                        disabled={saving || fileErrors.length > 0}
                        className="px-4 py-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7D49E0]
                       text-white flex items-center gap-2 disabled:opacity-60"
                    >
                        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                        Save Changes
                    </button>
                </div>
            </div>
        </div>
    );
}
