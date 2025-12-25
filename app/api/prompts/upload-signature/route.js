import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { getUserIdFromRequest } from "@/lib/authHelper"; // Assume this helper exists or I might need to adjust import
import { apiError, apiSuccess } from "@/lib/api-response";

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

export async function POST(request) {
    try {
        const userId = await getUserIdFromRequest(request);
        if (!userId) {
            return apiError("Unauthorized", "UNAUTHORIZED", 401);
        } // Only authenticated users can upload

        // timestamp in seconds
        const timestamp = Math.round((new Date()).getTime() / 1000);

        const params = {
            timestamp: timestamp,
            folder: "promteplat/prompts", // Keep the same folder
        };

        const signature = cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET);

        // Use the validated server-side variable if next_public is missing
        const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME;

        return apiSuccess({
            signature,
            timestamp,
            cloudName,
            apiKey: process.env.CLOUDINARY_API_KEY,
            folder: params.folder
        });

    } catch (error) {
        return apiError("Failed to generate signature", "SIGNATURE_ERROR", 500, error);
    }
}
