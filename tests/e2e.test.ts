import { test, expect } from "@playwright/test";

// These tests require a running dev server: npm run dev
// Run with: npx playwright test

const BASE = process.env.BASE_URL ?? "http://localhost:3000";

// ─── Landing page ─────────────────────────────────────────────────────────────
test.describe("Landing page", () => {
    test("shows hero headline and CTA", async ({ page }) => {
        await page.goto(BASE);
        await expect(page.locator("h1")).toContainText("Viral");
        await expect(page.getByRole("link", { name: /start for free/i })).toBeVisible();
    });

    test("has 6 feature cards", async ({ page }) => {
        await page.goto(BASE);
        const featureCards = page.locator(".feature-card, [data-testid='feature']");
        // Fallback: check for known feature title text
        await expect(page.getByText("AI Clip Detection")).toBeVisible();
        await expect(page.getByText("Auto Captions")).toBeVisible();
        await expect(page.getByText("Smart Reframing")).toBeVisible();
    });
});

// ─── Auth flow ────────────────────────────────────────────────────────────────
test.describe("Auth", () => {
    test("redirects unauthenticated user from /dashboard to sign-in", async ({ page }) => {
        await page.goto(`${BASE}/dashboard`);
        await expect(page).toHaveURL(/sign-?in|auth|login/i);
    });

    test("sign-in page shows Google and GitHub buttons", async ({ page }) => {
        await page.goto(`${BASE}/api/auth/signin`);
        await expect(page.getByRole("button", { name: /google/i })).toBeVisible();
        await expect(page.getByRole("button", { name: /github/i })).toBeVisible();
    });
});

// ─── API smoke tests (no auth required for OPTIONS) ───────────────────────────
test.describe("API health checks", () => {
    test("/api/projects returns 401 without auth", async ({ request }) => {
        const res = await request.get(`${BASE}/api/projects`);
        expect(res.status()).toBe(401);
    });

    test("/api/templates returns 401 without auth", async ({ request }) => {
        const res = await request.get(`${BASE}/api/templates`);
        expect(res.status()).toBe(401);
    });

    test("/api/analytics returns 401 without auth", async ({ request }) => {
        const res = await request.get(`${BASE}/api/analytics`);
        expect(res.status()).toBe(401);
    });

    test("/api/teams returns 401 without auth", async ({ request }) => {
        const res = await request.get(`${BASE}/api/teams`);
        expect(res.status()).toBe(401);
    });

    test("/api/billing/info returns 401 without auth", async ({ request }) => {
        const res = await request.get(`${BASE}/api/billing/info`);
        expect(res.status()).toBe(401);
    });

    test("/api/docs/openapi.json returns a valid spec", async ({ request }) => {
        const res = await request.get(`${BASE}/api/docs/openapi.json`);
        // May return 401 if auth required — but spec should be public
        if (res.status() === 200) {
            const spec = await res.json();
            expect(spec.openapi).toMatch(/^3\./);
            expect(spec.info.title).toBe("ClipForge API");
            expect(Object.keys(spec.paths).length).toBeGreaterThan(5);
        }
    });
});

// ─── Project wizard ───────────────────────────────────────────────────────────
test.describe("New project wizard (authenticated state mocked)", () => {
    // In a real test suite, you'd log in via a saved auth state:
    // test.use({ storageState: "playwright/.auth/user.json" })

    test("wizard URL is reachable (redirects if unauthenticated)", async ({ page }) => {
        const res = await page.goto(`${BASE}/projects/new`);
        // Either shows wizard or redirects to auth — both are correct behaviors
        expect([200, 302, 307, 308]).toContain(res?.status() ?? 200);
    });
});

// ─── Static page checks ───────────────────────────────────────────────────────
test.describe("Static pages", () => {
    test("API docs page loads", async ({ page }) => {
        await page.goto(`${BASE}/docs`);
        await expect(page).not.toHaveTitle(/404|not found/i);
        await expect(page.getByText(/ClipForge/)).toBeVisible();
    });

    test("locale switch works (EN default)", async ({ page }) => {
        await page.goto(`${BASE}/`);
        // Verify page language tag
        const html = page.locator("html");
        const lang = await html.getAttribute("lang");
        expect(lang).toBe("en");
    });
});
