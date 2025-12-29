"use client";

import { Search } from "lucide-react";
import { useRef } from "react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export default function SearchBar({ value, onChange, placeholder = "Search resources..." }: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="relative w-full">
      {/* Background wrapper with dark color */}
      <div 
        className="absolute inset-0 rounded-full"
        style={{
          backgroundColor: '#064e3b',
          opacity: 0.9,
          border: '2px solid rgba(52, 211, 153, 0.6)',
        }}
      />
      
      {/* Search icon */}
      <div className="absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none">
        <Search className="text-white w-5 h-5 opacity-90" strokeWidth={2.5} />
      </div>
      
      {/* Input field */}
      <input
        ref={inputRef}
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
        data-lpignore="true"
        data-form-type="other"
        className="relative w-full pl-12 pr-4 py-3.5 sm:py-4 rounded-full bg-transparent text-white text-base outline-none border-0 placeholder-white/90"
        style={{
          WebkitAppearance: 'none',
          appearance: 'none',
          caretColor: 'white',
        }}
      />
    </div>
  );
}


