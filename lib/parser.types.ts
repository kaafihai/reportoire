/**
 * TypeScript types for JUnit XML test results
 * Based on: https://github.com/jenkinsci/xunit-plugin/blob/master/src/main/resources/org/jenkinsci/plugins/xunit/types/model/xsd/junit-10.xsd
 * Also supports Apache Maven Surefire XSD version 3.0.2
 */

/**
 * SUREFIRE_TIME format: (([0-9]{0,3},)*[0-9]{3}|[0-9]{0,3})*(\.[0-9]{0,3})?
 * Examples: "0.123", "1,234.567", "123"
 */
export type JunitSurefireTime = string;

/**
 * Rerun type used for rerun failures and flaky failures/errors
 * Contains stackTrace (required) and optional system-out/system-err elements
 */
export type Rerun = {
  message?: string;
  type?: string;
  stackTrace?: string; // required in XSD sequence
  "system-out"?: string;
  "system-err"?: string;
};

/**
 * Empty rerun error type (has no content in XSD)
 */
export type RerunError = {
  // Empty complexType in XSD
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
export type Property = {
  name: string; // required attribute
  value: string; // required attribute
};

/**
 * Collection of properties
 */
export type Properties = {
  property?: Property[];
};

/**
 * Individual test case
 */
export type TestCase = {
  // Required attributes
  name: string;
  time?: string; // required in Maven Surefire XSD 3.0.2

  // Optional attributes
  classname?: string;
  group?: string;

  // Child elements - all optional, can appear multiple times
  skipped?: TestCaseType[]; // maxOccurs="1" in XSD, but array allows 0-1
  error?: TestCaseType[]; // maxOccurs="1" in XSD, but array allows 0-1
  failure?: TestCaseType[]; // maxOccurs="unbounded"
  rerunFailure?: Rerun[]; // maxOccurs="unbounded"
  rerunError?: RerunError[]; // maxOccurs="unbounded", empty complexType
  flakyFailure?: Rerun[]; // maxOccurs="unbounded"
  flakyError?: Rerun[]; // maxOccurs="unbounded"
  "system-out"?: string[];
  "system-err"?: string[];
};

/**
 * Test suite containing test cases and/or nested test suites
 */
export type TestSuite = {
  // Required attributes
  name: string;
  tests: string;
  failures: string;
  errors: string;

  // Optional attributes
  group?: string;
  time?: JunitSurefireTime;
  skipped?: string; // required in Maven Surefire XSD 3.0.2, optional for compatibility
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
};

/**
 * Root element containing multiple test suites
 */
export type TestSuites = {
  // Optional attributes
  name?: string;
  time?: JunitSurefireTime;
  tests?: string;
  failures?: string;
  errors?: string;

  // Child elements
  testsuite?: TestSuite[];
};
