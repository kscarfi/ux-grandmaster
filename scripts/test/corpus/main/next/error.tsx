"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/monitoring";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportError(error.message, { digest: error.digest });
  }, [error]);

  return (
    <div className="grid min-h-[60vh] place-items-center text-center">
      <div>
        <h2 className="text-lg font-semibold">We could not load this page</h2>
        <p className="mt-1 text-sm text-gray-600">Check your connection and try again.</p>
        <button onClick={() => reset()} className="mt-4 rounded-md border px-4 py-2">
          Try again
        </button>
      </div>
    </div>
  );
}
