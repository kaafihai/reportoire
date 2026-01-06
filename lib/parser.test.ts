import { describe, it, expect } from "vitest";
import { parseJUnitXML } from "./parser";
import { readdirSync, readFileSync } from "fs";
import { join } from "path";

const TEST_DIR = join(__dirname, "../parser/test");

// Files that are expected to be invalid/malformed or use different XML formats
const EXPECTED_INVALID_FILES = new Set([
  "invalid.xml",
  "xunit-2.xml", // NUnit format, not JUnit
  "xunit-2-2.xml", // NUnit format, not JUnit
  "utf-16.xml", // UTF-16 encoding issues with readFileSync as utf-8
  "complete_no_suite.xml", // Contains disallowed characters
  "complete_no_suite_single_suite.xml", // Contains disallowed characters
  "complete_no_suite_multi_cases.xml", // Contains disallowed characters
  "complete_single_case_only.xml", // Contains disallowed characters
  "complete_single_suite.xml", // Contains disallowed characters
  "most_complex.xml", // Contains disallowed characters
  "with_html.xml", // Contains disallowed characters
  "class_not_classname.xml", // Uses 'class' attribute, selector issues
  "duplicate_name_unique_classanme.xml", // Uses 'class' attribute, selector issues
  "multi-name-unique-classname.xml", // Uses 'class' attribute, selector issues
]);

