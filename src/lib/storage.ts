import { v2 as cloudinary } from "cloudinary";
import fs from "fs";
import path from "path";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
});

const PROVIDER = process.env.STORAGE_PROVIDER ?? "cloudinary";
const LOCAL_DIR = path.join(process.cwd(), "public", "clips");

if (PROVIDER === "local") {
    fs.mkdirSync(LOCAL_DIR, { recursive: true });
}

export interface UploadResult {
    url: string;
    publicId: string;
}

/** Upload a local file to the configured storage provider */
export async function uploadFile(
    filePath: string,
    folder: string = "clipforge/clips"
): Promise<UploadResult> {
    if (PROVIDER === "local") {
        const filename = path.basename(filePath);
        const dest = path.join(LOCAL_DIR, filename);
        fs.copyFileSync(filePath, dest);
        return {
            url: `/clips/${filename}`,
            publicId: filename,
        };
    }

    // Cloudinary
    const result = await cloudinary.uploader.upload(filePath, {
        resource_type: "video",
        folder,
        eager: [{ streaming_profile: "hd", format: "m3u8" }],
        eager_async: true,
    });

    return {
        url: result.secure_url,
        publicId: result.public_id,
    };
}

/** Delete a file from storage */
export async function deleteFile(publicId: string): Promise<void> {
    if (PROVIDER === "local") {
        const filePath = path.join(LOCAL_DIR, publicId);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        return;
    }
    await cloudinary.uploader.destroy(publicId, { resource_type: "video" });
}

/** Generate a thumbnail from a video at a given second offset */
export async function generateThumbnail(
    videoPublicId: string,
    atSecond: number = 2
): Promise<string> {
    if (PROVIDER === "local") return "";
    return cloudinary.url(videoPublicId, {
        resource_type: "video",
        transformation: [{ start_offset: atSecond, format: "jpg", width: 640, crop: "fill" }],
    });
}
