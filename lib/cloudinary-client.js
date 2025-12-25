/**
 * Uploads a file to Cloudinary using a signed URL flow.
 * 
 * Flow:
 * 1. Request signature from backend (POST /api/prompts/upload-signature)
 * 2. Upload directly to Cloudinary
 * 3. Return the secure_url
 * 
 * @param {File} file 
 * @returns {Promise<string>} secure_url
 */
export async function uploadToCloudinary(file) {
    try {
        // 1. Get Signature
        const sigRes = await fetch("/api/prompts/upload-signature", { method: "POST" });
        if (!sigRes.ok) throw new Error("Failed to get upload signature");

        const { signature, timestamp, apiKey, cloudName, folder } = (await sigRes.json()).data;

        // 2. Upload to Cloudinary
        const formData = new FormData();
        formData.append("file", file);
        formData.append("api_key", apiKey);
        formData.append("timestamp", timestamp);
        formData.append("signature", signature);
        formData.append("folder", folder);

        const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`;

        console.log("DEBUG: Cloudinary Upload Config:", {
            cloudName,
            apiKey: apiKey ? "***" + apiKey.slice(-4) : "MISSING",
            timestamp,
            signature: signature ? "PRESENT" : "MISSING",
            folder,
            uploadUrl
        });

        if (!cloudName) {
            throw new Error("Missing Cloud Name in signature response. detailed: env vars might be missing.");
        }

        const cloudRes = await fetch(uploadUrl, {
            method: "POST",
            body: formData,
        });

        if (!cloudRes.ok) {
            const error = await cloudRes.json();
            throw new Error(error.error?.message || "Cloudinary upload failed");
        }

        const data = await cloudRes.json();
        return data.secure_url;
    } catch (err) {
        console.error("Upload Error:", err);
        throw err;
    }
}
