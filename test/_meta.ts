// Files that are expected to be invalid/malformed or use different XML formats
export const EXPECTED_INVALID_FILES = new Set([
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
