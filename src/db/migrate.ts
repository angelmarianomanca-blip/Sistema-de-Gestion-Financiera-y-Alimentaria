import "dotenv/config";
import { migrate } from "drizzle-orm/libsql/migrator";
import { client, db } from "./index";
import { ensureSchemaReady } from "./bootstrap";

async function main() {
  const url = process.env.DATABASE_URL || "file:./local.db";
  if (url.startsWith("file:")) {
    await client.execute("PRAGMA foreign_keys = ON;");
    await client.execute("PRAGMA busy_timeout = 5000;");
  }
  await migrate(db, { migrationsFolder: "./drizzle" });
  await ensureSchemaReady();
  console.log("Migraciones aplicadas correctamente en", url);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Error aplicando migraciones:", err);
    process.exit(1);
  });
