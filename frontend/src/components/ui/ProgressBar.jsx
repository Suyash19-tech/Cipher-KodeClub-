import React from "react";

export default function ProgressBar({ value = 0, max = 100, className = "" }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className={`w-full h-3 bg-gray-100 rounded-full overflow-hidden ${className}`}>
      <div
        className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-200 ease-in-out"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
