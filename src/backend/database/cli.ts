import { createDatabaseDataSource } from "./dataSource.ts";
import { DatabaseSeeder } from "./seeds/DatabaseSeeder.ts";

async function main(): Promise<void> {
    // Reject invalid commands before attempting a database connection.
    const COMMAND = process.argv[2];
    if (!["migrate", "seed", "revert"].includes(COMMAND ?? "")) {
        throw new RangeError("expected database command: migrate, seed or revert");
    }
    const DATA_SOURCE = createDatabaseDataSource();
    try {
        await DATA_SOURCE.initialize();
        if (COMMAND === "migrate") {
            const MIGRATIONS = await DATA_SOURCE.runMigrations();
            console.info(`Applied migrations: ${MIGRATIONS.length}`);
        } else if (COMMAND === "seed") {
            // Seed references require all registered tables and schema changes to exist.
            if (await DATA_SOURCE.showMigrations()) {
                throw new Error("run db:migrate before db:seed");
            }
            await new DatabaseSeeder().run(DATA_SOURCE);
            console.info("Missing sample data inserted; existing entries retained.");
        } else {
            await DATA_SOURCE.undoLastMigration();
            console.info("Last migration reverted.");
        }
    } finally {
        // Release the database connection after both successful and failed commands.
        if (DATA_SOURCE.isInitialized) {
            await DATA_SOURCE.destroy();
        }
    }
}

main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Database command failed");
    // Let npm and the calling shell detect the failed command.
    process.exitCode = 1;
});
