// components/ChangePasswordModal.jsx
"use client";

import { useState, useEffect } from "react";
import { X, Loader2, Mail, KeyRound, ShieldCheck, ArrowRight, CheckCircle } from "lucide-react";

/**
 * ChangePasswordModal - 3-step OTP flow for logged-in users to change/create password
 * 
 * Steps:
 *   1. send   - Send OTP to user's registered email (auto-resolved)
 *   2. verify - User enters OTP received via email
 *   3. reset  - User sets new password
 * 
 * Reuses existing forgot-password API routes.
 */
export default function ChangePasswordModal({ open, user, onClose }) {
    const [step, setStep] = useState("send"); // "send" | "verify" | "reset" | "success"
    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Reset state when modal opens/closes
    useEffect(() => {
        if (open) {
            setStep("send");
            setOtp("");
            setNewPassword("");
            setConfirmPassword("");
            setError("");
            setLoading(false);
        }
    }, [open]);

    if (!open) return null;

    const userEmail = user?.email;

    // ─────────────────────────────────────────────
    // Step 1: Send OTP
    // ─────────────────────────────────────────────
    const handleSendOtp = async () => {
        if (!userEmail) {
            setError("No email found for your account.");
            return;
        }

        setLoading(true);
        setError("");

        try {
            const res = await fetch("/api/user/forgot/send_otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include", // Include cookies for CSRF protection
                body: JSON.stringify({ identifier: userEmail }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Failed to send OTP");
            }

            setStep("verify");
        } catch (err) {
            setError(err.message || "Something went wrong");
        } finally {
            setLoading(false);
        }
    };

    // ─────────────────────────────────────────────
    // Step 2: Verify OTP
    // ─────────────────────────────────────────────
    const handleVerifyOtp = async () => {
        if (!otp || otp.length !== 6) {
            setError("Please enter a valid 6-digit OTP");
            return;
        }

        setLoading(true);
        setError("");

        try {
            const res = await fetch("/api/user/forgot/verify_otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include", // Include cookies for CSRF protection
                body: JSON.stringify({ email: userEmail, otp }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Invalid or expired OTP");
            }

            setStep("reset");
        } catch (err) {
            setError(err.message || "OTP verification failed");
        } finally {
            setLoading(false);
        }
    };

    // ─────────────────────────────────────────────
    // Step 3: Reset Password
    // ─────────────────────────────────────────────
    const handleResetPassword = async () => {
        // Validation
        if (!newPassword || newPassword.length < 8) {
            setError("Password must be at least 8 characters");
            return;
        }

        if (!/[a-zA-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
            setError("Password must contain both letters and numbers");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        setLoading(true);
        setError("");

        // Store OTP locally before clearing (needed for API call)
        const currentOtp = otp;

        try {
            const res = await fetch("/api/user/forgot/reset_password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include", // Include cookies for CSRF protection
                body: JSON.stringify({
                    email: userEmail,
                    otp: currentOtp,
                    password: newPassword,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || "Failed to update password");
            }

            // Clear sensitive data immediately after success
            setOtp("");
            setNewPassword("");
            setConfirmPassword("");
            setStep("success");
        } catch (err) {
            // Clear passwords on failure, but keep OTP for retry
            setNewPassword("");
            setConfirmPassword("");
            setError(err.message || "Password reset failed");
        } finally {
            setLoading(false);
        }
    };

    // ─────────────────────────────────────────────
    // Handle close with reset
    // ─────────────────────────────────────────────
    const handleClose = () => {
        onClose();
    };

    // ─────────────────────────────────────────────
    // Render
    // ─────────────────────────────────────────────
    return (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center px-4">
            <div className="bg-white dark:bg-[#121021] w-full max-w-md rounded-xl shadow-xl border border-gray-200 dark:border-[#2a273b]">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-[#2a273b]">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-purple-500" />
                        Change Password
                    </h2>
                    <button
                        onClick={handleClose}
                        className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-[#2a253f] transition-colors"
                        aria-label="Close modal"
                    >
                        <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6">
                    {/* Progress indicator */}
                    {step !== "success" && (
                        <div className="flex items-center justify-center gap-2 mb-6">
                            {["send", "verify", "reset"].map((s, idx) => (
                                <div key={s} className="flex items-center">
                                    <div
                                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${step === s
                                            ? "bg-purple-500 text-white"
                                            : ["send", "verify", "reset"].indexOf(step) > idx
                                                ? "bg-green-500 text-white"
                                                : "bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400"
                                            }`}
                                    >
                                        {["send", "verify", "reset"].indexOf(step) > idx ? (
                                            <CheckCircle className="w-4 h-4" />
                                        ) : (
                                            idx + 1
                                        )}
                                    </div>
                                    {idx < 2 && (
                                        <div
                                            className={`w-8 h-0.5 mx-1 ${["send", "verify", "reset"].indexOf(step) > idx
                                                ? "bg-green-500"
                                                : "bg-gray-200 dark:bg-gray-700"
                                                }`}
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Error message */}
                    {error && (
                        <div className="mb-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg text-sm">
                            {error}
                        </div>
                    )}

                    {/* ─── Step 1: Send OTP ─── */}
                    {step === "send" && (
                        <div className="space-y-4">
                            <div className="text-center">
                                <Mail className="w-12 h-12 mx-auto text-purple-500 mb-3" />
                                <p className="text-gray-600 dark:text-gray-300 text-sm">
                                    We'll send a verification code to:
                                </p>
                                <p className="text-gray-900 dark:text-white font-medium mt-1">
                                    {userEmail || "No email found"}
                                </p>
                            </div>

                            <button
                                onClick={handleSendOtp}
                                disabled={loading || !userEmail}
                                className="w-full flex items-center justify-center gap-2 bg-purple-500 hover:bg-purple-600 disabled:bg-purple-400 disabled:cursor-not-allowed text-white font-medium px-4 py-3 rounded-lg transition-colors"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Sending...
                                    </>
                                ) : (
                                    <>
                                        Send OTP
                                        <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        </div>
                    )}

                    {/* ─── Step 2: Verify OTP ─── */}
                    {step === "verify" && (
                        <div className="space-y-4">
                            <div className="text-center mb-2">
                                <p className="text-gray-600 dark:text-gray-300 text-sm">
                                    Enter the 6-digit code sent to your email
                                </p>
                            </div>

                            <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                value={otp}
                                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                                placeholder="000000"
                                className="w-full text-center text-2xl font-mono tracking-widest bg-gray-50 dark:bg-[#24223A] border border-gray-200 dark:border-[#3e3b4a] text-gray-900 dark:text-white px-4 py-3 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                                autoFocus
                            />

                            <button
                                onClick={handleVerifyOtp}
                                disabled={loading || otp.length !== 6}
                                className="w-full flex items-center justify-center gap-2 bg-purple-500 hover:bg-purple-600 disabled:bg-purple-400 disabled:cursor-not-allowed text-white font-medium px-4 py-3 rounded-lg transition-colors"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Verifying...
                                    </>
                                ) : (
                                    <>
                                        Verify OTP
                                        <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>

                            <button
                                onClick={() => {
                                    setStep("send");
                                    setOtp("");
                                    setError("");
                                }}
                                className="w-full text-sm text-gray-500 hover:text-purple-500 transition-colors"
                            >
                                Resend OTP
                            </button>
                        </div>
                    )}

                    {/* ─── Step 3: Reset Password ─── */}
                    {step === "reset" && (
                        <div className="space-y-4">
                            <div className="text-center mb-2">
                                <KeyRound className="w-10 h-10 mx-auto text-purple-500 mb-2" />
                                <p className="text-gray-600 dark:text-gray-300 text-sm">
                                    Create your new password
                                </p>
                            </div>

                            <div>
                                <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                                    New Password
                                </label>
                                <input
                                    type="password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full bg-gray-50 dark:bg-[#24223A] border border-gray-200 dark:border-[#3e3b4a] text-gray-900 dark:text-white px-4 py-3 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                                    autoFocus
                                />
                            </div>

                            <div>
                                <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
                                    Confirm Password
                                </label>
                                <input
                                    type="password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full bg-gray-50 dark:bg-[#24223A] border border-gray-200 dark:border-[#3e3b4a] text-gray-900 dark:text-white px-4 py-3 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                                />
                            </div>

                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Password must be at least 8 characters with letters and numbers
                            </p>

                            <button
                                onClick={handleResetPassword}
                                disabled={loading || !newPassword || !confirmPassword}
                                className="w-full flex items-center justify-center gap-2 bg-purple-500 hover:bg-purple-600 disabled:bg-purple-400 disabled:cursor-not-allowed text-white font-medium px-4 py-3 rounded-lg transition-colors"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Updating...
                                    </>
                                ) : (
                                    "Update Password"
                                )}
                            </button>
                        </div>
                    )}

                    {/* ─── Success ─── */}
                    {step === "success" && (
                        <div className="text-center space-y-4">
                            <div className="w-16 h-16 mx-auto bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                                <CheckCircle className="w-8 h-8 text-green-500" />
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                Password Updated!
                            </h3>
                            <p className="text-sm text-gray-600 dark:text-gray-300">
                                Your password has been changed successfully. You can now use it to log in.
                            </p>
                            <button
                                onClick={handleClose}
                                className="w-full bg-purple-500 hover:bg-purple-600 text-white font-medium px-4 py-3 rounded-lg transition-colors"
                            >
                                Done
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
