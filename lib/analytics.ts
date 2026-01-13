import * as duckdb from "@duckdb/duckdb-wasm";
import duckdb_wasm from "@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url";
import mvp_worker from "@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url";
import duckdb_wasm_eh from "@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url";
import eh_worker from "@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url";
import type { TestSuite, TestSuites } from "./parser.types";

const MANUAL_BUNDLES: duckdb.DuckDBBundles = {
  mvp: {
    mainModule: duckdb_wasm,
    mainWorker: mvp_worker,
  },
  eh: {
    mainModule: duckdb_wasm_eh,
    mainWorker: eh_worker,
  },
};

export interface Analytics {
  totalFiles: number;
  totalTests: number;
  totalPassed: number;
  totalFailed: number;
  totalErrors: number;
  totalSkipped: number;
  passRate: number;
  slowestTests: Array<{ name: string; time: number; classname?: string }>;
  suiteStats: Array<{
    suite: string;
    file_id: number;
    tests: number;
    failures: number;
    errors: number;
  }>;
  flakyTests: Array<{
    name: string;
    classname?: string;
    fileCount: number;
    passCount: number;
    failCount: number;
    errorCount: number;
  }>;
}

class AnalyticsEngine {
  private db: duckdb.AsyncDuckDB | null = null;
  private conn: duckdb.AsyncDuckDBConnection | null = null;

  async initialize() {
    const bundle = await duckdb.selectBundle(MANUAL_BUNDLES);
    const worker = new Worker(bundle.mainWorker!);
    const logger = new duckdb.ConsoleLogger(4);
    this.db = new duckdb.AsyncDuckDB(logger, worker);

    await this.db.instantiate(bundle.mainModule, bundle.pthreadWorker);
    this.conn = await this.db.connect();
  }

  async loadData(results: (TestSuite | TestSuites)[]) {
    if (!this.db || !this.conn) throw new Error("Database not initialized");

    await this.conn.query("DROP TABLE IF EXISTS test_suites");
    await this.conn.query("DROP TABLE IF EXISTS test_cases");

    const suites: any[] = [];
    const testCases: any[] = [];
    let caseId = 0;

    const processSuite = (
      suite: TestSuite,
      fileId: number,
      parentName?: string,
    ) => {
      const suiteName = parentName ? `${parentName}.${suite.name}` : suite.name;
      const suiteIdentifier = suite.timestamp || `file${fileId}`;
      const uniqueSuiteId = `${suiteName}-${suiteIdentifier}`;

      suites.push({
        id: uniqueSuiteId,
        file_id: fileId,
        name: suiteName,
        tests: parseInt(suite.tests) || 0,
        failures: parseInt(suite.failures) || 0,
        errors: parseInt(suite.errors) || 0,
        skipped: parseInt(suite.skipped || "0"),
        time: parseFloat(suite.time || "0"),
      });

      // Process test cases
      if (suite.testcase) {
        for (const testcase of suite.testcase) {
          caseId++;
          const status = testcase.failure?.length
            ? "failed"
            : testcase.error?.length
              ? "error"
              : testcase.skipped?.length
                ? "skipped"
                : "passed";

          const failureMsg =
            testcase.failure?.[0]?.message ||
            testcase.failure?.[0]?._text ||
            "";
          const errorMsg =
            testcase.error?.[0]?.message || testcase.error?.[0]?._text || "";
          const skippedMsg =
            testcase.skipped?.[0]?.message ||
            testcase.skipped?.[0]?._text ||
            "";

          testCases.push({
            id: caseId,
            file_id: fileId,
            suite_name: suiteName,
            name: testcase.name,
            classname: testcase.classname || "",
            time: parseFloat(testcase.time || "0"),
            status,
            failure_message: failureMsg,
            error_message: errorMsg,
            skipped_message: skippedMsg,
          });
        }
      }

      // Process nested test suites
      if (suite.testsuite) {
        for (const nestedSuite of suite.testsuite) {
          processSuite(nestedSuite, fileId, suiteName);
        }
      }
    };

    // Process all results
    for (let fileId = 0; fileId < results.length; fileId++) {
      const result = results[fileId];
      if ("testsuite" in result && result.testsuite) {
        for (const suite of result.testsuite) {
          processSuite(suite, fileId);
        }
      } else {
        processSuite(result as TestSuite, fileId);
      }
    }

    // Batch insert suites
    if (suites.length > 0) {
      await this.db!.registerFileText(
        "test_suites.json",
        JSON.stringify(suites),
      );
      await this.conn.insertJSONFromPath("test_suites.json", {
        name: "test_suites",
      });
    }

    // Batch insert test cases
    if (testCases.length > 0) {
      await this.db!.registerFileText(
        "test_cases.json",
        JSON.stringify(testCases),
      );
      await this.conn.insertJSONFromPath("test_cases.json", {
        name: "test_cases",
      });
    }
  }

