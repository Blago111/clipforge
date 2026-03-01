import OpenAI from "openai";
import fs from "fs";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface WordTimestamp {
    word: string;
    start: number;
    end: number;
    confidence: number;
}

export interface TranscriptionResult {
    language: string;
    fullText: string;
    words: WordTimestamp[];
}

/**
 * Transcribe an audio file using OpenAI Whisper (verbose_json with word timestamps).
 * Falls back to local faster-whisper if AI_PROVIDER=local (future).
 */
export async function transcribeAudio(audioPath: string): Promise<TranscriptionResult> {
    const provider = process.env.AI_PROVIDER ?? "openai";

    if (provider === "openai" || provider === "groq") {
        const fileStream = fs.createReadStream(audioPath);

        const response = await openai.audio.transcriptions.create({
            file: fileStream,
            model: "whisper-1",
            response_format: "verbose_json",
            timestamp_granularities: ["word"],
        });

        const words: WordTimestamp[] = (response.words ?? []).map((w) => ({
            word: w.word,
            start: w.start,
            end: w.end,
            confidence: 1.0, // Whisper API doesn't return per-word confidence
        }));

        return {
            language: response.language ?? "en",
            fullText: response.text,
            words,
        };
    }

    // local fallback placeholder — integrate faster-whisper sidecar here
    throw new Error("Local Whisper provider not yet configured. Set AI_PROVIDER=openai");
}
