import { NextRequest, NextResponse } from "next/server";
import swaggerJsdoc from "swagger-jsdoc";

const options: swaggerJsdoc.Options = {
    definition: {
        openapi: "3.1.0",
        info: {
            title: "ClipForge API",
            version: "1.0.0",
            description: `
## ClipForge REST API

AI-powered video repurposing platform API.

### Authentication
All endpoints except \`/api/billing/webhook\` require a valid session cookie (set by NextAuth via Google/GitHub OAuth).

### Rate Limiting
AI-heavy endpoints (/api/clip, /api/captions, /api/voiceover) are rate-limited to **10 requests/minute per user** via Upstash Redis.

### Error Format
\`\`\`json
{ "error": "Human-readable message" }
\`\`\`
      `,
            contact: { name: "ClipForge Support", email: "support@clipforge.io" },
            license: { name: "Proprietary" },
        },
        servers: [
            { url: process.env.NEXT_PUBLIC_URL ?? "http://localhost:3000", description: "Current environment" },
        ],
        tags: [
            { name: "Projects", description: "Video project management" },
            { name: "Clips", description: "Clip generation and editing" },
            { name: "Templates", description: "Brand templates" },
            { name: "Teams", description: "Team workspace" },
            { name: "Billing", description: "Stripe subscription management" },
            { name: "Publish", description: "Social media publishing" },
            { name: "Analytics", description: "Engagement analytics" },
            { name: "Schedule", description: "Social calendar" },
        ],
        components: {
            securitySchemes: {
                sessionCookie: { type: "apiKey", in: "cookie", name: "next-auth.session-token" },
            },
            schemas: {
                Project: {
                    type: "object",
                    properties: {
                        id: { type: "string", example: "cuid123" },
                        title: { type: "string", example: "My Podcast Episode 42" },
                        sourceUrl: { type: "string", example: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
                        status: { type: "string", enum: ["PENDING", "INGESTING", "TRANSCRIBING", "ANALYZING", "READY", "FAILED"] },
                        videoDuration: { type: "integer", description: "Duration in seconds" },
                        createdAt: { type: "string", format: "date-time" },
                    },
                },
                Clip: {
                    type: "object",
                    properties: {
                        id: { type: "string" },
                        title: { type: "string" },
                        hook: { type: "string" },
                        startSec: { type: "number" },
                        endSec: { type: "number" },
                        score: { type: "number", description: "AI virality score 0–100" },
                        aspectRatio: { type: "string", enum: ["RATIO_9_16", "RATIO_1_1", "RATIO_16_9"] },
                        status: { type: "string", enum: ["PENDING", "PROCESSING", "DONE", "FAILED"] },
                        cloudinaryUrl: { type: "string", nullable: true },
                    },
                },
                BrandTemplate: {
                    type: "object",
                    properties: {
                        id: { type: "string" },
                        name: { type: "string" },
                        primaryColor: { type: "string", example: "#7c3aed" },
                        fontFamily: { type: "string", example: "Inter" },
                        captionPosition: { type: "string", enum: ["top", "middle", "bottom"] },
                        captionAnimation: { type: "string", enum: ["pop", "highlight", "none"] },
                    },
                },
                Error: {
                    type: "object",
                    properties: { error: { type: "string" } },
                },
            },
        },
        security: [{ sessionCookie: [] }],
        paths: {
            "/api/projects": {
                get: {
                    tags: ["Projects"],
                    summary: "List all projects",
                    responses: {
                        "200": { description: "Projects listed", content: { "application/json": { schema: { type: "object", properties: { projects: { type: "array", items: { $ref: "#/components/schemas/Project" } } } } } } },
                        "401": { description: "Unauthorized" },
                    },
                },
                post: {
                    tags: ["Projects"],
                    summary: "Create a new project",
                    requestBody: {
                        required: true,
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    required: ["title", "sourceUrl", "sourceType"],
                                    properties: {
                                        title: { type: "string" },
                                        sourceUrl: { type: "string" },
                                        sourceType: { type: "string", enum: ["YOUTUBE_URL", "DIRECT_UPLOAD"] },
                                        mode: { type: "string", enum: ["auto", "custom"], default: "auto" },
                                        customPrompt: { type: "string" },
                                        targetCount: { type: "integer", minimum: 1, maximum: 20, default: 5 },
                                        aspectRatio: { type: "string", enum: ["9:16", "1:1", "16:9"], default: "9:16" },
                                    },
                                },
                            },
                        },
                    },
                    responses: {
                        "201": { description: "Project created" },
                        "422": { description: "Validation error" },
                    },
                },
            },
            "/api/projects/{id}": {
                get: {
                    tags: ["Projects"],
                    summary: "Get project by ID",
                    parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
                    responses: {
                        "200": { description: "Project found" },
                        "404": { description: "Not found" },
                    },
                },
                delete: {
                    tags: ["Projects"],
                    summary: "Soft delete a project",
                    parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
                    responses: { "200": { description: "Deleted" } },
                },
            },
            "/api/templates": {
                get: {
                    tags: ["Templates"],
                    summary: "List brand templates",
                    responses: { "200": { description: "Templates listed" } },
                },
                post: {
                    tags: ["Templates"],
                    summary: "Create brand template",
                    requestBody: {
                        required: true,
                        content: { "application/json": { schema: { $ref: "#/components/schemas/BrandTemplate" } } },
                    },
                    responses: { "201": { description: "Template created" } },
                },
            },
            "/api/audioclean": {
                post: {
                    tags: ["Clips"],
                    summary: "Clean audio on a clip (noise reduction + loudness normalization)",
                    requestBody: {
                        required: true,
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    required: ["clipId", "localVideoPath"],
                                    properties: {
                                        clipId: { type: "string" },
                                        localVideoPath: { type: "string" },
                                        noiseReduction: { type: "number", minimum: 0, maximum: 1, default: 0.21 },
                                        normalizeVolume: { type: "boolean", default: true },
                                        highPassHz: { type: "integer", default: 80 },
                                        lowPassHz: { type: "integer", default: 16000 },
                                    },
                                },
                            },
                        },
                    },
                    responses: {
                        "200": { description: "Cleaned video URL returned", content: { "application/json": { schema: { type: "object", properties: { url: { type: "string" } } } } } },
                    },
                },
            },
            "/api/billing/checkout": {
                post: {
                    tags: ["Billing"],
                    summary: "Create a Stripe Checkout Session",
                    requestBody: {
                        required: true,
                        content: {
                            "application/json": {
                                schema: { type: "object", required: ["plan"], properties: { plan: { type: "string", enum: ["PRO", "TEAM"] } } },
                            },
                        },
                    },
                    responses: {
                        "200": { description: "Checkout URL", content: { "application/json": { schema: { type: "object", properties: { url: { type: "string" } } } } } },
                    },
                },
            },
            "/api/billing/portal": {
                post: {
                    tags: ["Billing"],
                    summary: "Open Stripe Customer Portal",
                    responses: {
                        "200": { description: "Portal URL" },
                    },
                },
            },
            "/api/publish": {
                post: {
                    tags: ["Publish"],
                    summary: "Publish a clip to a social platform",
                    requestBody: {
                        required: true,
                        content: {
                            "application/json": {
                                schema: {
                                    type: "object",
                                    required: ["clipId", "platform", "accessToken"],
                                    properties: {
                                        clipId: { type: "string" },
                                        platform: { type: "string", enum: ["YOUTUBE_SHORTS", "TIKTOK", "INSTAGRAM_REELS", "LINKEDIN"] },
                                        accessToken: { type: "string" },
                                        instagramAccountId: { type: "string" },
                                        linkedInPersonUrn: { type: "string" },
                                        caption: { type: "string" },
                                        title: { type: "string" },
                                    },
                                },
                            },
                        },
                    },
                    responses: {
                        "200": { description: "Published successfully" },
                        "500": { description: "Platform publish error" },
                    },
                },
            },
            "/api/analytics": {
                get: {
                    tags: ["Analytics"],
                    summary: "Get engagement analytics",
                    parameters: [
                        { name: "from", in: "query", schema: { type: "string", format: "date-time" } },
                        { name: "to", in: "query", schema: { type: "string", format: "date-time" } },
                        { name: "platform", in: "query", schema: { type: "string" } },
                    ],
                    responses: { "200": { description: "Analytics data returned" } },
                },
            },
            "/api/schedule": {
                get: { tags: ["Schedule"], summary: "List scheduled posts", responses: { "200": { description: "Posts listed" } } },
                post: { tags: ["Schedule"], summary: "Schedule a clip for a platform", responses: { "201": { description: "Post scheduled" } } },
                delete: { tags: ["Schedule"], summary: "Cancel a scheduled post", responses: { "200": { description: "Post cancelled" } } },
            },
            "/api/teams": {
                get: { tags: ["Teams"], summary: "List your teams", responses: { "200": { description: "Teams listed" } } },
                post: { tags: ["Teams"], summary: "Create a new team", responses: { "201": { description: "Team created" } } },
            },
        },
    },
    apis: [], // Using inline paths above instead of JSDoc annotations
};

let cachedSpec: object | null = null;

function getOpenApiSpec() {
    if (!cachedSpec) cachedSpec = swaggerJsdoc(options);
    return cachedSpec;
}

export async function GET(_req: NextRequest) {
    return NextResponse.json(getOpenApiSpec());
}
