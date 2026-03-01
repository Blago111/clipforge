import OpenAI from "openai";
// groq-sdk is an optional fallback — dynamically imported at runtime
import { WordTimestamp } from "./whisper";

export interface ClipSuggestion {
    title: string;
    hook: string;
    startSec: number;
    endSec: number;
    score: number; // 0–100 virality score
    keyMoments: string[];
    captionHighlight: string; // best single sentence for caption overlay
}

const SYSTEM_PROMPT = `You are a viral short-form content expert. 
Analyze the provided transcript (with per-word timestamps) and extract the most engaging 60-90 second segments.
Return ONLY valid JSON — no markdown, no explanation.`;

function buildUserPrompt(
    words: WordTimestamp[],
    mode: "auto" | "custom",
    customPrompt?: string,
    targetCount = 5
): string {
    const transcript = words.map((w) => `[${w.start.toFixed(2)}] ${w.word}`).join(" ");

    const modeInstruction =
        mode === "custom" && customPrompt
            ? `The user wants clips about: "${customPrompt}". Prioritize moments related to this topic.`
            : `Find the most emotionally engaging, surprising, or actionable moments.`;

    return `${modeInstruction}

TRANSCRIPT (format: [startSeconds] word):
${transcript}

Return exactly ${targetCount} clip suggestions as a JSON array:
[
  {
    "title": "Short descriptive title",
    "hook": "The opening line that hooks the viewer",
    "startSec": 12.5,
    "endSec": 78.3,
    "score": 87,
    "keyMoments": ["moment 1", "moment 2"],
    "captionHighlight": "Single most impactful sentence"
  }
]

Rules:
- Each clip must be 45–90 seconds long
- No overlapping clips
- score is 0–100 (100 = most viral)
- Sort by score descending`;
}

export async function analyzeTranscript(
    words: WordTimestamp[],
    mode: "auto" | "custom" = "auto",
    customPrompt?: string,
    targetCount = 5
): Promise<ClipSuggestion[]> {
    const provider = process.env.AI_PROVIDER ?? "openai";
    const userPrompt = buildUserPrompt(words, mode, customPrompt, targetCount);

    let content: string;

    if (provider === "groq") {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { default: Groq } = require("groq-sdk");
        const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
        const response = await groq.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [
                { role: "system", content: SYSTEM_PROMPT },
                { role: "user", content: userPrompt },
            ],
            temperature: 0.3,
            max_tokens: 2000,
            response_format: { type: "json_object" },
        });
        content = response.choices[0]?.message?.content ?? "[]";

    } else {
        // Default: OpenAI GPT-4o
        const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
        const response = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [
                { role: "system", content: SYSTEM_PROMPT },
                { role: "user", content: userPrompt },
            ],
            temperature: 0.3,
            max_tokens: 2000,
            response_format: { type: "json_object" },
        });
        content = response.choices[0]?.message?.content ?? "[]";
    }

    try {
        const parsed = JSON.parse(content);
        // Handle both array response and object-wrapped array
        const clips: ClipSuggestion[] = Array.isArray(parsed)
            ? parsed
            : parsed.clips ?? parsed.suggestions ?? [];
        return clips.sort((a, b) => b.score - a.score);
    } catch {
        throw new Error(`Failed to parse GPT response: ${content.slice(0, 200)}`);
    }
}
