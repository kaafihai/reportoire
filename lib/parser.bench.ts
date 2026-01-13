import { bench, beforeAll } from "vitest";
import { parseJUnitXML, parseXML } from "./parser";
import { analyticsEngine } from "./analytics";
import { EXPECTED_INVALID_FILES } from "../test/_meta";
// import { EXPECTED_INVALID_FILES } from "./parser.test";

// Import all XML files from the test directory
// @ts-expect-error
const xmlFiles = import.meta.glob("../test/*.xml", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

// Initialize analytics engine once before all benchmarks
beforeAll(async () => {
  await analyticsEngine.initialize();
});

// Process each XML file
Object.entries(xmlFiles).forEach(([filepath, xmlContent]) => {
  const filename = filepath.split("/").pop()!;

  // Benchmark large files
  if (!filename.includes("k8s")) {
    return;
  }

  let document: Document | null = null;
  bench(`Parse ${filename} as Document`, () => {
    try {
      document = parseXML(xmlContent);
    } catch (e) {}
  });

  let parsedOutput: ReturnType<typeof parseJUnitXML> | null = null;
  bench(`Parse JUnit properites on ${filename}`, () => {
    try {
      if (!document) {
        throw Error(`File ${filename} did not produce a document.`);
      }
      parsedOutput = parseJUnitXML(document);
    } catch (e) {
      console.error("");
    }
  });

  bench(`Load ${filename} into DuckDB`, async () => {
    try {
      if (!parsedOutput) {
        throw Error("Output not parsed");
      }
      await analyticsEngine.loadData([parsedOutput]);
    } catch (e) {}
  });
});
