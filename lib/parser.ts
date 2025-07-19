function castOrNull<T1, T2>(value: T1 | null, castFn: (v: T1) => T2): T2 | null {
    return value === null ? null : castFn(value);
}

type Root = {
    name: string;
    tests: number | null;
    failures: number | null;
    errors: number | null;
    skipped: number | null;
    assertions: number | null;
    time: number | null;
    timestamp: Date | null;

    children: TestSuite[];
}

function rootFromElement(element: Element): Root {
    let children = Array.from(element.children).filter(el => el.tagName === 'testsuite').map(suite => testSuiteFromElement(suite));

    return {
        name: element.getAttribute("name") || "Unnamed Root",
        tests: castOrNull(element.getAttribute("tests"), parseInt),
        failures: castOrNull(element.getAttribute("failures"), parseInt),
        errors: castOrNull(element.getAttribute("errors"), parseInt),
        skipped: castOrNull(element.getAttribute("skipped"), parseInt),
        assertions: castOrNull(element.getAttribute("assertions"), parseInt),
        time: castOrNull(element.getAttribute("time"), parseFloat),
        timestamp: castOrNull(element.getAttribute("timestamp"), (v) => new Date(v)),
        children
    };
}

function sum(iterable: Array<number>): number {
    return iterable.reduce((sum, value) => sum + value, 0);
}

export function aggregateField(suites: TestSuite[], field: 'tests' | 'failures' | 'errors' | 'skipped'): number {
    switch (field) {
        case 'tests':
            return sum(
                suites.map((suite) => {
                    if (suite.tests !== null) {
                        return suite.tests;
                    } else {
                        return aggregateField(suite.children, field) + suite.testCases.length
                    }
                })
            );
        case 'failures':
        case 'errors':
        case 'skipped':
            let singularOfField = field.replace(/s$/, '');
            return sum(
                suites.map((suite) => {
                    if (suite[field] !== null) {
                        return suite[field];
                    } else {
                        return aggregateField(suite.children, field) +
                            sum(suite.testCases.map((c) => c[singularOfField] !== null ? 1 : 0));
                    }
                })
            );
    }
}

type TestSuite = {
    name: string;
    tests: number | null;
    failures: number | null;
    errors: number | null;
    skipped: number | null;
    assertions: number | null;
    time: number | null;
    timestamp: Date | null;
    file: string | null;
    properties: Record<string, string>;
    systemOut: string | null;
    systemErr: string | null;

    children: TestSuite[];
    testCases: TestCase[];
}

function propertiesFromElement(element: Element): Record<string, string> {
    const properties: Record<string, string> = {};
    for (const prop of element.querySelectorAll("properties > property")) {
        const name = prop.getAttribute("name");
        if (name) {
            const value = prop.getAttribute("value") || prop.textContent?.trim() || "";
            if (name && value) {
                properties[name] = value;
            }
        }
    };
    return properties;
}


function testSuiteFromElement(element: Element): TestSuite {
    let children = Array.from(element.children).filter(el => el.tagName === 'testsuite').map(suite => testSuiteFromElement(suite));
    let testCases = Array.from(element.children).filter(el => el.tagName === 'testcase').map(tc => testCaseFromElement(tc));

    return {
        name: element.getAttribute("name") || "Unnamed Test Suite",
        tests: castOrNull(element.getAttribute("tests"), parseInt),
        failures: castOrNull(element.getAttribute("failures"), parseInt),
        errors: castOrNull(element.getAttribute("errors"), parseInt),
        skipped: castOrNull(element.getAttribute("skipped"), parseInt),
        assertions: castOrNull(element.getAttribute("assertions"), parseInt),
        time: castOrNull(element.getAttribute("time"), parseFloat),
        timestamp: castOrNull(element.getAttribute("timestamp"), (v) => new Date(v)),
        file: element.getAttribute("file"),
        systemOut: element.querySelector("system-out")?.textContent?.trim() || null,
        systemErr: element.querySelector("system-err")?.textContent?.trim() || null,
        properties: propertiesFromElement(element),
        children,
        testCases
    };
}

type TestCase = {
    name: string;
    className: string | null;
    assertions: number | null;
    time: number | null;
    file: string | null;
    line: number | null;

    properties: Record<string, string>;

    systemOut: string | null;
    systemErr: string | null;

    failure: Failure | null;
    error: Error | null;
    skipped: Skipped | null;
};

function testCaseFromElement(element: Element): TestCase {
    return {
        name: element.getAttribute("name") || "Unnamed Test Case",
        className: element.getAttribute("classname"),
        assertions: castOrNull(element.getAttribute("assertions"), parseInt),
        time: castOrNull(element.getAttribute("time"), parseFloat),
        file: element.getAttribute("file"),
        line: castOrNull(element.getAttribute("line"), parseInt),
        properties: propertiesFromElement(element),
        systemOut: castOrNull(element.querySelector("system-out"), (el) => el.textContent?.trim() || null),
        systemErr: castOrNull(element.querySelector("system-err"), (el) => el.textContent?.trim() || null),
        failure: castOrNull(element.querySelector("failure"), failureFromElement),
        error: castOrNull(element.querySelector("error"), errorFromElement),
        skipped: castOrNull(element.querySelector("skipped"), skippedFromElement)
    };
}

type Failure = {
    message: string | null;
    type: string | null;
    description: string | null;
}

function failureFromElement(element: Element): Failure {
    return {
        message: element.getAttribute("message"),
        type: element.getAttribute("type"),
        description: element.textContent?.trim() || null,
    };
}

type Error = {
    message: string | null;
    type: string | null;
    description: string | null;
}

function errorFromElement(element: Element): Failure {
    return {
        message: element.getAttribute("message"),
        type: element.getAttribute("type"),
        description: element.textContent?.trim() || null,
    };
}

type Skipped = {
    message: string | null;
}

function skippedFromElement(element: Element): Skipped {
    return {
        message: element.getAttribute("message") || null,
    };
}

export function parseJunit(xmlData: string) {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlData, "application/xml");

    const rootElement = xmlDoc.querySelector("testsuites");
    if (!rootElement) {
        throw new Error("Invalid XML format: No 'testsuites' element found.");
    }
    return rootFromElement(rootElement);
}
