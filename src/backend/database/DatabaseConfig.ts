/** Validate connection settings before opening any database connection. */
export class DatabaseConfig {
    public readonly host: string;
    public readonly port: number;
    public readonly database: string;
    public readonly username: string;
    public readonly password: string;

    public constructor(environment: NodeJS.ProcessEnv) {
        this.host = this._required(environment, "DB_HOST");
        // Validate the entire port string before converting it to a number.
        const PORT = environment.DB_PORT ?? "3306";
        if (!/^\d+$/.test(PORT) || Number(PORT) < 1 || Number(PORT) > 65535) {
            throw new RangeError("DB_PORT must be an integer between 1 and 65535");
        }
        this.port = Number(PORT);
        this.database = this._required(environment, "MYSQL_DATABASE");
        // Keep database names compatible with the project's setup and test commands.
        if (!/^[a-zA-Z0-9_]{1,64}$/.test(this.database)) {
            throw new RangeError(
                "MYSQL_DATABASE must contain 1 to 64 letters, digits or underscores"
            );
        }
        this.username = this._required(environment, "MYSQL_USER");
        this.password = this._required(environment, "MYSQL_PASSWORD");
    }

    private _required(environment: NodeJS.ProcessEnv, key: string): string {
        const VALUE = environment[key];
        if (VALUE === undefined || VALUE.trim() === "") {
            // Report the missing setting without including passwords or other values.
            throw new RangeError(`${key} is required`);
        }
        return VALUE;
    }
}