  async getAnalytics(): Promise<Analytics> {
    if (!this.conn) throw new Error("Database not initialized");

    // Count unique files
    const fileCountResult = await this.conn.query(`
      SELECT COUNT(DISTINCT file_id) as file_count
      FROM test_cases
    `);
    const totalFiles = Number(fileCountResult.toArray()[0].file_count);

    // Total stats
    const totalResult = await this.conn.query(`
      SELECT
        COUNT(*) as total_tests,
        SUM(CASE WHEN status = 'passed' THEN 1 ELSE 0 END) as passed,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed,
        SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) as errors,
        SUM(CASE WHEN status = 'skipped' THEN 1 ELSE 0 END) as skipped
      FROM test_cases
    `);

    const totals = totalResult.toArray()[0];
    const totalTests = Number(totals.total_tests);
    const passed = Number(totals.passed);

    // Slowest tests
    const slowestResult = await this.conn.query(`
      SELECT name, classname, time
      FROM test_cases
      WHERE time > 0
      ORDER BY time DESC
      LIMIT 10
    `);

    // Suite stats
    const suiteResult = await this.conn.query(`
      SELECT
        suite_name as suite,
        file_id,
        COUNT(*) as tests,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failures,
        SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) as errors
      FROM test_cases
      GROUP BY suite_name, file_id
      ORDER BY tests DESC
    `);

    // Flaky tests - tests with same name but different results across files
    const flakyResult = await this.conn.query(`
      SELECT
        name,
        classname,
        COUNT(DISTINCT file_id) as file_count,
        SUM(CASE WHEN status = 'passed' THEN 1 ELSE 0 END) as pass_count,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as fail_count,
        SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) as error_count,
        COUNT(DISTINCT status) as distinct_statuses
      FROM test_cases
      GROUP BY name, classname
      HAVING COUNT(DISTINCT file_id) > 1 AND distinct_statuses > 1
      ORDER BY file_count DESC, name
    `);

    return {
      totalFiles,
      totalTests,
      totalPassed: passed,
      totalFailed: Number(totals.failed),
      totalErrors: Number(totals.errors),
      totalSkipped: Number(totals.skipped),
      passRate: totalTests > 0 ? (passed / totalTests) * 100 : 0,
      slowestTests: slowestResult.toArray().map((row: any) => ({
        name: row.name,
        classname: row.classname,
        time: Number(row.time),
      })),
      suiteStats: suiteResult.toArray().map((row: any) => ({
        suite: row.suite,
        file_id: Number(row.file_id),
        tests: Number(row.tests),
        failures: Number(row.failures),
        errors: Number(row.errors),
      })),
      flakyTests: flakyResult.toArray().map((row: any) => ({
        name: row.name,
        classname: row.classname,
        fileCount: Number(row.file_count),
        passCount: Number(row.pass_count),
        failCount: Number(row.fail_count),
        errorCount: Number(row.error_count),
      })),
    };
  }

  async getFilterOptions(): Promise<{
    statuses: string[];
    suites: string[];
  }> {
    if (!this.conn) throw new Error("Database not initialized");

    const statusResult = await this.conn.query(
      `SELECT DISTINCT status FROM test_cases ORDER BY status`,
    );
    const suiteResult = await this.conn.query(
      `SELECT DISTINCT suite_name FROM test_cases ORDER BY suite_name`,
    );

    return {
      statuses: statusResult.toArray().map((row: any) => row.status),
      suites: suiteResult.toArray().map((row: any) => row.suite_name),
    };
  }

  async filterTests(filters: {
    status?: string;
    suite?: string;
    name?: string;
  }): Promise<
    Array<{
      name: string;
      classname: string;
      suite_name: string;
      status: string;
      time: number;
      file_id: number;
    }>
  > {
    if (!this.conn) throw new Error("Database not initialized");

    const conditions: string[] = [];
    if (filters.status) {
      conditions.push(`status = '${filters.status.replace(/'/g, "''")}'`);
    }
    if (filters.suite) {
      conditions.push(`suite_name = '${filters.suite.replace(/'/g, "''")}'`);
    }
    if (filters.name) {
      conditions.push(`name ILIKE '%${filters.name.replace(/'/g, "''")}%'`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const query = `SELECT name, classname, suite_name, status, time, file_id FROM test_cases ${whereClause} ORDER BY name`;

    const result = await this.conn.query(query);
    return result.toArray().map((row: any) => ({
      name: row.name,
      classname: row.classname,
      suite_name: row.suite_name,
      status: row.status,
      time: Number(row.time),
      file_id: Number(row.file_id),
    }));
  }

  async clear() {
    if (!this.conn) return;
    await this.conn.query("DELETE FROM test_suites");
    await this.conn.query("DELETE FROM test_cases");
  }
}

export const analyticsEngine = new AnalyticsEngine();
