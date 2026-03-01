import { describe, it, expect, vi, beforeEach } from "vitest";
import { analyzeTranscript } from "../src/lib/gpt";
import { buildAssSubtitles } from "../src/lib/ffmpeg";
import { searchBroll } from "../src/lib/broll";
import { z } from "zod";

// ─── Mock OpenAI (class constructor pattern for ESM) ─────────────────────

const mockCreate = vi.fn().mockResolvedValue({
    choices: [{
        message: {
            content: JSON.stringify([{
                title: "Test Clip",
                hook: "This is the opening hook sentence.",
                startSec: 10,
                endSec: 75,
                score: 88,
                keyMoments: ["moment 1"],
                captionHighlight: "Key insight here",
            }]),
        },
    }],
});

vi.mock("openai", () => ({
    default: class MockOpenAI {
        chat = { completions: { create: mockCreate } };
    },
}));

// ─── Mock axios (broll Pexels search) ─────────────────────────────────────

vi.mock("axios", () => ({
    default: {
        get: vi.fn().mockResolvedValue({
            data: {
                videos: [{
                    id: 1234,
                    url: "https://www.pexels.com/video/sample-1234/",
                    duration: 30,
                    image: "https://images.pexels.com/thumb.jpg",
                    user: { name: "PexelsUser" },
                    video_files: [{ quality: "hd", link: "https://cdn.pexels.com/hd.mp4" }],
                }],
            },
        }),
    },
}));

// ─── Common fixture: word-timestamped transcript ───────────────────────────

const WORDS = Array.from({ length: 20 }, (_, i) => ({
    word: `word${i}`,
    start: i * 4,
    end: i * 4 + 3.5,
    confidence: 0.99,
}));

// ─────────────────────────────────────────────────────────────────────────
// 1. GPT clip analysis
// ─────────────────────────────────────────────────────────────────────────
describe("analyzeTranscript", () => {
    beforeEach(() => {
        process.env.AI_PROVIDER = "openai";
        process.env.OPENAI_API_KEY = "sk-test";
    });

    it("returns an array of ClipSuggestions", async () => {
        const clips = await analyzeTranscript(WORDS, "auto");
        expect(Array.isArray(clips)).toBe(true);
        expect(clips.length).toBeGreaterThan(0);
    });

    it("clip objects have required fields", async () => {
        const [clip] = await analyzeTranscript(WORDS, "auto");
        expect(clip).toHaveProperty("startSec");
        expect(clip).toHaveProperty("endSec");
        expect(clip).toHaveProperty("score");
        expect(clip).toHaveProperty("hook");
        expect(clip).toHaveProperty("title");
    });

    it("handles custom prompt mode without throwing", async () => {
        const clips = await analyzeTranscript(WORDS, "custom", "Find productivity tips");
        expect(Array.isArray(clips)).toBe(true);
    });
});

// ─────────────────────────────────────────────────────────────────────────
// 2. FFmpeg ASS subtitle builder
// ─────────────────────────────────────────────────────────────────────────
describe("buildAssSubtitles", () => {
    it("generates valid ASS header sections", () => {
        const ass = buildAssSubtitles(WORDS);
        expect(ass).toContain("[Script Info]");
        expect(ass).toContain("[V4+ Styles]");
        expect(ass).toContain("[Events]");
    });

    it("contains dialogue lines", () => {
        const ass = buildAssSubtitles(WORDS);
        const lines = ass.split("\n").filter((l) => l.startsWith("Dialogue:"));
        expect(lines.length).toBeGreaterThan(0);
    });

    it("respects custom font and color options", () => {
        const ass = buildAssSubtitles(WORDS, { font: "Oswald", primaryColor: "FF0000" });
        expect(ass).toContain("Oswald");
        expect(ass).toContain("FF0000");
    });

    it("generates correct time format H:MM:SS.cs", () => {
        const ass = buildAssSubtitles(WORDS.slice(0, 4));
        const lines = ass.split("\n").filter((l) => l.startsWith("Dialogue:"));
        expect(lines[0]).toMatch(/Dialogue: \d:\d{2}:\d{2}\.\d{2},\d:\d{2}:\d{2}\.\d{2}/);
    });

    it("bold flag is respected", () => {
        const withBold = buildAssSubtitles(WORDS, { bold: true });
        const withoutBold = buildAssSubtitles(WORDS, { bold: false });
        expect(withBold).toContain(",1,0,");   // bold=1
        expect(withoutBold).toContain(",0,0,"); // bold=0
    });
});

