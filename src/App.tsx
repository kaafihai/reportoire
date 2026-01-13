import { useState, useEffect, useRef } from "react";
import { parseJUnitXML, parseXML } from "../lib/parser";
import type { TestSuite, TestSuites } from "../lib/parser.types";
import { analyticsEngine, type Analytics } from "../lib/analytics";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@kaafihai/react/components/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@kaafihai/react/components/table";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@kaafihai/react/components/chart";
import { Spinner } from "@kaafihai/react/components/spinner";
import { Bar, BarChart, XAxis, YAxis } from "recharts";
import { FilterDialog } from "./components/FilterDialog";
import { Button } from "@kaafihai/react/components/button";
import { FileSearchIcon, XIcon } from "@phosphor-icons/react";

function App() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parseResults, setParseResults] = useState<(TestSuite | TestSuites)[]>(
    [],
  );
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [filterDialogData, setFilterDialogData] = useState<
    { name?: string; suite?: string; status?: string } | undefined
  >(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLoading(true);
    analyticsEngine
      .initialize()
      .then(() => setLoading(false))
      .catch((err) => {
        setError(`Failed to initialize analytics: ${err.message}`);
        setLoading(false);
      });
    return () => {analyticsEngine.clear()}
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
        const doc = parseXML(text);
        const json = parseJUnitXML(doc);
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
      <header className="flex items-center justify-between border-b pb-4">
        <h1 className="font-mono text-2xl tracking-tighter">reportoire</h1>
        {parseResults.length > 0 && !loading && (
          <div className="flex justify-end gap-4">
            <Button onClick={() => setFilterDialogData({})}>
              <FileSearchIcon /> Search
            </Button>
            <Button onClick={clearData}>
              <XIcon />
              Clear All
            </Button>
          </div>
        )}
      </header>

      <main className="mx-auto my-8">
        {analytics && (
          <section className="space-y-8">
            <div className="grid grid-cols-2 xl:grid-cols-7 gap-4">
              {([
                "totalFiles",
                "totalTests",
                "totalPassed",
                "totalFailed",
                "totalErrors",
                "totalSkipped",
              ] satisfies (keyof Analytics)[]).map((x) => {
                return (
                  <Card>
                    <CardHeader>
                      <CardDescription>
                        {x.replace("total", "")}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <h2>{Intl.NumberFormat().format(analytics[x])}</h2>
                    </CardContent>
                  </Card>
                );
              })}
              {/* Pass Rate */}
              <Card>
                <CardHeader>
                  <CardDescription>Pass Rate</CardDescription>
                </CardHeader>
                <CardContent>
                  <h2>
                    {analytics.passRate.toFixed(1)}
                    <span className="text-sm">%</span>
                  </h2>
                </CardContent>
              </Card>
            </div>

            {/* Flaky Tests */}
            {analytics.flakyTests.length > 0 && (
              <Card>
                <h3>Flaky Tests ({analytics.flakyTests.length})</h3>
                <p>Tests with inconsistent results across multiple files</p>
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
                          <span className="text-red-600">
                            ✗ {test.failCount}
                          </span>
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
              </Card>
            )}

            {/* Slowest Tests */}
            {analytics.slowestTests.length > 0 && (
              <Card>
                <CardHeader>
                  <CardDescription>Slow Tests</CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer
                    config={{
                      time: {
                        label: "Time (seconds)",
                        color: "hsl(var(--chart-1))",
                      },
                    }}
                    className="h-[300px] w-full"
                  >
                    <BarChart
                      accessibilityLayer
                      data={analytics.slowestTests.map((test) => ({
                        name: test.name,
                        time: test.time,
                        classname: test.classname,
                      }))}
                      layout="vertical"
                      margin={{ left: 0, right: 0 }}
                    >
                      <XAxis type="number" />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={1}
                        tick={{ fontSize: 0 }}
                      />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar
                        dataKey="time"
                        fill="var(--color-primary-200)"
                        onClick={(data: any) => {
                          setFilterDialogData({ name: data.name });
                        }}
                        style={{ cursor: "pointer" }}
                      />
                    </BarChart>
                  </ChartContainer>
                </CardContent>
              </Card>
            )}

            {/* Suite Statistics */}
            {analytics.suiteStats.length > 0 && (
              <Card>
                <CardHeader>
                  <CardDescription>Test Suites</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table className="w-full">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Suite</TableHead>
                        <TableHead>Tests</TableHead>
                        <TableHead>Failures</TableHead>
                        <TableHead>Errors</TableHead>
                        <TableHead>File ID</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analytics.suiteStats.map((suite, idx) => (
                        <TableRow key={idx}>
                          <TableCell>{suite.suite}</TableCell>
                          <TableCell>{suite.tests}</TableCell>
                          <TableCell>{suite.failures}</TableCell>
                          <TableCell>{suite.errors}</TableCell>
                          <TableCell>{suite.file_id}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </section>
        )}

        {/* Loading */}
        {loading && (
          <div className="h-96 flex justify-center items-center">
            <Spinner />
          </div>
        )}

        {error && (
          <div className="h-96 bg-foreground/10 flex justify-center items-center">
            <strong>Error:</strong> {error}
          </div>
        )}

        {/* Empty State */}
        {parseResults.length === 0 && !loading && (
          <Button
            className="h-96 w-full justify-center"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
          >
            <span className="flex flex-col items-center justify-center py-12">
              <h3>No reports yet</h3>
              <p className="opacity-80 font-normal mt-2">
                Click here to upload JUnit format XML files to start analyzing
                your test results
              </p>
            </span>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xml,text/xml,application/xml"
              multiple
              onChange={handleFileUpload}
              disabled={loading}
              className="hidden"
            />
          </Button>
        )}

        {/* Filter Dialog */}
        <FilterDialog
          initialData={filterDialogData}
          onClose={() => setFilterDialogData(undefined)}
        />
      </main>
    </>
  );
}

export default App;
