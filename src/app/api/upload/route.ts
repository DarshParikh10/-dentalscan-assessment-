import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const image = formData.get("image");
    const step = formData.get("step");

    if (!image) {
      return NextResponse.json({ error: "No image uploaded" }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      step,
      message: "Image received successfully",
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}