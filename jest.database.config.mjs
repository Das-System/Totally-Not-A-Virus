import JEST_CONFIG from "./jest.config.mjs";

export default {
    ...JEST_CONFIG,
    testMatch: ["<rootDir>/testing/Database.integration.test.ts"],
    testPathIgnorePatterns: ["/node_modules/"]
};
