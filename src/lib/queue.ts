import { Queue, QueueEvents } from "bullmq";

// BullMQ bundles its own ioredis — pass URL config directly to avoid version conflicts
const REDIS_URL = process.env.REDIS_URL ?? "redis://localhost:6379";
const redisUrl = new URL(REDIS_URL);
const redisConnection = {
    host: redisUrl.hostname,
    port: Number(redisUrl.port) || 6379,
    password: redisUrl.password || undefined,
    maxRetriesPerRequest: null as null, // required for BullMQ
};

// ─── Queue definitions ────────────────────────────────────────────────────

export const videoQueue = new Queue("video-processing", {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
        removeOnComplete: 100,
        removeOnFail: 200,
    },
});

// ─── Job payloads ─────────────────────────────────────────────────────────

export interface IngestJobPayload {
    projectId: string;
    sourceUrl?: string;
    uploadedFilePath?: string;
}

export interface TranscribeJobPayload {
    projectId: string;
    audioPath: string;
}

export interface AnalyzeJobPayload {
    projectId: string;
    mode: "auto" | "custom";
    customPrompt?: string;
    targetCount?: number;
}

export interface ClipJobPayload {
    clipId: string;
    projectId: string;
    videoPath: string;
    startSec: number;
    endSec: number;
    aspectRatio: "9:16" | "1:1" | "16:9";
}

export type VideoJobPayload =
    | ({ type: "ingest" } & IngestJobPayload)
    | ({ type: "transcribe" } & TranscribeJobPayload)
    | ({ type: "analyze" } & AnalyzeJobPayload)
    | ({ type: "clip" } & ClipJobPayload);

// ─── Job enqueuers ─────────────────────────────────────────────────────────

export async function enqueueIngest(payload: IngestJobPayload) {
    return videoQueue.add("ingest", { type: "ingest", ...payload }, { priority: 1 });
}

export async function enqueueTranscribe(payload: TranscribeJobPayload) {
    return videoQueue.add("transcribe", { type: "transcribe", ...payload }, { priority: 2 });
}

export async function enqueueAnalyze(payload: AnalyzeJobPayload) {
    return videoQueue.add("analyze", { type: "analyze", ...payload }, { priority: 3 });
}

export async function enqueueClip(payload: ClipJobPayload) {
    return videoQueue.add("clip", { type: "clip", ...payload }, { priority: 4 });
}

// ─── Queue events (for real-time status updates via SSE) ──────────────────

let queueEvents: QueueEvents | null = null;
export function getQueueEvents() {
    if (!queueEvents) {
        queueEvents = new QueueEvents("video-processing", { connection: redisConnection });
    }
    return queueEvents;
}

export { redisConnection };
