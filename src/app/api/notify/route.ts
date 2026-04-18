import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const threadId = searchParams.get("threadId");

    if (!threadId) {
      return NextResponse.json(
        { error: "Missing threadId" },
        { status: 400 }
      );
    }

    const thread = await prisma.thread.upsert({
      where: { id: threadId },
      update: {},
      create: {
        id: threadId,
        patientId: "patient-demo",
      },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    return NextResponse.json({ messages: thread.messages });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to load messages" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const content =
      typeof body.content === "string" ? body.content.trim() : "";
    const sender = body.sender === "dentist" ? "dentist" : "patient";
    const incomingThreadId =
      typeof body.threadId === "string" && body.threadId.trim()
        ? body.threadId.trim()
        : undefined;

    if (!content) {
      return NextResponse.json(
        { error: "Message content is required" },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const thread = incomingThreadId
        ? await tx.thread.upsert({
            where: { id: incomingThreadId },
            update: { updatedAt: new Date() },
            create: {
              id: incomingThreadId,
              patientId: "patient-demo",
            },
          })
        : await tx.thread.create({
            data: {
              patientId: "patient-demo",
            },
          });

      const message = await tx.message.create({
        data: {
          threadId: thread.id,
          content,
          sender,
        },
      });

      return { threadId: thread.id, message };
    });

    return NextResponse.json({
      ok: true,
      threadId: result.threadId,
      message: result.message,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}