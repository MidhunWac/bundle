import type { Config } from "jest";

const config: Config = {
  projects: [
    {
      displayName: "backend",
      testMatch: ["<rootDir>/tests/backend/**/*.test.ts"],
      transform: {
        "^.+\\.tsx?$": [
          "ts-jest",
          {
            useESM: true,
            tsconfig: "tsconfig.json",
          },
        ],
      },
      extensionsToTreatAsEsm: [".ts"],
      moduleNameMapper: {
        "^(\\.{1,2}/.*)\\.js$": "$1",
      },
    },
    {
      displayName: "frontend",
      testEnvironment: "jsdom",
      testMatch: ["<rootDir>/tests/frontend/**/*.test.tsx"],
      transform: {
        "^.+\\.tsx?$": [
          "ts-jest",
          {
            useESM: true,
            tsconfig: "tsconfig.json",
          },
        ],
      },
      extensionsToTreatAsEsm: [".ts", ".tsx"],
      moduleNameMapper: {
        "^(\\.{1,2}/.*)\\.js$": "$1",
        "\\.(css|less|scss)$": "<rootDir>/tests/__mocks__/styleMock.ts",
        "@prisma/client": "<rootDir>/tests/__mocks__/prisma.ts",
      },
      setupFilesAfterEnv: ["@testing-library/jest-dom"],
    },
  ],
};

export default config;
