// app/api/prompts/new/route.js
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import cloudinary from "@/lib/cloudinary";
import { getUserIdFromRequest } from "@/lib/apiHelpers";
import { sanitizeString, isValidFileType, isValidFileSize } from "@/lib/validation";
import { generateShortId } from "@/lib/slug";



export const runtime = "nodejs";

export async function POST(req) {
  try {
    const userId = await getUserIdFromRequest(req);
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const form = await req.formData();

    const rawTitle = String(form.get("title") || "").trim();
    const rawCategory = String(form.get("category") || "").trim();
    const visibility = String(form.get("visibility") || "private");
    const rawPromptText = String(form.get("prompt") || "").trim();

    // ✅ VALIDATE AND SANITIZE INPUTS
    const title = sanitizeString(rawTitle, 200);
    const category = sanitizeString(rawCategory, 50);
    const promptText = sanitizeString(rawPromptText, 10000);

    if (!title || title.length < 1) {
      return NextResponse.json({ error: "Title is required (1-200 characters)" }, { status: 400 });
    }

    if (!category || category.length < 1) {
      return NextResponse.json({ error: "Category is required (1-50 characters)" }, { status: 400 });
    }

    if (!promptText || promptText.length < 1) {
      return NextResponse.json({ error: "Prompt content is required (1-10000 characters)" }, { status: 400 });
    }

    if (visibility !== "public" && visibility !== "private") {
      return NextResponse.json({ error: "Invalid visibility" }, { status: 400 });
    }

    const files = form.getAll("files").filter((f) => f && typeof f.arrayBuffer === "function");

    // ✅ VALIDATE FILE COUNT
    if (files.length > 10) {
      return NextResponse.json({ error: "Maximum 10 files allowed" }, { status: 400 });
    }

    const mediaUrls = [];

    for (const file of files) {
      try {
        // ✅ VALIDATE FILE NAME (prevent path traversal)
        const fileName = file.name || "";
        if (fileName.includes("..") || fileName.includes("/") || fileName.includes("\\")) {
          console.warn("Skipping suspicious file name:", file.name);
          continue;
        }

        // ✅ VALIDATE FILE TYPE
        if (!isValidFileType(file, ["image", "video"])) {
          console.warn("Skipping invalid file type:", file.name);
          continue;
        }

        // ✅ VALIDATE FILE SIZE
        const maxSizeMB = file.type?.startsWith("video/") ? 50 : 10;
        if (!isValidFileSize(file, maxSizeMB)) {
          console.warn("Skipping file over size limit:", file.name);
          continue;
        }

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const resource_type = file.type?.startsWith("video/")
          ? "video"
          : file.type?.startsWith("image/")
            ? "image"
            : "auto";

        const uploaded = await new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: "promteplat/prompts", resource_type },
            (err, res) => (err ? reject(err) : resolve(res))
          );
          stream.end(buffer);
        });

        if (uploaded?.secure_url) mediaUrls.push(uploaded.secure_url);
      } catch (uploadError) {
        console.error("File upload error:", uploadError);
      }
    }

    const created = await prisma.prompt.create({
      data: {
        ownerId: userId,
        shortId: generateShortId(),
        title: title.trim(),
        category: category.trim(),
        visibility,
        promptContent: promptText.trim(),
        media: mediaUrls.length > 0 ? mediaUrls : null,
      },
      include: { owner: { select: { id: true, name: true, username: true } } },
    });


    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("POST /api/prompts/new error:", err);
    return NextResponse.json({ error: "Failed to create prompt" }, { status: 500 });
  }
}
