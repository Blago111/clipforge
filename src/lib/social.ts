/**
 * Social Publishing Library
 * Provides thin wrappers around platform OAuth flows and video posting APIs.
 *
 * Real OAuth credentials come from environment variables.
 * Each provider is a separate class implementing the `SocialPublisher` interface.
 */

export interface PublishResult {
    platform: string;
    platformPostId: string;
    url?: string;
}

// ─── YouTube Shorts ──────────────────────────────────────────────────────────
export async function publishToYouTube(
    videoLocalPath: string,
    title: string,
    description: string,
    accessToken: string
): Promise<PublishResult> {
    // Uses YouTube Data API v3 `videos.insert` endpoint with multipart upload.
    // Full implementation requires: googleapis SDK + OAuth2 token refresh.
    // See: https://developers.google.com/youtube/v3/docs/videos/insert
    const { google } = await import("googleapis");
    const auth = new google.auth.OAuth2();
    auth.setCredentials({ access_token: accessToken });

    const youtube = google.youtube({ version: "v3", auth });

    const fs = await import("fs");
    const response = await youtube.videos.insert({
        part: ["snippet", "status"],
        requestBody: {
            snippet: {
                title: title.slice(0, 100),
                description: description.slice(0, 5000),
                categoryId: "22", // People & Blogs
                tags: ["shorts"],
            },
            status: { privacyStatus: "public", madeForKids: false },
        },
        media: {
            body: fs.createReadStream(videoLocalPath),
        },
    });

    return {
        platform: "YOUTUBE_SHORTS",
        platformPostId: response.data.id!,
        url: `https://www.youtube.com/shorts/${response.data.id}`,
    };
}

// ─── TikTok ──────────────────────────────────────────────────────────────────
export async function publishToTikTok(
    videoLocalPath: string,
    title: string,
    accessToken: string
): Promise<PublishResult> {
    // Uses TikTok Content Posting API v2 (direct post).
    // Docs: https://developers.tiktok.com/doc/content-posting-api-get-started
    const fs = await import("fs");
    const axios = await import("axios");

    // Step 1: Initialize upload
    const initRes = await axios.default.post(
        "https://open.tiktokapis.com/v2/post/publish/inbox/video/init/",
        { source_info: { source: "FILE_UPLOAD", video_size: fs.statSync(videoLocalPath).size } },
        { headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json; charset=UTF-8" } }
    );

    const { upload_url, publish_id } = initRes.data.data;

    // Step 2: Upload video
    const videoBuffer = fs.readFileSync(videoLocalPath);
    await axios.default.put(upload_url, videoBuffer, {
        headers: { "Content-Type": "video/mp4", "Content-Range": `bytes 0-${videoBuffer.length - 1}/${videoBuffer.length}` },
    });

    // Step 3: Publish
    await axios.default.post(
        "https://open.tiktokapis.com/v2/post/publish/video/init/",
        {
            post_info: { title: title.slice(0, 150), privacy_level: "PUBLIC_TO_EVERYONE", disable_duet: false, disable_comment: false, disable_stitch: false },
            source_info: { source: "FILE_UPLOAD", video_id: publish_id },
        },
        { headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json; charset=UTF-8" } }
    );

    return { platform: "TIKTOK", platformPostId: publish_id };
}

// ─── Instagram Reels ─────────────────────────────────────────────────────────
export async function publishToInstagram(
    videoPublicUrl: string, // Must be a publicly accessible URL (e.g., Cloudinary)
    caption: string,
    instagramAccountId: string,
    accessToken: string
): Promise<PublishResult> {
    // Uses Instagram Graph API Reels publishing.
    // Docs: https://developers.facebook.com/docs/instagram-api/reference/ig-media
    const axios = await import("axios");
    const base = `https://graph.facebook.com/v21.0`;

    // Step 1: Create media container
    const createRes = await axios.default.post(`${base}/${instagramAccountId}/media`, {
        media_type: "REELS",
        video_url: videoPublicUrl,
        caption: caption.slice(0, 2200),
        access_token: accessToken,
    });
    const creationId: string = createRes.data.id;

    // Step 2: Poll until FINISHED (simplified — production needs exponential retry)
    await new Promise((r) => setTimeout(r, 20000));

    // Step 3: Publish
    const publishRes = await axios.default.post(`${base}/${instagramAccountId}/media_publish`, {
        creation_id: creationId,
        access_token: accessToken,
    });

    return { platform: "INSTAGRAM_REELS", platformPostId: publishRes.data.id };
}

// ─── LinkedIn ────────────────────────────────────────────────────────────────
export async function publishToLinkedIn(
    videoPublicUrl: string,
    caption: string,
    linkedInPersonUrn: string, // urn:li:person:<id>
    accessToken: string
): Promise<PublishResult> {
    // Uses LinkedIn UGC Posts API.
    const axios = await import("axios");

    const body = {
        author: linkedInPersonUrn,
        lifecycleState: "PUBLISHED",
        specificContent: {
            "com.linkedin.ugc.ShareContent": {
                shareCommentary: { text: caption.slice(0, 3000) },
                shareMediaCategory: "VIDEO",
                media: [{
                    status: "READY",
                    description: { text: "Shared via ClipForge" },
                    media: videoPublicUrl,
                    title: { text: caption.slice(0, 200) },
                }],
            },
        },
        visibility: { "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC" },
    };

    const res = await axios.default.post("https://api.linkedin.com/v2/ugcPosts", body, {
        headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json", "X-Restli-Protocol-Version": "2.0.0" },
    });

    return { platform: "LINKEDIN", platformPostId: res.headers["x-restli-id"] ?? res.data.id };
}
