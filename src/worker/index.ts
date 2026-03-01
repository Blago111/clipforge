import { Worker, Job } from "bullmq";
import { redisConnection } from "@/lib/queue";
import { prisma } from "@/lib/prisma";
import { transcribeAudio } from "@/lib/whisper";
import { analyzeTranscript } from "@/lib/gpt";
import { extractAudio, cutClip, getVideoDuration } from "@/lib/ffmpeg";
import { uploadFile } from "@/lib/storage";
import { VideoJobPayload } from "@/lib/queue";
import ytdl from "youtube-dl-exec";
import fs from "fs";
import path from "path";

const TMP_VIDEO = path.join(process.cwd(), "tmp", "video");
fs.mkdirSync(TMP_VIDEO, { recursive: true });

async function processJob(job: Job<VideoJobPayload>) {
    const data = job.data;
    console.log(`[Worker] Processing job type=${data.type} id=${job.id}`);

    // ─── INGEST ──────────────────────────────────────────────────────────────
    if (data.type === "ingest") {
        const { projectId, sourceUrl, uploadedFilePath } = data;

        await prisma.project.update({
            where: { id: projectId },
            data: { status: "INGESTING" },
        });

        let videoPath: string;

        if (sourceUrl) {
            videoPath = path.join(TMP_VIDEO, `${projectId}.mp4`);
            await ytdl(sourceUrl, {
                output: videoPath,
                format: "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best",
                mergeOutputFormat: "mp4",
                noPlaylist: true,
            });
        } else if (uploadedFilePath) {
            videoPath = uploadedFilePath;
        } else {
            throw new Error("No source URL or file path provided");
        }

        const duration = await getVideoDuration(videoPath);

        // Upload source video to storage
        const { url: cloudinaryUrl } = await uploadFile(videoPath, "clipforge/source");

        await prisma.project.update({
            where: { id: projectId },
            data: {
                status: "TRANSCRIBING",
                videoDuration: Math.round(duration),
                thumbnailUrl: cloudinaryUrl, // Cloudinary auto-generates thumbnails
            },
        });

        await prisma.jobLog.create({
            data: { projectId, jobType: "INGEST", status: "COMPLETED", bullJobId: job.id },
        });

        // Extract audio and enqueue transcription
        const audioPath = await extractAudio(videoPath, projectId);

        // Enqueue transcribe job
        const { videoQueue } = await import("@/lib/queue");
        await videoQueue.add("transcribe", {
            type: "transcribe",
            projectId,
            audioPath,
        });

        return { videoPath, audioPath };
    }

    // ─── TRANSCRIBE ───────────────────────────────────────────────────────────
    if (data.type === "transcribe") {
        const { projectId, audioPath } = data;

        await prisma.project.update({
            where: { id: projectId },
            data: { status: "TRANSCRIBING" },
        });

        const result = await transcribeAudio(audioPath);

        // Save transcript to DB
        await prisma.transcript.upsert({
            where: { projectId },
            create: {
                projectId,
                language: result.language,
                words: result.words as object[],
                fullText: result.fullText,
            },
            update: {
                language: result.language,
                words: result.words as object[],
                fullText: result.fullText,
            },
        });

        // Clean up temp audio file
        if (fs.existsSync(audioPath)) fs.unlinkSync(audioPath);

        await prisma.jobLog.create({
            data: { projectId, jobType: "TRANSCRIBE", status: "COMPLETED", bullJobId: job.id },
        });

        await prisma.project.update({
            where: { id: projectId },
            data: { status: "ANALYZING" },
        });

        // Enqueue analysis
        const { videoQueue } = await import("@/lib/queue");
        await videoQueue.add("analyze", {
            type: "analyze",
            projectId,
            mode: "auto",
            targetCount: 5,
        });

        return { language: result.language, wordCount: result.words.length };
    }

    // ─── ANALYZE ──────────────────────────────────────────────────────────────
    if (data.type === "analyze") {
        const { projectId, mode, customPrompt, targetCount } = data;

        const transcript = await prisma.transcript.findUnique({ where: { projectId } });
        if (!transcript) throw new Error("Transcript not found");

        const words = transcript.words as { word: string; start: number; end: number; confidence: number }[];
        const suggestions = await analyzeTranscript(words, mode, customPrompt, targetCount ?? 5);

        // Save clips to DB
        await prisma.clip.createMany({
            data: suggestions.map((s) => ({
                projectId,
                title: s.title,
                hook: s.hook,
                startSec: s.startSec,
                endSec: s.endSec,
                score: s.score,
                captions: words.filter((w) => w.start >= s.startSec && w.end <= s.endSec),
                status: "PENDING",
            })),
        });

        await prisma.project.update({
            where: { id: projectId },
            data: { status: "READY" },
        });

        await prisma.jobLog.create({
            data: { projectId, jobType: "ANALYZE", status: "COMPLETED", bullJobId: job.id },
        });

        return { clipsCreated: suggestions.length };
    }

    // ─── CLIP ──────────────────────────────────────────────────────────────────
    if (data.type === "clip") {
        const { clipId, projectId, videoPath, startSec, endSec, aspectRatio } = data;

        await prisma.clip.update({ where: { id: clipId }, data: { status: "PROCESSING" } });

        const { reframeClip } = await import("@/lib/ffmpeg");

        const rawPath = await cutClip(videoPath, startSec, endSec, clipId);
        const reframedPath = await reframeClip(rawPath, aspectRatio, `${clipId}_final`);

        const { url } = await uploadFile(reframedPath, "clipforge/clips");

        await prisma.clip.update({
            where: { id: clipId },
            data: { status: "DONE", cloudinaryUrl: url },
        });

        // Clean up temp files
        [rawPath, reframedPath].forEach((f) => { if (fs.existsSync(f)) fs.unlinkSync(f); });

        await prisma.jobLog.create({
            data: { projectId, jobType: "CLIP", status: "COMPLETED", bullJobId: job.id },
        });

        return { url };
    }

    throw new Error(`Unknown job type: ${(data as { type: string }).type}`);
}

// ─── Start Worker ──────────────────────────────────────────────────────────

const worker = new Worker<VideoJobPayload>("video-processing", processJob, {
    connection: redisConnection,
    concurrency: 2,
});

worker.on("completed", (job) => {
    console.log(`[Worker] Job ${job.id} (${job.name}) completed`);
});

worker.on("failed", async (job, err) => {
    console.error(`[Worker] Job ${job?.id} (${job?.name}) failed:`, err.message);
    if (job?.data) {
        const d = job.data;
        const projectId = "projectId" in d ? d.projectId : undefined;
        if (projectId) {
            const isDeadLetter = (job.attemptsMade ?? 0) >= (job.opts?.attempts ?? 3);
            await prisma.jobLog.create({
                data: {
                    projectId,
                    jobType: (d.type.toUpperCase() as "INGEST"),
                    status: isDeadLetter ? "DEAD" : "FAILED",
                    bullJobId: job.id,
                    error: err.message,
                    attempt: job.attemptsMade,
                },
            });
            if (isDeadLetter) {
                await prisma.project.update({
                    where: { id: projectId },
                    data: { status: "FAILED", errorMessage: err.message },
                });
            }
        }
    }
});

export default worker;
