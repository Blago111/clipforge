import ffmpeg from "fluent-ffmpeg";
import path from "path";
import fs from "fs";
import { WordTimestamp } from "./whisper";

// Ensure tmp directories exist
const TMP_AUDIO = path.join(process.cwd(), "tmp", "audio");
const TMP_CLIPS = path.join(process.cwd(), "tmp", "clips");
[TMP_AUDIO, TMP_CLIPS].forEach((d) => fs.mkdirSync(d, { recursive: true }));

export type AspectRatioKey = "9:16" | "1:1" | "16:9";

const ASPECT_FILTERS: Record<AspectRatioKey, string> = {
    "9:16": "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2",
    "1:1": "scale=1080:1080:force_original_aspect_ratio=decrease,pad=1080:1080:(ow-iw)/2:(oh-ih)/2",
    "16:9": "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2",
};

/** Extract audio from a video file as MP3 */
export function extractAudio(videoPath: string, outputId: string): Promise<string> {
    const outPath = path.join(TMP_AUDIO, `${outputId}.mp3`);
    return new Promise((resolve, reject) => {
        ffmpeg(videoPath)
            .noVideo()
            .audioCodec("libmp3lame")
            .audioBitrate(128)
            .output(outPath)
            .on("end", () => resolve(outPath))
            .on("error", reject)
            .run();
    });
}

/** Cut a clip segment from a video file */
export function cutClip(
    videoPath: string,
    startSec: number,
    endSec: number,
    outputId: string
): Promise<string> {
    const outPath = path.join(TMP_CLIPS, `${outputId}.mp4`);
    const duration = endSec - startSec;
    return new Promise((resolve, reject) => {
        ffmpeg(videoPath)
            .seekInput(startSec)
            .duration(duration)
            .videoCodec("libx264")
            .audioCodec("aac")
            .outputOptions(["-preset fast", "-crf 23", "-movflags +faststart"])
            .output(outPath)
            .on("end", () => resolve(outPath))
            .on("error", reject)
            .run();
    });
}

/** Reframe a clip to a target aspect ratio */
export function reframeClip(
    inputPath: string,
    aspectRatio: AspectRatioKey,
    outputId: string
): Promise<string> {
    const outPath = path.join(TMP_CLIPS, `${outputId}_${aspectRatio.replace(":", "x")}.mp4`);
    const filter = ASPECT_FILTERS[aspectRatio];
    return new Promise((resolve, reject) => {
        ffmpeg(inputPath)
            .videoFilters(filter)
            .videoCodec("libx264")
            .audioCodec("aac")
            .outputOptions(["-preset fast", "-crf 23", "-movflags +faststart"])
            .output(outPath)
            .on("end", () => resolve(outPath))
            .on("error", reject)
            .run();
    });
}

/** Build an ASS subtitle file from word-level timestamps */
export function buildAssSubtitles(
    words: WordTimestamp[],
    style: {
        font?: string;
        fontSize?: number;
        primaryColor?: string; // hex without #
        outlineColor?: string;
        bold?: boolean;
        animation?: "pop" | "highlight" | "none";
    } = {}
): string {
    const {
        font = "Inter",
        fontSize = 52,
        primaryColor = "00FFFF",
        outlineColor = "000000",
        bold = true,
    } = style;

    const header = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, Italic, BorderStyle, Outline, Alignment, MarginL, MarginR, MarginV
Style: Default,${font},${fontSize},&H00${primaryColor},&H00${outlineColor},&H80000000,${bold ? 1 : 0},0,1,3,2,20,20,80

[Events]
Format: Start, End, Style, Text
`;

    // Group into ~3-4 word captions for readability
    const groups: Array<{ start: number; end: number; text: string }> = [];
    let i = 0;
    while (i < words.length) {
        const chunk = words.slice(i, i + 4);
        groups.push({
            start: chunk[0].start,
            end: chunk[chunk.length - 1].end,
            text: chunk.map((w) => w.word).join(" ").trim(),
        });
        i += 4;
    }

    const toAssTime = (sec: number) => {
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);
        const s = (sec % 60).toFixed(2).padStart(5, "0");
        return `${h}:${String(m).padStart(2, "0")}:${s}`;
    };

    const dialogues = groups
        .map((g) => `Dialogue: ${toAssTime(g.start)},${toAssTime(g.end)},Default,${g.text}`)
        .join("\n");

    return header + dialogues;
}

/** Burn ASS subtitles into a clip */
export function burnCaptions(
    inputPath: string,
    assPath: string,
    outputId: string
): Promise<string> {
    const outPath = path.join(TMP_CLIPS, `${outputId}_captioned.mp4`);
    return new Promise((resolve, reject) => {
        ffmpeg(inputPath)
            .videoFilters(`ass=${assPath.replace(/\\/g, "/").replace(/:/g, "\\:")}`)
            .videoCodec("libx264")
            .audioCodec("aac")
            .outputOptions(["-preset fast", "-crf 23", "-movflags +faststart"])
            .output(outPath)
            .on("end", () => resolve(outPath))
            .on("error", reject)
            .run();
    });
}

/** Get video duration in seconds */
export function getVideoDuration(videoPath: string): Promise<number> {
    return new Promise((resolve, reject) => {
        ffmpeg.ffprobe(videoPath, (err, meta) => {
            if (err) return reject(err);
            resolve(meta.format.duration ?? 0);
        });
    });
}

/** Merge a voice-over audio track into a clip (replace original audio) */
export function mergeVoiceover(
    videoPath: string,
    audioPath: string,
    outputId: string
): Promise<string> {
    const outPath = path.join(TMP_CLIPS, `${outputId}_vo.mp4`);
    return new Promise((resolve, reject) => {
        ffmpeg()
            .input(videoPath)
            .input(audioPath)
            .outputOptions(["-map 0:v", "-map 1:a", "-c:v copy", "-shortest"])
            .output(outPath)
            .on("end", () => resolve(outPath))
            .on("error", reject)
            .run();
    });
}
