"use client";

import { Calendar } from "lucide-react";
import { Select } from "@/components/FormElements/Select";

interface YearSelectProps {
  value: number;
  years: number[];
  onChange: (year: number) => void;
}

/** Compact year picker for report headers. */
export function YearSelect({ value, years, onChange }: YearSelectProps) {
  return (
    <Select
      aria-label="Year"
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      leftIcon={<Calendar className="h-4 w-4" />}
      containerClassName="w-auto"
      className="font-medium shadow-xs"
    >
      {years.map((yr) => (
        <option key={yr} value={yr}>
          {yr}
        </option>
      ))}
    </Select>
  );
}
