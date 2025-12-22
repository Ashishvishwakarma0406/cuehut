// api/upload/route.js
import cloudinary from "@/lib/cloudinary";
import { getUserIdFromRequest } from "@/lib/apiHelpers";
import { isValidFileType, isValidFileSize } from "@/lib/validation";

export const runtime = "nodejs";

async function uploadFileToCloudinary(file) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const isVideo = file.type?.startsWith("video/");

  const options = {
    folder: "promteplat/prompts",
    resource_type: isVideo ? "video" : "image",
    fetch_format: "auto",
    use_filename: false,
    unique_filename: true,
    overwrite: false,
  };

  if (isVideo) {
    options.quality = "auto:eco";
    options.video_codec = "auto";
    options.bit_rate = "auto";
  } else {
    options.quality = "auto:good";
    options.flags = "progressive";
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      options,
      (err, res) => (err ? reject(err) : resolve(res))
    );
    stream.end(buffer);
  });
}

export async function POST(req) {
  try {
    const userId = await getUserIdFromRequest(req);
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const files = formData.getAll("files").filter(Boolean);

    if (!files.length) {
      return Response.json({ error: "No files provided" }, { status: 400 });
    }

    if (files.length > 10) {
      return Response.json({ error: "Maximum 10 files allowed" }, { status: 400 });
    }

    const items = [];
    const warnings = [];

    for (const file of files) {
      try {
        const fileName = file.name || "";

        if (
          fileName.includes("..") ||
          fileName.includes("/") ||
          fileName.includes("\\")
        ) {
          warnings.push(`Invalid filename: ${fileName}`);
          continue;
        }

        if (!isValidFileType(file, ["image", "video"])) {
          warnings.push(`Invalid file type: ${fileName}`);
          continue;
        }

        const maxMB = file.type?.startsWith("video/") ? 50 : 10;
        if (!isValidFileSize(file, maxMB)) {
          warnings.push(`File too large: ${fileName}`);
          continue;
        }

        const uploaded = await uploadFileToCloudinary(file);

        items.push({
          url: uploaded.secure_url,
          publicId: uploaded.public_id,
          resourceType: uploaded.resource_type,
          bytes: uploaded.bytes,
        });
      } catch (err) {
        warnings.push(`Upload failed: ${file.name}`);
      }
    }

    if (!items.length) {
      return Response.json(
        { error: "All uploads failed", warnings },
        { status: 400 }
      );
    }

    return Response.json(
      {
        urls: items.map((i) => i.url),
        publicIds: items.map((i) => i.publicId),
        items,
        warnings: warnings.length ? warnings : undefined,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Upload API error:", err);
    return Response.json({ error: "Upload failed" }, { status: 500 });
  }
}