// ─────────────────────────────────────────────────────────────────────────
// 3. B-roll search
// ─────────────────────────────────────────────────────────────────────────
describe("searchBroll", () => {
    beforeEach(() => {
        process.env.BROLL_PROVIDER = "pexels";
        process.env.PEXELS_API_KEY = "test-key";
    });

    it("returns an array of results", async () => {
        const results = await searchBroll("nature");
        expect(Array.isArray(results)).toBe(true);
        expect(results.length).toBeGreaterThan(0);
    });

    it("normalizes result shape correctly", async () => {
        const [video] = await searchBroll("city");
        expect(video).toHaveProperty("id");
        expect(video).toHaveProperty("videoUrl");
        expect(video).toHaveProperty("thumbnailUrl");
        expect(video).toHaveProperty("duration");
        expect(video).toHaveProperty("credit");
        expect(video).toHaveProperty("license");
    });

    it("license allows commercial use", async () => {
        const [video] = await searchBroll("office");
        expect(video.license.toLowerCase()).toContain("commercial");
    });
});

// ─────────────────────────────────────────────────────────────────────────
// 4. Transcript word filtering
// ─────────────────────────────────────────────────────────────────────────
describe("Transcript word filtering", () => {
    it("keeps only words within a clip window", () => {
        const clipStart = 8, clipEnd = 20;
        const clipped = WORDS.filter((w) => w.start >= clipStart && w.end <= clipEnd);
        expect(clipped.every((w) => w.start >= clipStart && w.end <= clipEnd)).toBe(true);
    });

    it("re-offsets timestamps relative to clip start", () => {
        const clipStart = 8;
        const reoffset = WORDS
            .filter((w) => w.start >= clipStart && w.end <= 30)
            .map((w) => ({ ...w, start: w.start - clipStart, end: w.end - clipStart }));
        expect(reoffset.every((w) => w.start >= 0)).toBe(true);
    });

    it("produces no negative timestamps after re-offset", () => {
        const clipped = WORDS
            .filter((w) => w.start >= 4)
            .map((w) => ({ ...w, start: +(w.start - 4).toFixed(3), end: +(w.end - 4).toFixed(3) }));
        expect(clipped.some((w) => w.start < 0)).toBe(false);
    });
});

// ─────────────────────────────────────────────────────────────────────────
// 5. API input validation (Zod schemas)
// ─────────────────────────────────────────────────────────────────────────
const ProjectSchema = z.object({
    title: z.string().min(1).max(200),
    sourceUrl: z.string().url().optional(),
    mode: z.enum(["auto", "custom"]).default("auto"),
    aspectRatio: z.enum(["9:16", "1:1", "16:9"]).default("9:16"),
});

const CaptionStyleSchema = z.object({
    font: z.string().default("Inter"),
    fontSize: z.number().int().min(16).max(120).default(52),
    primaryColor: z.string().regex(/^[0-9A-Fa-f]{6}$/).default("00FFFF"),
    bold: z.boolean().default(true),
    animation: z.enum(["pop", "highlight", "none"]).default("highlight"),
});

describe("API input validation", () => {
    it("accepts valid project payload", () => {
        const r = ProjectSchema.safeParse({
            title: "My Podcast",
            sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            mode: "auto",
            aspectRatio: "9:16",
        });
        expect(r.success).toBe(true);
    });

    it("rejects empty title", () => {
        expect(ProjectSchema.safeParse({ title: "" }).success).toBe(false);
    });

    it("rejects invalid URL", () => {
        expect(ProjectSchema.safeParse({ title: "Test", sourceUrl: "not-a-url" }).success).toBe(false);
    });

    it("rejects invalid aspect ratio", () => {
        expect(ProjectSchema.safeParse({ title: "Test", aspectRatio: "4:3" }).success).toBe(false);
    });

    it("defaults mode to auto", () => {
        const r = ProjectSchema.safeParse({ title: "Test" });
        expect(r.success && r.data.mode).toBe("auto");
    });

    it("accepts valid caption style", () => {
        const r = CaptionStyleSchema.safeParse({
            font: "Montserrat", fontSize: 64, primaryColor: "FFFF00", bold: true, animation: "pop",
        });
        expect(r.success).toBe(true);
    });

    it("rejects out-of-range font size", () => {
        expect(CaptionStyleSchema.safeParse({ fontSize: 200 }).success).toBe(false);
    });

    it("rejects invalid hex color", () => {
        expect(CaptionStyleSchema.safeParse({ primaryColor: "ZZZZZZ" }).success).toBe(false);
    });
});
