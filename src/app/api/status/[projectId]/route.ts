import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/status/[projectId]
 * Server-Sent Events stream for real-time project processing status.
 * The frontend connects once and receives status updates until the project
 * reaches READY or FAILED.
 */
export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ projectId: string }> }
) {
    const session = await auth();
    if (!session?.user?.id) {
        return new Response("Unauthorized", { status: 401 });
    }

    const { projectId } = await params;

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
        async start(controller) {
            const send = (data: object) => {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
            };

            const poll = async () => {
                try {
                    const project = await prisma.project.findFirst({
                        where: { id: projectId, userId: session.user!.id! },
                        select: { status: true, errorMessage: true, clips: { select: { id: true, status: true, score: true } } },
                    });

                    if (!project) {
                        send({ error: "Project not found" });
                        controller.close();
                        return;
                    }

                    send({ status: project.status, clips: project.clips, errorMessage: project.errorMessage });

                    if (project.status === "READY" || project.status === "FAILED") {
                        controller.close();
                        return;
                    }

                    // Poll every 3 seconds
                    setTimeout(poll, 3000);
                } catch (err) {
                    send({ error: "Polling error" });
                    controller.close();
                }
            };

            await poll();
        },
    });

    return new Response(stream, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            Connection: "keep-alive",
        },
    });
}
