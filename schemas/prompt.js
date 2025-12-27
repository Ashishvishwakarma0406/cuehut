// schemas/prompt.js
import { z } from "zod";

export const PromptCreateSchema = z.object({
    title: z.string().min(1, "Title is required").max(200),
    category: z.string().min(1, "Category is required").max(50),
    prompt: z.string().min(1, "Prompt content is required").max(10000),
    visibility: z.enum(["public", "private"]).default("private"),
    media: z.array(
        z.string().refine(
            (val) => val.startsWith("prompt-images/") || /^https?:\/\//.test(val),
            { message: "Invalid media path" }
        )
    ).max(10, "Max 10 media files").optional(),
});
