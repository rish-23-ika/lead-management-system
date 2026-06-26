import { NextRequest, NextResponse } from "next/server";
import { markLeadClicked } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  const url = request.nextUrl.searchParams.get("url");

  if (!url) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });
  }

  let destination: URL;
  try {
    destination = new URL(url);
  } catch {
    return NextResponse.json({ error: "Invalid url parameter" }, { status: 400 });
  }

  if (id) {
    try {
      await markLeadClicked(id);
    } catch (error) {
      console.error("Click tracking error:", error);
    }
  }

  return NextResponse.redirect(destination.toString(), 302);
}
