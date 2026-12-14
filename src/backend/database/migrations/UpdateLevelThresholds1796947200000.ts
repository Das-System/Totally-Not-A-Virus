import type { MigrationInterface, QueryRunner } from "typeorm";

// Snapshot of floor(sum(floor(n + 300 * 2 ** (n / 7))) / 8) for levels 1 through 99.
// Keep applied migrations independent of future changes to gameData.ts.
const EXPERIENCE_THRESHOLDS: readonly number[] = [
    0, 41, 87, 138, 194, 256, 325, 400, 484, 577, 679, 792, 916, 1053, 1205, 1373, 1557, 1761, 1986,
    2235, 2509, 2812, 3145, 3514, 3921, 4370, 4865, 5412, 6015, 6681, 7416, 8228, 9123, 10112,
    11203, 12407, 13736, 15204, 16824, 18612, 20585, 22764, 25169, 27824, 30756, 33991, 37563,
    41507, 45860, 50666, 55972, 61830, 68297, 75436, 83318, 92020, 101627, 112233, 123943, 136871,
    151144, 166902, 184299, 203507, 224714, 248127, 273976, 302516, 334025, 368813, 407222, 449628,
    496447, 548139, 605210, 668221, 737790, 814600, 899404, 993034, 1096409, 1210543, 1336557,
    1475686, 1629297, 1798896, 1986147, 2192888, 2421147, 2673166, 2951415, 3258626, 3597814,
    3972307, 4385779, 4842288, 5346314, 5902803, 6517215
];

/** Replace configured thresholds while preserving every character's earned experience. */
export class UpdateLevelThresholds1796947200000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await this._replaceThresholds(queryRunner, EXPERIENCE_THRESHOLDS);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await this._replaceThresholds(queryRunner, [0, 100, 200, 300]);
    }

    private async _replaceThresholds(
        queryRunner: QueryRunner,
        thresholds: readonly number[]
    ): Promise<void> {
        // Use a transaction in both directions; DELETE avoids transient unique XP conflicts.
        await queryRunner.startTransaction();
        try {
            await queryRunner.query("DELETE FROM level_thresholds");
            await queryRunner.query(
                `INSERT INTO level_thresholds (level, experience) VALUES ${thresholds.map(() => "(?, ?)").join(", ")}`,
                thresholds.flatMap((experience, index) => [index + 1, experience])
            );
            await queryRunner.commitTransaction();
        } catch (error) {
            await queryRunner.rollbackTransaction();
            throw error;
        }
    }
}
