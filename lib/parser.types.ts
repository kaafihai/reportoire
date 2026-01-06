/**
 * TypeScript types for JUnit XML test results
 * Based on: https://github.com/jenkinsci/xunit-plugin/blob/master/src/main/resources/org/jenkinsci/plugins/xunit/types/model/xsd/junit-10.xsd
 */

/**
 * SUREFIRE_TIME format: (([0-9]{0,3},)*[0-9]{3}|[0-9]{0,3})*(\.[0-9]{0,3})?
 * Examples: "0.123", "1,234.567", "123"
 */
export type JunitSurefireTime = string;

/**
 * Rerun type used for rerun failures/errors and flaky failures/errors
 * Mixed content type - can contain text and/or child elements
 */
export type Rerun = TestCaseType & {
  type: string;
  stackTrace?: string;
  "system-out"?: string;
  "system-err"?: string;
};

/**
 * Failure | Error | Skipped
 */
export type TestCaseType = {
  _text?: string;
  type?: string;
  message?: string;
};

/**
 * Property key-value pair
 */
export interface Property {
  name: string; // required attribute
  value: string; // required attribute
}

/**
 * Collection of properties
 */
export interface Properties {
  property?: Property[];
}

/**
 * Individual test case
 */
export interface TestCase {
  // Required attributes
  name: string;

  // Optional attributes
  time?: string;
  classname?: string;
  group?: string;

  // Child elements - all optional, can appear multiple times
  skipped?: TestCaseType[];
  error?: TestCaseType[];
  failure?: TestCaseType[];
  rerunFailure?: Rerun[];
  rerunError?: Rerun[];
  flakyFailure?: Rerun[];
  flakyError?: Rerun[];
  "system-out"?: string[];
  "system-err"?: string[];
}

/**
 * Test suite containing test cases and/or nested test suites
 */
export interface TestSuite {
  // Required attributes
  name: string;
  tests: string;
  failures: string;
  errors: string;

  // Optional attributes
  group?: string;
  time?: JunitSurefireTime;
  skipped?: string;
  timestamp?: string;
  hostname?: string;
  id?: string;
  package?: string;
  file?: string;
  log?: string;
  url?: string;
  version?: string;

  // Child elements - all optional, can appear multiple times
  testsuite?: TestSuite[];
  properties?: Properties[];
  testcase?: TestCase[];
  "system-out"?: string[];
  "system-err"?: string[];
}

/**
 * Root element containing multiple test suites
 */
export interface TestSuites {
  // Optional attributes
  name?: string;
  time?: JunitSurefireTime;
  tests?: string;
  failures?: string;
  errors?: string;

  // Child elements
  testsuite?: TestSuite[];
}
