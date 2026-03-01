import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { searchBroll } from "@/lib/broll";
import { z } from "zod";

const BrollQuerySchema = z.object({
    q: z.string().min(1).max(200),
    perPage: z.coerce.number().int().min(1).max(30).default(12),
});

export async function GET(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const parsed = BrollQuerySchema.safeParse({
        q: searchParams.get("q"),
        perPage: searchParams.get("perPage"),
    });

    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

    const results = await searchBroll(parsed.data.q, parsed.data.perPage);
    return NextResponse.json({ results });
}
