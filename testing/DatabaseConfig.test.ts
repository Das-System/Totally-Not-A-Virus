import { expect, test } from "@jest/globals";
import { DatabaseConfig } from "../src/backend/database/DatabaseConfig.ts";
import { createDatabaseDataSource } from "../src/backend/database/dataSource.ts";
import { EXPERIENCE_TRANSFORMER } from "../src/backend/database/schemas/columns.ts";

const ENVIRONMENT = {
    DB_HOST: "db",
    MYSQL_DATABASE: "game_test",
    MYSQL_USER: "game",
    MYSQL_PASSWORD: "test-password"
};

test("Database settings use MariaDB without automatic schema changes", () => {
    const CONFIG = new DatabaseConfig(ENVIRONMENT);
    expect(CONFIG.port).toBe(3306);
    const DATA_SOURCE = createDatabaseDataSource(ENVIRONMENT);
    expect(DATA_SOURCE.options.type).toBe("mariadb");
    expect(DATA_SOURCE.options.synchronize).toBe(false);
    expect(DATA_SOURCE.options.migrationsRun).toBe(false);
    expect(DATA_SOURCE.options.migrationsTransactionMode).toBe("none");
    expect(DATA_SOURCE.isInitialized).toBe(false);
});

test.each(["DB_HOST", "MYSQL_DATABASE", "MYSQL_USER", "MYSQL_PASSWORD"])(
    "Missing %s fails before connecting without exposing the password",
    (key) => {
        const SETTINGS: NodeJS.ProcessEnv = { ...ENVIRONMENT, [key]: " " };
        expect(() => new DatabaseConfig(SETTINGS)).toThrow(`${key} is required`);
    }
);

test.each(["0", "65536", "3306.5", "3306abc", "", " 3306"])(
    "Invalid database port %s is rejected",
    (port) => {
        expect(() => new DatabaseConfig({ ...ENVIRONMENT, DB_PORT: port })).toThrow(RangeError);
    }
);

test("Database names and custom ports are validated", () => {
    expect(new DatabaseConfig({ ...ENVIRONMENT, DB_PORT: "3307" }).port).toBe(3307);
    expect(() => new DatabaseConfig({ ...ENVIRONMENT, MYSQL_DATABASE: "game; DROP" })).toThrow(
        RangeError
    );
    expect(() => new DatabaseConfig({ ...ENVIRONMENT, MYSQL_DATABASE: "a".repeat(65) })).toThrow(
        RangeError
    );
});

test("Experience survives BIGINT conversion up to the safe integer limit", () => {
    expect(EXPERIENCE_TRANSFORMER.from("9007199254740991")).toBe(Number.MAX_SAFE_INTEGER);
    expect(EXPERIENCE_TRANSFORMER.to(300)).toBe(300);
    for (const VALUE of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
        expect(() => EXPERIENCE_TRANSFORMER.to(VALUE)).toThrow(RangeError);
    }
    expect(() => EXPERIENCE_TRANSFORMER.from("9007199254740992")).toThrow(RangeError);
});
