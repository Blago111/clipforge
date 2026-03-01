import axios from "axios";

const PROVIDER = process.env.BROLL_PROVIDER ?? "pexels";

export interface BrollVideo {
    id: string;
    title: string;
    duration: number;
    thumbnailUrl: string;
    videoUrl: string; // direct mp4 link (HD)
    credit: string;
    license: string;
}

/** Search for B-roll videos matching a keyword */
export async function searchBroll(query: string, perPage = 12): Promise<BrollVideo[]> {
    if (PROVIDER === "pixabay") return searchPixabay(query, perPage);
    return searchPexels(query, perPage);
}

async function searchPexels(query: string, perPage: number): Promise<BrollVideo[]> {
    const res = await axios.get("https://api.pexels.com/videos/search", {
        headers: { Authorization: process.env.PEXELS_API_KEY! },
        params: { query, per_page: perPage, orientation: "portrait" },
    });

    return res.data.videos.map((v: PexelsVideo) => ({
        id: String(v.id),
        title: v.url.split("/").slice(-2, -1)[0].replace(/-/g, " "),
        duration: v.duration,
        thumbnailUrl: v.image,
        videoUrl: v.video_files.find((f) => f.quality === "hd")?.link ?? v.video_files[0].link,
        credit: `${v.user.name} on Pexels`,
        license: "Pexels License (commercial use permitted)",
    }));
}

async function searchPixabay(query: string, perPage: number): Promise<BrollVideo[]> {
    const res = await axios.get("https://pixabay.com/api/videos/", {
        params: {
            key: process.env.PIXABAY_API_KEY,
            q: query,
            per_page: perPage,
            video_type: "film",
        },
    });

    return res.data.hits.map((v: PixabayVideo) => ({
        id: String(v.id),
        title: v.tags,
        duration: v.duration,
        thumbnailUrl: v.videos.medium.thumbnail,
        videoUrl: v.videos.large.url,
        credit: `${v.user} on Pixabay`,
        license: "Pixabay License (commercial use permitted)",
    }));
}

// ─── Type helpers (Pexels & Pixabay raw shapes) ───────────────────────────

interface PexelsVideo {
    id: number;
    url: string;
    duration: number;
    image: string;
    user: { name: string };
    video_files: { quality: string; link: string }[];
}

interface PixabayVideo {
    id: number;
    tags: string;
    duration: number;
    user: string;
    videos: {
        medium: { thumbnail: string };
        large: { url: string };
    };
}
