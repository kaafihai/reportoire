import type {
  TestSuites,
  TestSuite,
  TestCase,
  Properties,
  Property,
  TestCaseType,
  Rerun,
} from "./parser.types.ts";

/**
 * Parse JUnit XML string into typed objects
 */
export function parseJUnitXML(doc: Document): TestSuites | TestSuite {
  // const doc = parseXML(xmlString);

  // Check for parsing errors
  const parserError = doc.querySelector("parsererror");
  if (parserError) {
    throw new Error(`XML parsing error: ${parserError.textContent}`);
  }

  const root = doc.documentElement;

  if (root.tagName === "testsuites") {
    return parseTestSuites(root);
  } else if (root.tagName === "testsuite") {
    return parseTestSuite(root);
  } else {
    throw new Error(`Unexpected root element: ${root.tagName}`);
  }
}

export function parseXML(xmlString: string) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, "text/xml");
  return doc;
}

function parseTestSuites(element: Element): TestSuites {
  const testsuites: TestSuites = {};

  // Parse attributes
  if (element.hasAttribute("name"))
    testsuites.name = element.getAttribute("name")!;
  if (element.hasAttribute("time"))
    testsuites.time = element.getAttribute("time")!;
  if (element.hasAttribute("tests"))
    testsuites.tests = element.getAttribute("tests")!;
  if (element.hasAttribute("failures"))
    testsuites.failures = element.getAttribute("failures")!;
  if (element.hasAttribute("errors"))
    testsuites.errors = element.getAttribute("errors")!;

  // Parse child testsuite elements
  const testsuiteElements = Array.from(
    element.querySelectorAll(":scope > testsuite"),
  );
  if (testsuiteElements.length > 0) {
    testsuites.testsuite = testsuiteElements.map(parseTestSuite);
  }

  return testsuites;
}

function parseTestSuite(element: Element): TestSuite {
  const testsuite: TestSuite = {
    name: element.getAttribute("name")!,
    tests: element.getAttribute("tests")!,
    failures: element.getAttribute("failures")!,
    errors: element.getAttribute("errors")!,
  };

  // Parse optional attributes
  if (element.hasAttribute("group"))
    testsuite.group = element.getAttribute("group")!;
  if (element.hasAttribute("time"))
    testsuite.time = element.getAttribute("time")!;
  if (element.hasAttribute("skipped"))
    testsuite.skipped = element.getAttribute("skipped")!;
  if (element.hasAttribute("timestamp"))
    testsuite.timestamp = element.getAttribute("timestamp")!;
  if (element.hasAttribute("hostname"))
    testsuite.hostname = element.getAttribute("hostname")!;
  if (element.hasAttribute("id")) testsuite.id = element.getAttribute("id")!;
  if (element.hasAttribute("package"))
    testsuite.package = element.getAttribute("package")!;
  if (element.hasAttribute("file"))
    testsuite.file = element.getAttribute("file")!;
  if (element.hasAttribute("log")) testsuite.log = element.getAttribute("log")!;
  if (element.hasAttribute("url")) testsuite.url = element.getAttribute("url")!;
  if (element.hasAttribute("version"))
    testsuite.version = element.getAttribute("version")!;

  // Parse child elements
  const childTestsuites = Array.from(
    element.querySelectorAll(":scope > testsuite"),
  );
  if (childTestsuites.length > 0) {
    testsuite.testsuite = childTestsuites.map(parseTestSuite);
  }

  const propertiesElements = Array.from(
    element.querySelectorAll(":scope > properties"),
  );
  if (propertiesElements.length > 0) {
    testsuite.properties = propertiesElements.map(parseProperties);
  }

  const testcaseElements = Array.from(
    element.querySelectorAll(":scope > testcase"),
  );
  if (testcaseElements.length > 0) {
    testsuite.testcase = testcaseElements.map(parseTestCase);
  }

  const systemOutElements = Array.from(
    element.querySelectorAll(":scope > system-out"),
  );
  if (systemOutElements.length > 0) {
    testsuite["system-out"] = systemOutElements.map(
      (el) => el.textContent || "",
    );
  }

  const systemErrElements = Array.from(
    element.querySelectorAll(":scope > system-err"),
  );
  if (systemErrElements.length > 0) {
    testsuite["system-err"] = systemErrElements.map(
      (el) => el.textContent || "",
    );
  }

  return testsuite;
}

