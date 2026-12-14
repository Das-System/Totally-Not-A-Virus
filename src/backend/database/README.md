# Database

Use MariaDB and TypeORM to store and access game data from TypeScript.

Set `DB_HOST=db` for connections from the devcontainer, or `DB_HOST=127.0.0.1`
and `DB_PORT=3307` for connections from the host. The Compose service publishes
container port 3306 as host port 3307 on the loopback interface. Use
`MYSQL_DATABASE`, `MYSQL_USER`, and
`MYSQL_PASSWORD` for the MariaDB 10.4 container and application credentials,
and set `MYSQL_ROOT_PASSWORD` for the root account.

## Database commands

Run npm commands from the repository root. Database commands build the project
and load connection settings from `.env`.

| Command              | Purpose                                                                    |
| -------------------- | -------------------------------------------------------------------------- |
| `npm run db:migrate` | Apply pending migrations. Already applied migrations are skipped.          |
| `npm run db:seed`    | Insert missing sample data without replacing existing entries or progress. |
| `npm run db:revert`  | Reverse the most recently applied migration.                               |

Seeds include `example-warrior`, `example-mage`, skills and equipment with
provisional development values. Edit `seeds/gameSeed.ts` to define additional
sample data. Use a data migration to change existing entries. Run seeds sequentially;
validation errors identify the affected record and field, and failed inserts roll
back the entire seed transaction.

**Reverting the initial migration deletes all game tables and their data.**
Data otherwise persists in the `mariadb-data` Docker volume across container
restarts. Deleting the volume also deletes its data.

## Data model

| Tables                                        | Contents                                                                      |
| --------------------------------------------- | ----------------------------------------------------------------------------- |
| `classes`, `skills`, `class_skills`           | Class defaults, skill definitions and class assignments with required levels. |
| `item_templates`, `item_skills`               | Shared item definitions, attribute modifiers and granted skills.              |
| `equipment_slot_templates`, `character_slots` | Equipment positions, compatible types and character-owned slots.              |
| `player_characters`, `character_skills`       | Character state and individually learned player skills.                       |
| `item_instances`                              | Unique item copies with an owner and an optional equipment slot.              |
| `level_thresholds`                            | Cumulative experience required for each level.                                |

An item instance with `slot_id = NULL` belongs to the inventory. An equipped item
must reference a slot owned by the same character; each slot accepts one item.
Check item and slot type compatibility in the game logic. Remove owned item
instances before deleting a character, since occupied slots can prevent deletion.

Store base attributes on characters and calculate equipment bonuses separately.
Derive player levels from cumulative experience. The seeds use the thresholds
from `gameData.ts`; the game classes currently read that file directly.
Names and descriptions contain locale keys. IDs are case-sensitive.

## Level progression

Players start at level 1 with zero XP and reach a maximum of level 99. The curve
uses half the cumulative XP of [Old School RuneScape](https://oldschool.runescape.wiki/w/Experience),
rounded down. For a target level `L`, sum the floored terms for `n = 1` through
`L - 1`, then divide the total by eight and round down once:

```text
XP(L) = floor(sum(floor(n + 300 * 2^(n / 7))) / 8)
```

Keep the running sum unscaled; rounding each level's XP increment separately would
produce a different curve. `MAX_LEVEL` in `gameData.ts` defines the current cap,
and the generated thresholds are shared by player leveling and database seeds.

| Level | Total XP  |
| ----- | --------- |
| 1     | 0         |
| 2     | 41        |
| 3     | 87        |
| 4     | 138       |
| 50    | 50,666    |
| 92    | 3,258,626 |
| 99    | 6,517,215 |

Apply `npm run db:migrate` to replace existing database thresholds with this curve.
The threshold migration also populates new databases; `npm run db:seed` alone does
not update existing thresholds. Character XP stays unchanged, and levels are
derived from the new thresholds. For example, 150 XP now gives level 4 rather than
level 2. XP can continue accumulating beyond level 99 without raising the level.

Reverting this migration restores the previous thresholds (levels 1 through 4 at
0, 100, 200 and 300 XP) and preserves character XP. Migration values are a fixed
snapshot; future curve changes require another migration.

## TypeScript access

Load `.env` with Node's `--env-file=.env` option when starting the application.
The following imports are relative to this directory:

```ts
import { createDatabaseDataSource } from "./dataSource.ts";
import { CHARACTER_SCHEMA } from "./schemas/characters.ts";

const DATA_SOURCE = createDatabaseDataSource();
await DATA_SOURCE.initialize();
try {
  const CHARACTER = await DATA_SOURCE.getRepository(CHARACTER_SCHEMA).findOneOrFail({
    where: { id: "example-mage" },
    relations: { classDefinition: true, items: { template: true } }
  });
  console.log(CHARACTER);
} finally {
  await DATA_SOURCE.destroy();
}
```

Use `relations` to include linked records. Queries return data objects; map these
to game classes as needed. Load class skills through `CLASS_SKILL_SCHEMA` using
`classId` and check `requiredLevel` before granting access.

## Schema changes

Entity schemas in `schemas/` define the current database model. Migrations describe
changes to that structure; `InitialGameSchema` creates the initial game tables.

To add a column, update `DatabaseModels.ts` and the corresponding entity schema.
Create a migration in `migrations/` with a unique timestamp in its name and register
it in `dataSource.ts`. Implement the change in `up()` and its reversal in `down()`.
Run `npm run db:migrate` to apply pending migrations.

Keep previously applied migrations unchanged. Add a new migration for each further
change. If a migration fails, inspect the database before retrying: MariaDB schema
changes can commit before the entire migration completes.

## Tests

Run `npm run check` for linting, formatting, unit tests and the build. No running
database is required for this command.

For integration tests, create a separate empty database. Open a host terminal in
the repository root and connect using `MYSQL_ROOT_PASSWORD` when prompted:

```sh
docker compose -f .devcontainer/docker-compose.yml exec db mysql --user=root -p
```

Run the following SQL, replacing `game` with the configured `MYSQL_USER` if needed:

```sql
CREATE DATABASE totally_not_a_test CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
GRANT ALL PRIVILEGES ON totally_not_a_test.* TO 'game'@'%';
```

Add `TEST_DATABASE_NAME=totally_not_a_test` to `.env`, then run
`npm run test:database` inside the devcontainer. The database name must end in
`_test` and differ from `MYSQL_DATABASE`. Tests require an empty database and remove
their tables after completion.
