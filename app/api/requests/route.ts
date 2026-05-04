import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseUsdc } from "@/lib/usdc";

const Schema = z.object({
  amount: z.string().regex(/^\d+(\.\d{1,6})?$/),
  memo: z.string().max(140).optional(),
});

function shortCode(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)))
    .map((b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31])
    .join("");
}

export async function POST(req: Request) {
  let user; try { user = await requireUser(); } catch (r) { return r as Response; }
  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "bad input" }, { status: 400 });

  parseUsdc(parsed.data.amount); // validate

  const r = await prisma.paymentRequest.create({
    data: {
      code: shortCode(),
      requesterId: user.id,
      amountRaw: parseUsdc(parsed.data.amount).toString(),
      memo: parsed.data.memo ?? null,
    },
  });
  return NextResponse.json({ code: r.code, id: r.id });
}

export async function GET() {
  let user; try { user = await requireUser(); } catch (r) { return r as Response; }
  const list = await prisma.paymentRequest.findMany({
    where: { requesterId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ requests: list });
}
