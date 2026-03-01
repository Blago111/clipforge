import OpenAI from "openai";
import fs from "fs";
import path from "path";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const TMP_VO = path.join(process.cwd(), "tmp", "voiceover");
fs.mkdirSync(TMP_VO, { recursive: true });

export type VoiceId = "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer";

/**
 * Generate a voice-over MP3 from text using OpenAI TTS.
 * Returns path to the temporary audio file.
 */
export async function generateVoiceover(
    text: string,
    voice: VoiceId = "nova",
    outputId: string
): Promise<string> {
    const outPath = path.join(TMP_VO, `${outputId}.mp3`);

    const response = await openai.audio.speech.create({
        model: "tts-1",
        voice,
        input: text,
    });

    const buffer = Buffer.from(await response.arrayBuffer());
    fs.writeFileSync(outPath, buffer);
    return outPath;
}

/** List available voices with display names */
export const VOICE_OPTIONS: { id: VoiceId; label: string; description: string }[] = [
    { id: "alloy", label: "Alloy", description: "Neutral & balanced" },
    { id: "echo", label: "Echo", description: "Clear & professional" },
    { id: "fable", label: "Fable", description: "Warm British accent" },
    { id: "onyx", label: "Onyx", description: "Deep & authoritative" },
    { id: "nova", label: "Nova", description: "Energetic & friendly" },
    { id: "shimmer", label: "Shimmer", description: "Soft & expressive" },
];