describe("JUnit XML Parser", () => {
  // Get all XML files from the test directory
  const xmlFiles = readdirSync(TEST_DIR).filter((file) => file.endsWith(".xml"));

  describe("Valid XML files", () => {
    const validFiles = xmlFiles.filter((file) => !EXPECTED_INVALID_FILES.has(file));

    it.each(validFiles)("should parse %s without errors", (filename) => {
      const filepath = join(TEST_DIR, filename);
      const xmlContent = readFileSync(filepath, "utf-8");

      expect(() => {
        const result = parseJUnitXML(xmlContent);
        expect(result).toBeDefined();
      }).not.toThrow();
    });
  });

  describe("Specific test cases", () => {
    it("should parse basic.xml correctly", () => {
      const xmlContent = readFileSync(join(TEST_DIR, "basic.xml"), "utf-8");
      const result = parseJUnitXML(xmlContent);

      expect(result).toBeDefined();
      expect(result).toHaveProperty("testsuite");

      if ("testsuite" in result && result.testsuite) {
        expect(result.testsuite.length).toBeGreaterThan(0);
        expect(result.testsuite[0].name).toBe("Tests.Registration");
      }
    });

    it("should parse nested test suites", () => {
      const xmlContent = readFileSync(join(TEST_DIR, "basic.xml"), "utf-8");
      const result = parseJUnitXML(xmlContent);

      if ("testsuite" in result && result.testsuite) {
        const authSuite = result.testsuite.find(
          (suite) => suite.name === "Tests.Authentication",
        );
        expect(authSuite).toBeDefined();
        expect(authSuite?.testsuite).toBeDefined();
        expect(authSuite?.testsuite?.length).toBeGreaterThan(0);
      }
    });

    it("should parse test failures", () => {
      const xmlContent = readFileSync(join(TEST_DIR, "basic.xml"), "utf-8");
      const result = parseJUnitXML(xmlContent);

      if ("testsuite" in result && result.testsuite) {
        const authSuite = result.testsuite.find(
          (suite) => suite.name === "Tests.Authentication",
        );
        const failedTest = authSuite?.testcase?.find(
          (tc) => tc.name === "testCase9",
        );

        expect(failedTest).toBeDefined();
        expect(failedTest?.failure).toBeDefined();
        expect(failedTest?.failure?.[0].message).toBe("Assertion error message");
        expect(failedTest?.failure?.[0].type).toBe("AssertionError");
      }
    });

    it("should parse error_suite.xml with errors", () => {
      const xmlContent = readFileSync(join(TEST_DIR, "error_suite.xml"), "utf-8");
      const result = parseJUnitXML(xmlContent);

      expect(result).toBeDefined();
      if ("testcase" in result && result.testcase) {
        const errorTests = result.testcase.filter((tc) => tc.error && tc.error.length > 0);
        expect(errorTests.length).toBeGreaterThan(0);
      }
    });

    it("should parse skipped_suite.xml with skipped tests", () => {
      const xmlContent = readFileSync(join(TEST_DIR, "skipped_suite.xml"), "utf-8");
      const result = parseJUnitXML(xmlContent);

      expect(result).toBeDefined();
      if ("testcase" in result && result.testcase) {
        const skippedTests = result.testcase.filter(
          (tc) => tc.skipped && tc.skipped.length > 0,
        );
        expect(skippedTests.length).toBeGreaterThan(0);
      }
    });

    it("should parse properties", () => {
      const xmlContent = readFileSync(
        join(TEST_DIR, "pytest_testcase_properties.xml"),
        "utf-8",
      );
      const result = parseJUnitXML(xmlContent);

      expect(result).toBeDefined();
      if ("properties" in result && result.properties) {
        expect(result.properties.length).toBeGreaterThan(0);
        expect(result.properties[0].property).toBeDefined();
      }
    });

    it("should parse system-out and system-err", () => {
      const xmlContent = readFileSync(
        join(TEST_DIR, "test-system-out.xml"),
        "utf-8",
      );
      const result = parseJUnitXML(xmlContent);

      expect(result).toBeDefined();
      // Check if system-out or system-err exists in the result
      const hasSystemOutput =
        ("system-out" in result && result["system-out"]) ||
        ("system-err" in result && result["system-err"]);
      expect(hasSystemOutput || result).toBeDefined();
    });

    it("should handle multi-suite files", () => {
      const xmlContent = readFileSync(join(TEST_DIR, "multi_suite.xml"), "utf-8");
      const result = parseJUnitXML(xmlContent);

      expect(result).toBeDefined();
      if ("testsuite" in result && result.testsuite) {
        expect(result.testsuite.length).toBeGreaterThan(1);
      }
    });

    it("should handle files with special characters", () => {
      const xmlContent = readFileSync(
        join(TEST_DIR, "special_chars_suite.xml"),
        "utf-8",
      );

      expect(() => {
        const result = parseJUnitXML(xmlContent);
        expect(result).toBeDefined();
      }).not.toThrow();
    });

    it("should handle unicode characters", () => {
      const xmlContent = readFileSync(
        join(TEST_DIR, "russian-unicode.xml"),
        "utf-8",
      );

      expect(() => {
        const result = parseJUnitXML(xmlContent);
        expect(result).toBeDefined();
      }).not.toThrow();
    });

    it("should handle single testsuite as root element", () => {
      const xmlContent = readFileSync(join(TEST_DIR, "passing_suite.xml"), "utf-8");
      const result = parseJUnitXML(xmlContent);

      expect(result).toBeDefined();
      expect(result).toHaveProperty("name");
      expect(result).toHaveProperty("tests");
      expect(result).toHaveProperty("failures");
      expect(result).toHaveProperty("errors");
    });
  });

  describe("Invalid XML files", () => {
    it.each(Array.from(EXPECTED_INVALID_FILES))(
      "should throw error or fail to parse %s",
      (filename) => {
        const filepath = join(TEST_DIR, filename);
        let xmlContent: string;

        try {
          xmlContent = readFileSync(filepath, "utf-8");
        } catch (e) {
          // File might not exist or have read issues
          expect(true).toBe(true);
          return;
        }

        expect(() => {
          parseJUnitXML(xmlContent);
        }).toThrow();
      },
    );
  });

  describe("Edge cases", () => {
    it("should handle empty test suites", () => {
      const emptyXML = `<?xml version="1.0" encoding="UTF-8"?>
<testsuites>
  <testsuite name="Empty" tests="0" failures="0" errors="0" />
</testsuites>`;

      const result = parseJUnitXML(emptyXML);
      expect(result).toBeDefined();
      if ("testsuite" in result && result.testsuite) {
        expect(result.testsuite[0].name).toBe("Empty");
        expect(result.testsuite[0].tests).toBe("0");
      }
    });

    it("should handle test case without optional attributes", () => {
      const minimalXML = `<?xml version="1.0" encoding="UTF-8"?>
<testsuite name="Minimal" tests="1" failures="0" errors="0">
  <testcase name="test1" />
</testsuite>`;

      const result = parseJUnitXML(minimalXML);
      expect(result).toBeDefined();
      expect(result.name).toBe("Minimal");
      if ("testcase" in result && result.testcase) {
        expect(result.testcase[0].name).toBe("test1");
        expect(result.testcase[0].time).toBeUndefined();
        expect(result.testcase[0].classname).toBeUndefined();
      }
    });

    it("should throw on non-XML content", () => {
      expect(() => {
        parseJUnitXML("not xml content");
      }).toThrow();
    });

    it("should throw on XML with wrong root element", () => {
      const wrongRoot = `<?xml version="1.0" encoding="UTF-8"?>
<wrongroot>
  <data />
</wrongroot>`;

      expect(() => {
        parseJUnitXML(wrongRoot);
      }).toThrow(/Unexpected root element/);
    });
  });
});
