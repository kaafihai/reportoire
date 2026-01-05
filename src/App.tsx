import { useState } from "react";
import {
  StreamingXunitParserService,
  type ParseResult,
  type StatusCount,
  type TestSummary,
} from "../lib/streaming-parser-service";

function App() {
  const [service] = useState(() => new StreamingXunitParserService());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parseResults, setParseResults] = useState<ParseResult[]>([]);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);

  // Analytics state
  const [testSummary, setTestSummary] = useState<TestSummary | null>(null);
  const [statusCounts, setStatusCounts] = useState<StatusCount[]>([]);

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setLoading(true);
    setError(null);

    try {
      const results = await service.parseMultipleFiles(Array.from(files), {
        onProgress: (progress) => {
          console.log(`Progress: ${progress.percentComplete}%`);
        },
      });

      setParseResults((prev) => [...prev, ...results]);

      // Auto-select first file
      if (results.length > 0) {
        await loadFileAnalytics(results[0].fileId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse file");
    } finally {
      setLoading(false);
    }
  };

  const loadFileAnalytics = async (fileId: string) => {
    setSelectedFileId(fileId);

    try {
      const [summaries, status] = await Promise.all([
        service.getTestSummaryByFile(fileId),
        service.getStatusAggregation(fileId),
      ]);

      setTestSummary(summaries[0] || null);
      setStatusCounts(status);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load analytics",
      );
    }
  };

  return (
    <>
      <header className="border-b py-4 px-6 bg-gray-50">
        <div className="text-lg font-mono font-semibold">reportoire</div>
        <div className="text-xs text-gray-600 mt-1">
          DuckDB-Powered XUnit Analytics
        </div>
      </header>

      <main className="py-8 px-6 max-w-6xl mx-auto">
        {/* File Upload Section */}
        <section className="mb-8">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Upload XML File(s)
          </label>
          <input
            type="file"
            accept=".xml,text/xml,application/xml"
            multiple
            onChange={handleFileUpload}
            disabled={loading}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
          />

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md text-red-700">
              <strong>Error:</strong> {error}
            </div>
          )}

          {loading && (
            <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-md text-blue-700">
              <strong>Processing...</strong> Streaming XML to DuckDB
            </div>
          )}
        </section>

        {/* File List */}
        {parseResults.length > 0 && (
          <section className="mb-8">
            <h2 className="text-lg font-semibold mb-4">Uploaded Files</h2>
            <div className="space-y-2">
              {parseResults.map((result) => (
                <div
                  key={result.fileId}
                  onClick={() => loadFileAnalytics(result.fileId)}
                  className={`p-4 border rounded cursor-pointer transition-colors ${
                    selectedFileId === result.fileId
                      ? "bg-blue-50 border-blue-500"
                      : "bg-white hover:bg-gray-50"
                  }`}
                >
                  <div className="font-semibold">{result.fileId}</div>
                  <div className="text-sm text-gray-600 mt-1">
                    {result.totalSuites} suites, {result.totalCases} tests,{" "}
                    {result.totalFailures} failures
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    Parsed in {result.durationMs}ms
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Test Summary */}
        {selectedFileId && testSummary && (
          <section className="mb-8 p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Test Summary</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-gray-50 rounded">
                <div className="text-3xl font-bold text-blue-600">
                  {testSummary.total_tests}
                </div>
                <div className="text-sm text-gray-600 mt-1">Total Tests</div>
              </div>
              <div className="p-4 bg-green-50 rounded">
                <div className="text-3xl font-bold text-green-600">
                  {testSummary.total_tests -
                    testSummary.total_failures -
                    testSummary.total_errors -
                    testSummary.total_skipped}
                </div>
                <div className="text-sm text-gray-600 mt-1">Passed</div>
              </div>
              <div className="p-4 bg-red-50 rounded">
                <div className="text-3xl font-bold text-red-600">
                  {testSummary.total_failures}
                </div>
                <div className="text-sm text-gray-600 mt-1">Failures</div>
              </div>
              <div className="p-4 bg-yellow-50 rounded">
                <div className="text-3xl font-bold text-yellow-600">
                  {testSummary.total_skipped}
                </div>
                <div className="text-sm text-gray-600 mt-1">Skipped</div>
              </div>
            </div>
          </section>
        )}

        {/* Status Breakdown */}
        {selectedFileId && statusCounts.length > 0 && (
          <section className="mb-8 p-6 bg-white border border-gray-200 rounded-lg shadow-sm">
            <h2 className="text-lg font-semibold mb-4">
              Status Breakdown (by Test Case)
            </h2>
            <div className="space-y-2">
              {statusCounts.map((stat) => (
                <div
                  key={stat.status}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-3 h-3 rounded-full ${
                        stat.status === "PASSED"
                          ? "bg-green-500"
                          : stat.status === "FAILED"
                            ? "bg-red-500"
                            : stat.status === "SKIPPED"
                              ? "bg-yellow-500"
                              : "bg-gray-500"
                      }`}
                    />
                    <span className="font-semibold">{stat.status}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-sm text-gray-600">
                      {stat.count} test{stat.count !== 1 ? "s" : ""}
                    </div>
                    <div className="text-sm text-gray-600">
                      {stat.total_time?.toFixed(2)}s total
                    </div>
                  </div>
                </div>
              ))}
            </div>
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
              Upload XML files to start analyzing your test results with DuckDB
            </p>
          </div>
        )}
      </main>
    </>
  );
}

export default App;
