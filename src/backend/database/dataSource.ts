import "reflect-metadata";
import { DataSource } from "typeorm";
import { DatabaseConfig } from "./DatabaseConfig.ts";
import { InitialGameSchema1796342400000 } from "./migrations/InitialGameSchema1796342400000.ts";
import { UpdateLevelThresholds1796947200000 } from "./migrations/UpdateLevelThresholds1796947200000.ts";
import {
    CHARACTER_SCHEMA,
    CHARACTER_SKILL_SCHEMA,
    CHARACTER_SLOT_SCHEMA,
    ITEM_INSTANCE_SCHEMA
} from "./schemas/characters.ts";
import {
    CLASS_SCHEMA,
    CLASS_SKILL_SCHEMA,
    ITEM_TEMPLATE_SCHEMA,
    ITEM_SKILL_SCHEMA,
    LEVEL_THRESHOLD_SCHEMA,
    SKILL_SCHEMA,
    SLOT_TEMPLATE_SCHEMA
} from "./schemas/definitions.ts";

/** The database must already exist; only explicit migrations change its schema. */
export function createDatabaseDataSource(environment: NodeJS.ProcessEnv = process.env): DataSource {
    const CONFIG = new DatabaseConfig(environment);
    return new DataSource({
        type: "mariadb",
        connectorPackage: "mysql2",
        host: CONFIG.host,
        port: CONFIG.port,
        database: CONFIG.database,
        username: CONFIG.username,
        password: CONFIG.password,
        charset: "utf8mb4_bin",
        // Preserve BIGINT values until the experience transformer checks their range.
        supportBigNumbers: true,
        bigNumberStrings: true,
        // Only explicit migration commands may change the database schema.
        synchronize: false,
        migrationsRun: false,
        // MariaDB schema changes can commit implicitly, even inside a transaction.
        migrationsTransactionMode: "none",
        entities: [
            CLASS_SCHEMA,
            SKILL_SCHEMA,
            CLASS_SKILL_SCHEMA,
            ITEM_TEMPLATE_SCHEMA,
            ITEM_SKILL_SCHEMA,
            SLOT_TEMPLATE_SCHEMA,
            LEVEL_THRESHOLD_SCHEMA,
            CHARACTER_SCHEMA,
            CHARACTER_SLOT_SCHEMA,
            CHARACTER_SKILL_SCHEMA,
            ITEM_INSTANCE_SCHEMA
        ],
        // Register each schema version here in addition to the current entity schemas.
        migrations: [InitialGameSchema1796342400000, UpdateLevelThresholds1796947200000]
    });
}
