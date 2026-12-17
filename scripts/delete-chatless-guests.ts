/**
 * Deletes guest users who never started a chat or voice session.
 *
 * Before guests became lazy, every cookieless page view inserted a User row,
 * so the table filled with guests who never used the app. Run this only after
 * the lazy-guest change is deployed: a guest whose row is deleted gets it back
 * on their next chat, which needs the new code.
 *
 * Dry run (default): pnpm delete:chatless-guests
 * Delete:            pnpm delete:chatless-guests --apply
 */
import { config } from "dotenv";
import postgres from "postgres";

config({ path: ".env.local" });

const apply = process.argv.includes("--apply");

// Guests with no rows in any table that references User
const chatlessGuests = `
  FROM "User" u
  WHERE u.email ~ '^guest-[0-9]+$'
    AND NOT EXISTS (SELECT 1 FROM "Chat" c WHERE c."userId" = u.id)
    AND NOT EXISTS (SELECT 1 FROM "VoiceSession" v WHERE v."userId" = u.id)
    AND NOT EXISTS (SELECT 1 FROM "Document" d WHERE d."userId" = u.id)
    AND NOT EXISTS (SELECT 1 FROM "Suggestion" s WHERE s."userId" = u.id)
`;

async function main() {
  if (!process.env.POSTGRES_URL) {
    throw new Error("POSTGRES_URL is not defined");
  }

  const sql = postgres(process.env.POSTGRES_URL, { max: 1 });

  try {
    const [{ count }] = await sql.unsafe(
      `SELECT count(*)::int AS count ${chatlessGuests}`
    );
    console.log(`Chatless guest users: ${count}`);

    if (!apply) {
      console.log("Dry run. Pass --apply to delete them.");
      return;
    }

    const deleted = await sql.unsafe(
      `DELETE FROM "User" WHERE id IN (SELECT u.id ${chatlessGuests})`
    );
    console.log(`Deleted ${deleted.count} guest users.`);
  } finally {
    await sql.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
