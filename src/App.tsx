import { useState, useEffect } from "react";
import { parseJUnitXML } from "../lib/parser";
import type { TestSuite, TestSuites } from "../lib/parser.types";
import { analyticsEngine, type Analytics } from "../lib/analytics";

function App() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parseResults, setParseResults] = useState<(TestSuite | TestSuites)[]>(
    [],
  );
  const [analytics, setAnalytics] = useState<Analytics | null>(null);

  useEffect(() => {
    setLoading(true);
    analyticsEngine
      .initialize()
      .then(() => setLoading(false))
      .catch((err) => {
        setError(`Failed to initialize analytics: ${err.message}`);
        setLoading(false);
      });
  }, []);

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setLoading(true);
    setError(null);

    try {
      const results: (TestSuite | TestSuites)[] = [];

      for (const file of Array.from(files)) {
        const text = await file.text();
        const json = parseJUnitXML(text);
        if (json) {
          results.push(json);
        }
      }

      const allResults = [...parseResults, ...results];
      setParseResults(allResults);

      await analyticsEngine.loadData(allResults);
      const newAnalytics = await analyticsEngine.getAnalytics();
      setAnalytics(newAnalytics);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse file");
    } finally {
      setLoading(false);
    }
  };

  const clearData = async () => {
    await analyticsEngine.clear();
    setParseResults([]);
    setAnalytics(null);
  };

  return (
    <>
      <header className="border-b py-4 px-6 bg-gray-50">
        <div className="text-lg font-mono font-semibold">reportoire</div>
        <div className="text-xs text-gray-600 mt-1"> JUnit Analytics</div>
      </header>

      <main className="py-8 px-6 max-w-7xl mx-auto">
        {/* File Upload Section */}
        <section className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-gray-700">
              Upload XML File(s)
            </label>
            {parseResults.length > 0 && (
              <button
                onClick={clearData}
                className="text-sm text-red-600 hover:text-red-700 font-medium"
              >
                Clear All
              </button>
            )}
          </div>
          <input
            type="file"
            accept=".xml,text/xml,application/xml"
            multiple
            onChange={handleFileUpload}
            disabled={loading}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
          />

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
              <strong>Error:</strong> {error}
            </div>
          )}

          {loading && (
            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-md text-blue-700 text-sm">
              <strong>Processing...</strong> Analyzing test results
            </div>
          )}
        </section>

        {/* Analytics Dashboard */}
        {analytics && (
          <section className="mb-8 space-y-6">
            <h2 className="text-2xl font-semibold">Analytics</h2>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 shadow-sm">
                <div className="text-sm text-blue-800">Files</div>
                <div className="text-2xl font-bold text-blue-700">
                  {analytics.totalFiles}
                </div>
              </div>
              <div className="bg-white p-4 rounded-lg border shadow-sm">
                <div className="text-sm text-gray-600">Total Tests</div>
                <div className="text-2xl font-bold">{analytics.totalTests}</div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200 shadow-sm">
                <div className="text-sm text-green-800">Passed</div>
                <div className="text-2xl font-bold text-green-700">
                  {analytics.totalPassed}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200 shadow-sm">
                <div className="text-sm text-red-800">Failed</div>
                <div className="text-2xl font-bold text-red-700">
                  {analytics.totalFailed}
                </div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200 shadow-sm">
                <div className="text-sm text-yellow-800">Errors</div>
                <div className="text-2xl font-bold text-yellow-700">
                  {analytics.totalErrors}
                </div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 shadow-sm">
                <div className="text-sm text-gray-800">Skipped</div>
                <div className="text-2xl font-bold text-gray-700">
                  {analytics.totalSkipped}
                </div>
              </div>
            </div>

            {/* Pass Rate */}
            <div className="bg-white p-6 rounded-lg border shadow-sm">
              <h3 className="text-lg font-semibold mb-4">Pass Rate</h3>
              <div className="flex items-center gap-4">
                <div className="flex-1 bg-gray-200 rounded-full h-4">
                  <div
                    className="bg-green-500 h-4 rounded-full transition-all"
                    style={{ width: `${analytics.passRate}%` }}
                  />
                </div>
                <div className="text-2xl font-bold">
                  {analytics.passRate.toFixed(1)}%
                </div>
              </div>
            </div>

            {/* Flaky Tests */}
            {analytics.flakyTests.length > 0 && (
              <div className="bg-white p-6 rounded-lg border shadow-sm">
                <h3 className="text-lg font-semibold mb-4">
                  Flaky Tests ({analytics.flakyTests.length})
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Tests with inconsistent results across multiple files
                </p>
                <div className="space-y-2">
                  {analytics.flakyTests.map((test, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between items-center py-2 border-b last:border-b-0"
                    >
                      <div className="flex-1">
                        <div className="font-medium text-sm">{test.name}</div>
                        {test.classname && (
                          <div className="text-xs text-gray-500">
                            {test.classname}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-4 font-mono text-xs">
                        <span className="text-gray-600">
                          {test.fileCount} files
                        </span>
                        {test.passCount > 0 && (
                          <span className="text-green-600">
                            ✓ {test.passCount}
                          </span>
                        )}
                        {test.failCount > 0 && (
                          <span className="text-red-600">✗ {test.failCount}</span>
                        )}
                        {test.errorCount > 0 && (
                          <span className="text-yellow-600">
                            ⚠ {test.errorCount}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Slowest Tests */}
            {analytics.slowestTests.length > 0 && (
              <div className="bg-white p-6 rounded-lg border shadow-sm">
                <h3 className="text-lg font-semibold mb-4">
                  Slowest Tests (Top 10)
                </h3>
                <div className="space-y-2">
                  {analytics.slowestTests.map((test, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between items-center py-2 border-b last:border-b-0"
                    >
                      <div className="flex-1">
                        <div className="font-medium text-sm">{test.name}</div>
                        {test.classname && (
                          <div className="text-xs text-gray-500">
                            {test.classname}
                          </div>
                        )}
                      </div>
                      <div className="font-mono text-sm font-semibold text-orange-600">
                        {test.time.toFixed(3)}s
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Suite Statistics */}
            {analytics.suiteStats.length > 0 && (
              <div className="bg-white p-6 rounded-lg border shadow-sm">
                <h3 className="text-lg font-semibold mb-4">Test Suite Stats</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 px-4 font-semibold">
                          Suite
                        </th>
                        <th className="text-right py-2 px-4 font-semibold">
                          Tests
                        </th>
                        <th className="text-right py-2 px-4 font-semibold">
                          Failures
                        </th>
                        <th className="text-right py-2 px-4 font-semibold">
                          Errors
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.suiteStats.map((suite, idx) => (
                        <tr key={idx} className="border-b last:border-b-0">
                          <td className="py-2 px-4">{suite.suite}</td>
                          <td className="py-2 px-4 text-right font-mono">
                            {suite.tests}
                          </td>
                          <td className="py-2 px-4 text-right font-mono text-red-600">
                            {suite.failures}
                          </td>
                          <td className="py-2 px-4 text-right font-mono text-yellow-600">
                            {suite.errors}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Empty State */}
        {parseResults.length === 0 && !loading && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📊</div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">
              No test results yet
            </h3>
            <p className="text-gray-600">
              Upload JUnit XML files to start analyzing your test results
            </p>
          </div>
        )}
      </main>
    </>
  );
}

export default App;
