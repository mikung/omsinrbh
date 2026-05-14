"use client";

import { useState } from "react";
import * as XLSX from "xlsx";
import { FileType, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";

// Define the expected structure matching our database
interface BankData {
  staff_id: string;
  pname: string;
  fname: string;
  lname: string;
  cid: string;
  startdate: string | null;
  per_status: string;
  emp_type: string;
  enddate: string | null;
  per_age: number;
  group_id: string;
  groupname: string;
  [key: string]: unknown; // Allow other columns but we will ignore them
}

export default function Home() {
  const [data, setData] = useState<BankData[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [fileName, setFileName] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();

    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        // Don't use cellDates: true, we want raw values to handle Thai years
        const workbook = XLSX.read(bstr, { type: "binary" });
        const wsname = workbook.SheetNames[0];
        const ws = workbook.Sheets[wsname];
        
        // Read raw data
        const rawData = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { raw: true });
        
        const parseThaiDate = (str: string | number) => {
          if (!str) return null;
          const parts = String(str).split('/');
          if (parts.length === 3) {
            const d = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10);
            let y = parseInt(parts[2], 10);
            // Remove - 543 to keep Buddhist year
            if (y < 2500) y += 543; // If it happens to be Gregorian, convert TO Buddhist
            return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          }
          return null;
        };

        const excelDateToJSDate = (serial: number | string) => {
          if (!serial) return null;
          if (typeof serial === 'string') return parseThaiDate(serial); // Fallback if string
          const utc_days  = Math.floor(serial as number - 25569);
          const utc_value = utc_days * 86400;                                        
          const date_info = new Date(utc_value * 1000);
          let year = date_info.getFullYear();
          // Excel base is 1900, if value evaluates to a Gregorian year (e.g. 2026), 
          // but the input was an Excel serial for 2569, year will already be 2569.
          // Wait, if serial is 244714, it represents year 2570 in Gregorian scale for Excel.
          // Let's ensure it maps correctly to the exact year.
          if (year < 2500) year += 543; // Ensure Buddhist
          return `${year}-${String(date_info.getMonth()+1).padStart(2, '0')}-${String(date_info.getDate()).padStart(2, '0')}`;
        };

        // Map to expected database columns
        const parsedData: BankData[] = rawData.map(row => ({
          staff_id: String(row['รหัสพนักงาน'] || row['staff_id'] || ''),
          pname: String(row['คำนำหน้า'] || row['pname'] || ''),
          fname: String(row['ชื่อ'] || row['fname'] || ''),
          lname: String(row['นามสกุล'] || row['lname'] || ''),
          cid: String(row['เลขประจำตัวประชาชน'] || row['cid'] || ''),
          startdate: parseThaiDate((row['START_DAT'] || row['startdate']) as string | number),
          per_status: String(row['per_status'] || ''),
          emp_type: String(row['Emp-type'] || row['emp_type'] || ''),
          enddate: excelDateToJSDate((row['End_date'] || row['enddate']) as string | number),
          per_age: row['per_age'] ? Number(row['per_age']) : 0,
          group_id: String(row['group_id'] || ''),
          groupname: String(row['Group Name'] || row['groupname'] || '')
        }));

        setData(parsedData);
        setCurrentPage(1);
        toast.success(`Successfully parsed ${parsedData.length} rows from Excel file.`);
      } catch (error) {
        console.error("Error parsing excel:", error);
        toast.error("Failed to parse the Excel file. Please ensure it's a valid .xlsx or .xls file.");
      }
    };

    reader.readAsBinaryString(file);
  };

  const handleImport = async () => {
    if (data.length === 0) {
      toast.error("No data to import");
      return;
    }

    setLoading(true);
    setProgress(0);
    const chunkSize = 500;
    const totalChunks = Math.ceil(data.length / chunkSize);
    let totalInserted = 0;

    const loadingToast = toast.loading(`Importing data... (0%)`);

    try {
      for (let i = 0; i < totalChunks; i++) {
        const chunk = data.slice(i * chunkSize, (i + 1) * chunkSize);
        const isFirstChunk = i === 0;

        const response = await fetch("/api/import", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ data: chunk, truncate: isFirstChunk }),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Import failed");
        }

        totalInserted += result.affectedRows || 0;
        const currentProgress = Math.round(((i + 1) / totalChunks) * 100);
        setProgress(currentProgress);
        
        toast.loading(`Importing data... (${currentProgress}%)`, {
          id: loadingToast,
        });
      }

      toast.success(`Import successful: ${totalInserted} rows inserted.`, {
        id: loadingToast,
      });
      // Clear data after successful import
      setData([]);
      setFileName(null);
      setProgress(0);
    } catch (error: unknown) {
      console.error("Import error:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      toast.error(`An error occurred: ${errorMessage}`, { id: loadingToast });
      setProgress(0);
    } finally {
      setLoading(false);
    }
  };

  const clearData = () => {
    setData([]);
    setFileName(null);
    setCurrentPage(1);
  };

  return (
    <main className="container mx-auto p-4 md:p-8 space-y-8 flex-grow">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">นำเข้าข้อมูลพนักงานออมสิน</h1>
        
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_3fr]">
        <Card className="h-fit shadow-lg border-0 rounded-2xl w-full max-w-lg mx-auto">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-4">
            <div className="space-y-1">
              <CardTitle className="text-xl font-semibold">นำเข้าข้อมูล</CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Upload an Excel file to import staff data to your database
              </CardDescription>
            </div>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md hover:bg-muted" onClick={clearData}>
              <X className="h-4 w-4 text-muted-foreground" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-6">
            
            <div className="relative">
              <input 
                id="excel-file" 
                type="file" 
                accept=".xlsx, .xls, .csv" 
                onChange={handleFileUpload} 
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                disabled={loading}
              />
              <div className={`border-2 border-dashed rounded-xl p-10 flex flex-col items-center justify-center text-center transition-colors ${fileName ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-muted/30'}`}>
                {loading ? (
                  <div className="flex flex-col items-center justify-center space-y-3">
                    <div className="relative flex items-center justify-center w-16 h-16">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                        <path
                          className="text-muted/30"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                        />
                        <path
                          className="text-primary transition-all duration-500 ease-in-out"
                          strokeDasharray={`${progress}, 100`}
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                        />
                      </svg>
                      <div className="absolute text-sm font-semibold">{progress}%</div>
                    </div>
                    <span className="text-sm font-medium text-foreground">Importing data...</span>
                  </div>
                ) : (
                  <>
                    <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4">
                      <div className="w-6 h-6 bg-primary/30 rounded-md"></div>
                    </div>
                    <p className="text-sm font-medium text-foreground">Drag Excel here</p>
                    <p className="text-xs text-muted-foreground mt-1">Or click to browse (10mb max)</p>
                  </>
                )}
              </div>
            </div>

            <p className="text-[10px] text-center text-muted-foreground">
              Some data format such as dates, numbers colours may not be recognized
            </p>

            {fileName && !loading && (
              <div className="flex flex-col gap-2 mt-4">
                <div className="flex items-center gap-3 p-3 border rounded-lg bg-card">
                  <FileType className="h-5 w-5 text-muted-foreground" />
                  <span className="text-sm font-medium flex-1 truncate">{fileName}</span>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">Ready</span>
                </div>
              </div>
            )}

            {fileName && loading && (
              <div className="flex flex-col gap-1 mt-4">
                <div className="flex items-center gap-3 py-2">
                  <FileType className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm flex-1 truncate">{fileName}</span>
                  <span className="text-xs font-medium">{progress}%</span>
                </div>
                <Progress value={progress} className="h-1.5" />
              </div>
            )}


           

          </CardContent>
          <CardFooter className="flex items-center justify-between border-t pt-4 pb-4">
            <Button variant="ghost" size="sm" className="text-xs text-muted-foreground hover:text-foreground gap-2 h-8 px-2">
              <span className="w-4 h-4 rounded-full border border-current flex items-center justify-center text-[10px]">?</span>
              Support
            </Button>
            <div className="flex gap-3">
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-8 px-4 text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary"
                onClick={clearData}
                disabled={loading}
              >
                Discard
              </Button>
              <Button 
                size="sm" 
                className="h-8 px-5 text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={handleImport}
                disabled={data.length === 0 || loading}
              >
                Import
              </Button>
            </div>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Data Preview 
              {data.length > 0 && (
                <span className="text-sm font-normal text-muted-foreground bg-muted px-2 py-1 rounded-full">
                  {data.length} rows
                </span>
              )}
            </CardTitle>
            <CardDescription>
              Preview of the data extracted from your Excel file.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[400px] border-2 border-dashed rounded-md text-muted-foreground bg-muted/20">
                <FileType className="h-12 w-12 mb-4 text-muted-foreground/50" />
                <p>No data to preview. Please upload a file.</p>
              </div>
            ) : (
              <ScrollArea className="h-[500px] border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Staff ID</TableHead>
                      <TableHead>Prefix</TableHead>
                      <TableHead>First Name</TableHead>
                      <TableHead>Last Name</TableHead>
                      <TableHead>CID</TableHead>
                      <TableHead>Start Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Age</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((row, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{row.staff_id || "-"}</TableCell>
                        <TableCell>{row.pname || "-"}</TableCell>
                        <TableCell>{row.fname || "-"}</TableCell>
                        <TableCell>{row.lname || "-"}</TableCell>
                        <TableCell>{row.cid || "-"}</TableCell>
                        <TableCell>{row.startdate ? String(row.startdate) : "-"}</TableCell>
                        <TableCell>{row.per_status || "-"}</TableCell>
                        <TableCell>{row.emp_type || "-"}</TableCell>
                        <TableCell>{row.per_age || "-"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {data.length > itemsPerPage && (
                  <div className="flex items-center justify-between p-4 border-t">
                    <span className="text-sm text-muted-foreground">
                      Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, data.length)} of {data.length} entries
                    </span>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(p => Math.min(Math.ceil(data.length / itemsPerPage), p + 1))}
                        disabled={currentPage >= Math.ceil(data.length / itemsPerPage)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
