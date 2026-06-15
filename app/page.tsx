"use client";

import { useState } from "react";
import FileUpload from "@/components/FileUpload";
import Dashboard from "@/components/Dashboard";
import { AnalysisResult } from "@/lib/types";

export default function Home() {
  const [result, setResult] = useState<AnalysisResult | null>(null);

  return (
    <main>
      {result ? (
        <Dashboard result={result} onReset={() => setResult(null)} />
      ) : (
        <FileUpload onAnalysisReady={setResult} />
      )}
    </main>
  );
}
