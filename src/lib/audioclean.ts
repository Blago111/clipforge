import ffmpeg from "fluent-ffmpeg";
import path from "path";
import fs from "fs";
import os from "os";

export interface AudioCleanOptions {
    noiseReduction?: number;   // 0–1  default 0.21
    normalizeVolume?: boolean; // default true
    highPassHz?: number;       // default 80
    lowPassHz?: number;        // default 16000
}

/**
 * Clean audio on a video file using FFmpeg filters:
 *  - High-pass (remove low-frequency rumble)
 *  - Low-pass (remove hiss above lowPassHz)
 *  - `afftdn` neural noise reduction
 *  - `loudnorm` EBU R 128 loudness normalization
 *
 * Returns the path to the cleaned output file.
 */
export function cleanAudio(
    inputPath: string,
    outputId: string,
    opts: AudioCleanOptions = {}
): Promise<string> {
    const {
        noiseReduction = 0.21,
        normalizeVolume = true,
        highPassHz = 80,
        lowPassHz = 16000,
    } = opts;

    const tmpDir = path.join(process.cwd(), "tmp", "audio_clean");
    fs.mkdirSync(tmpDir, { recursive: true });

    const outputPath = path.join(tmpDir, `${outputId}_clean.mp4`);

    // Build FFmpeg audio filter chain
    const filters: string[] = [
        `highpass=f=${highPassHz}`,
        `lowpass=f=${lowPassHz}`,
        `afftdn=nr=${Math.round(noiseReduction * 97)}:nf=-25`,
    ];
    if (normalizeVolume) {
        filters.push("loudnorm=I=-16:TP=-1.5:LRA=11");
    }
    const audioFilter = filters.join(",");

    return new Promise((resolve, reject) => {
        ffmpeg(inputPath)
            .audioFilters(audioFilter)
            .videoCodec("copy") // don't re-encode video stream
            .audioCodec("aac")
            .audioBitrate("192k")
            .output(outputPath)
            .on("end", () => resolve(outputPath))
            .on("error", (err) => reject(new Error(`Audio clean failed: ${err.message}`)))
            .run();
    });
}
