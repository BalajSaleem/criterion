import "server-only";

import { cookies } from "next/headers";
import type { Session } from "next-auth";
import { ensureGuestUser } from "@/lib/db/queries";

// Set once a deferred guest has saved something, so their history is fetched.
// Without it, a deferred guest has no User row and nothing to list.
const GUEST_ACTIVE_COOKIE = "guest_active";

export async function ensureGuestRow(user: Session["user"]) {
  if (user.type !== "guest") {
    return;
  }

  await ensureGuestUser({
    id: user.id,
    email: user.email ?? `guest-${Date.now()}`,
  });

  if (user.deferredGuest) {
    (await cookies()).set(GUEST_ACTIVE_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
    });
  }
}

export async function guestHasNoData(user: Session["user"]) {
  if (!user.deferredGuest) {
    return false;
  }
  return !(await cookies()).has(GUEST_ACTIVE_COOKIE);
}
