import { NextResponse } from "next/server";

import { runDiscipleshipCron } from "@/lib/db/queries/sogp-discipleship";

/**
 * The daily cron (05:20 WAT, Railway's `cron-daily`): the discipleship alerts
 * and the Monday digest, which land in leaders' bells. The path keeps its old
 * name because the Railway cron calls it. Learner push reminders left the web
 * app (user, 14 December 2026), so nothing here sends a push.
 */
export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  }
  try {
    return NextResponse.json({ discipleship: await runDiscipleshipCron(new Date()) });
  } catch (error) {
    console.error("Discipleship cron failed:", error);
    return NextResponse.json({ discipleship: { error: "failed" } }, { status: 500 });
  }
}
