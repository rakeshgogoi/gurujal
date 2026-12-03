"use server";

import { redirect } from "next/navigation";
import { recordUnsubscribe, verifyUnsubscribe } from "@/lib/newsletter/server";

/** Confirm button on /unsubscribe. */
export async function confirmUnsubscribe(formData: FormData) {
  const e = formData.get("e");
  const t = formData.get("t");
  const email = verifyUnsubscribe(
    typeof e === "string" ? e : null,
    typeof t === "string" ? t : null
  );
  if (!email) redirect("/unsubscribe?status=invalid");

  try {
    await recordUnsubscribe(email, "link");
  } catch (err) {
    console.error("[newsletter] unsubscribe failed", err);
    redirect(`/unsubscribe?e=${e}&t=${t}&status=error`);
  }
  redirect("/unsubscribe?status=done");
}
