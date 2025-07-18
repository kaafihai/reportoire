class Root {
    constructor(element) {
        this.name = element.getAttribute("name") || "Root";
        this.children = Array.from(element.children).filter(el => el.tagName === 'testsuite').map(suite => new TestSuite(suite));
        console.log(this.children);

        let timeAttr = element.getAttribute("time");
        this.time = timeAttr ? parseFloat(timeAttr) : null;
    }

    countFailures() {
        return this.children.map(suite => suite.countFailures()).reduce((count, failures) => count + failures, 0);
    }

    countTests() {
        console.log(this.children);
        return this.children.reduce((count, suite) => {
            return count + suite.countTests();
        }, 0);
    }

    getTotalTime() {
        return this.time ? this.time : this.children.reduce((total, suite) => {
            return total + suite.getTotalTime();
        }, 0);
    }
}

class TestSuite {
    constructor(element) {
        this.name = element.getAttribute("name") || "Unnamed Suite";
        this.children = Array.from(element.children).filter(el => el.tagName === 'testsuite').map(suite => new TestSuite(suite));
        this.testCases = Array.from(element.children).filter(el => el.tagName === 'testcase').map(test => new TestCase(test));

        let timeAttr = element.getAttribute("time");
        this.time = timeAttr ? parseFloat(timeAttr) : null;
    }

    countFailures() {
        return this.testCases.reduce((count, testCase) => {
            return count + (testCase.failure ? 1 : 0);
        }, 0);
    }

    countTests() {
        return this.testCases.length + this.children.reduce((count, suite) => count + suite.countTests(), 0);
    }

    getTotalTime() {
        return this.time ? this.time : this.testCases.reduce((total, testCase) => {
            return total + (testCase.time || 0);
        }, 0) + this.children.reduce((total, suite) => {
            return total + suite.getTotalTime();
        }, 0);
    }
}

class TestCase {
    constructor(element) {
        this.name = element.getAttribute("name") || "Unnamed Test Case";
        this.className = element.getAttribute("classname") || "Unknown Class";
        this.time = parseFloat(element.getAttribute("time") || "0");

        let failure = element.querySelector("failure");
        this.failure = failure ? new Failure(failure) : null;
    }
}

class Failure {
    constructor(element) {
        this.message = element.getAttribute("message") || "No message";
        this.type = element.getAttribute("type") || "Unknown Type";
        this.stackTrace = element.textContent.trim() || null;
    }
}

export function parseJunit(xmlData: string) {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlData, "application/xml");
    console.log(xmlDoc);

    const rootElement = xmlDoc.querySelector("testsuites");
    if (!rootElement) {
        throw new Error("Invalid XML format: No 'testsuites' element found.");
    }
    return new Root(rootElement);
}