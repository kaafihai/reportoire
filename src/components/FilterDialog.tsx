import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@kaafihai/react/components/dialog";
import { Input } from "@kaafihai/react/components/input";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@kaafihai/react/components/dropdown-menu";
import { analyticsEngine } from "../../lib/analytics";
import { RecordIcon, StackIcon } from "@phosphor-icons/react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@kaafihai/react/components/table";
import { useDebounce } from "@uidotdev/usehooks";

type Filters = {
  name: string;
  suite: string;
  status: string;
};

interface FilterDialogProps {
  initialData?: Partial<Filters>;
  onClose?: () => void;
}

export function FilterDialog({ initialData, onClose }: FilterDialogProps) {
  const [open, setOpen] = useState(false);
  const [filters, setFilters] = useState<Filters>({
    status: initialData?.status ?? "",
    suite: initialData?.suite ?? "",
    name: initialData?.name ?? "",
  });
  const [filterOptions, setFilterOptions] = useState<{
    statuses: string[];
    suites: string[];
  } | null>(null);
  const [filterResults, setFilterResults] = useState<Array<{
    name: string;
    classname: string;
    suite_name: string;
    status: string;
    time: number;
    file_id: number;
  }> | null>(null);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const resultsPerPage = 50;

  const debouncedFilters = useDebounce(filters, 500);

  // Open dialog when initialData is provided
  useEffect(() => {
    if (initialData) {
      setFilters({
        status: initialData.status ?? "",
        suite: initialData.suite ?? "",
        name: initialData.name ?? "",
      });
      setOpen(true);
    }
  }, [initialData]);

  // Fetch filter options when dialog opens
  useEffect(() => {
    const fetchFilterOptions = async () => {
      try {
        const options = await analyticsEngine.getFilterOptions();
        setFilterOptions(options);
      } catch (err) {
        setFilterOptions(null);
      }
    };

    if (open) {
      fetchFilterOptions();
    }
  }, [open]);

  const handleFilter = async () => {
    setFilterError(null);
    try {
      const results = await analyticsEngine.filterTests({
        ...filters,
      });
      setFilterResults(results);
    } catch (err) {
      setFilterError(err instanceof Error ? err.message : "Filter failed");
      setFilterResults(null);
    }
  };

  // Auto-search when debounced filters change
  useEffect(() => {
    if (!open) return;
    setCurrentPage(1); // Reset to first page on filter change
    handleFilter();
  }, [debouncedFilters, open]);

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      setFilters({ status: "", suite: "", name: "" });
      if (onClose) {
        onClose();
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="w-full h-full overflow-y-auto space-y-8">
        <DialogHeader>
          <DialogTitle>Search Tests</DialogTitle>
        </DialogHeader>

        {filterError && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm">
            <strong>Error:</strong> {filterError}
          </div>
        )}

        <div className="flex flex-row items-center gap-4">
          <div className="grow space-y-2">
            {/*<Label htmlFor="test-name">Test Name</Label>*/}
            <Input
              id="test-name"
              type="text"
              value={filters.name}
              onChange={(e) => setFilters({ ...filters, name: e.target.value })}
              placeholder="Search by name..."
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger className={"btn btn--primary"}>
              <RecordIcon />
              Status
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuRadioGroup
                value={filters.status}
                onValueChange={(v) => setFilters({ ...filters, status: v })}
              >
                <DropdownMenuRadioItem value={""}>All</DropdownMenuRadioItem>
                {filterOptions?.statuses.map((status) => (
                  <DropdownMenuRadioItem
                    key={status}
                    value={status}
                    className={"uppercase"}
                  >
                    {status}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger className={"btn btn--primary"}>
              <StackIcon />
              Suites
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuRadioGroup
                value={filters.suite}
                onValueChange={(v) => setFilters({ ...filters, suite: v })}
              >
                <DropdownMenuRadioItem value={filters.suite === ""}>
                  All
                </DropdownMenuRadioItem>
                {filterOptions?.suites.map((suite) => (
                  <DropdownMenuRadioItem key={suite} value={suite}>
                    {suite}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {!filterResults && (
          <div className="h-96 bg-foreground/10 flex items-center justify-center">
            No results
          </div>
        )}

        {filterResults && (
          <div className="mt-6">
            <div className="text-sm mb-2">
              Found {filterResults.length} test
              {filterResults.length !== 1 ? "s" : ""}
            </div>
            <div className="overflow-auto max-h-96 border">
              <Table>
                <TableHeader className="sticky top-0 bg-background">
                  <TableRow>
                    <TableHead className="max-w-48">Test Name</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Suite</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>File</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filterResults
                    .slice(
                      (currentPage - 1) * resultsPerPage,
                      currentPage * resultsPerPage,
                    )
                    .map((test, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="max-w-48 break-words">{test.name}</TableCell>
                        <TableCell>{test.classname || "-"}</TableCell>
                        <TableCell>{test.suite_name}</TableCell>
                        <TableCell>{test.status}</TableCell>
                        <TableCell>{test.time.toFixed(3)}s</TableCell>
                        <TableCell>{test.file_id}</TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </div>
            {filterResults.length > resultsPerPage && (
              <div className="flex items-center justify-between mt-4 text-sm">
                <div>
                  Showing {(currentPage - 1) * resultsPerPage + 1} to{" "}
                  {Math.min(currentPage * resultsPerPage, filterResults.length)}{" "}
                  of {filterResults.length} results
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="btn btn--ghost"
                  >
                    Previous
                  </button>
                  <span className="flex items-center px-4">
                    Page {currentPage} of{" "}
                    {Math.ceil(filterResults.length / resultsPerPage)}
                  </span>
                  <button
                    onClick={() =>
                      setCurrentPage((p) =>
                        Math.min(
                          Math.ceil(filterResults.length / resultsPerPage),
                          p + 1,
                        ),
                      )
                    }
                    disabled={
                      currentPage ===
                      Math.ceil(filterResults.length / resultsPerPage)
                    }
                    className="btn btn--ghost"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