function parseTestCase(element: Element): TestCase {
  const testcase: TestCase = {
    name: element.getAttribute("name")!,
  };

  // Parse optional attributes
  if (element.hasAttribute("time"))
    testcase.time = element.getAttribute("time")!;
  if (element.hasAttribute("classname"))
    testcase.classname = element.getAttribute("classname")!;
  if (element.hasAttribute("group"))
    testcase.group = element.getAttribute("group")!;

  // Parse child elements
  const skippedElements = Array.from(
    element.querySelectorAll(":scope > skipped"),
  );
  if (skippedElements.length > 0) {
    testcase.skipped = skippedElements.map(parseSkipped);
  }

  const errorElements = Array.from(element.querySelectorAll(":scope > error"));
  if (errorElements.length > 0) {
    testcase.error = errorElements.map(parseError);
  }

  const failureElements = Array.from(
    element.querySelectorAll(":scope > failure"),
  );
  if (failureElements.length > 0) {
    testcase.failure = failureElements.map(parseFailure);
  }

  const rerunFailureElements = Array.from(
    element.querySelectorAll(":scope > rerunFailure"),
  );
  if (rerunFailureElements.length > 0) {
    testcase.rerunFailure = rerunFailureElements.map(parseRerunType);
  }

  const rerunErrorElements = Array.from(
    element.querySelectorAll(":scope > rerunError"),
  );
  if (rerunErrorElements.length > 0) {
    testcase.rerunError = rerunErrorElements.map(parseRerunType);
  }

  const flakyFailureElements = Array.from(
    element.querySelectorAll(":scope > flakyFailure"),
  );
  if (flakyFailureElements.length > 0) {
    testcase.flakyFailure = flakyFailureElements.map(parseRerunType);
  }

  const flakyErrorElements = Array.from(
    element.querySelectorAll(":scope > flakyError"),
  );
  if (flakyErrorElements.length > 0) {
    testcase.flakyError = flakyErrorElements.map(parseRerunType);
  }

  const systemOutElements = Array.from(
    element.querySelectorAll(":scope > system-out"),
  );
  if (systemOutElements.length > 0) {
    testcase["system-out"] = systemOutElements.map(
      (el) => el.textContent || "",
    );
  }

  const systemErrElements = Array.from(
    element.querySelectorAll(":scope > system-err"),
  );
  if (systemErrElements.length > 0) {
    testcase["system-err"] = systemErrElements.map(
      (el) => el.textContent || "",
    );
  }

  return testcase;
}

function parseProperties(element: Element): Properties {
  const properties: Properties = {};

  const propertyElements = Array.from(
    element.querySelectorAll(":scope > property"),
  );
  if (propertyElements.length > 0) {
    properties.property = propertyElements.map(parseProperty);
  }

  return properties;
}

function parseProperty(element: Element): Property {
  return {
    name: element.getAttribute("name")!,
    value: element.getAttribute("value")!,
  };
}

function parseFailure(element: Element): TestCaseType {
  const failure: TestCaseType = {};

  // Get text content (mixed content support)
  const textContent = getDirectTextContent(element);
  if (textContent) failure._text = textContent;

  if (element.hasAttribute("type"))
    failure.type = element.getAttribute("type")!;
  if (element.hasAttribute("message"))
    failure.message = element.getAttribute("message")!;

  return failure;
}

function parseError(element: Element): TestCaseType {
  const error: TestCaseType = {};

  // Get text content (mixed content support)
  const textContent = getDirectTextContent(element);
  if (textContent) error._text = textContent;

  if (element.hasAttribute("type")) error.type = element.getAttribute("type")!;
  if (element.hasAttribute("message"))
    error.message = element.getAttribute("message")!;

  return error;
}

function parseSkipped(element: Element): TestCaseType {
  const skipped: TestCaseType = {};

  // Get text content (mixed content support)
  const textContent = getDirectTextContent(element);
  if (textContent) skipped._text = textContent;

  if (element.hasAttribute("type"))
    skipped.type = element.getAttribute("type")!;
  if (element.hasAttribute("message"))
    skipped.message = element.getAttribute("message")!;

  return skipped;
}

function parseRerunType(element: Element): Rerun {
  const rerun: Rerun = {
    type: element.getAttribute("type")!,
  };

  // Get text content (mixed content support)
  const textContent = getDirectTextContent(element);
  // @ts-expect-error
  if (textContent) rerun._text = textContent;

  if (element.hasAttribute("message"))
    rerun.message = element.getAttribute("message")!;

  // Parse child elements
  const stackTrace = element.querySelector(":scope > stackTrace");
  if (stackTrace) rerun.stackTrace = stackTrace.textContent || undefined;

  const systemOut = element.querySelector(":scope > system-out");
  if (systemOut) rerun["system-out"] = systemOut.textContent || undefined;

  const systemErr = element.querySelector(":scope > system-err");
  if (systemErr) rerun["system-err"] = systemErr.textContent || undefined;

  return rerun;
}

/**
 * Get direct text content of an element (excluding child element text)
 * This is for mixed content support where text can appear alongside child elements
 */
function getDirectTextContent(element: Element): string | undefined {
  let text = "";
  for (const node of Array.from(element.childNodes)) {
    if (
      node.nodeType === Node.TEXT_NODE ||
      node.nodeType === Node.CDATA_SECTION_NODE
    ) {
      text += node.textContent;
    }
  }
  text = text.trim();
  return text || undefined;
}
