"use client";

import { useState, useEffect } from "react";
import { useInterviewStore } from "@/store/interviewStore";

export default function DebugPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  
  // Entire state
  const state = useInterviewStore();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (process.env.NODE_ENV !== "development" || !isMounted) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[9999]">
      {!isOpen ? (
        <button 
          onClick={() => setIsOpen(true)}
          className="bg-black text-white text-xs px-3 py-1.5 rounded shadow-lg font-mono opacity-50 hover:opacity-100 transition-opacity"
        >
          Debug State
        </button>
      ) : (
        <div className="bg-black/90 text-green-400 font-mono text-[10px] p-4 rounded shadow-2xl w-[400px] max-h-[80vh] overflow-y-auto relative border border-gray-800">
          <button 
            onClick={() => setIsOpen(false)}
            className="absolute top-2 right-2 text-white bg-red-600 px-2 py-0.5 rounded text-xs"
          >
            Close
          </button>
          <h3 className="text-white mb-2 font-bold text-sm">Zustand Store</h3>
          <pre className="whitespace-pre-wrap break-words">
            {JSON.stringify(state, (key, value) => {
              // Exclude functions and DOM elements from stringify
              if (typeof value === 'function') return '[Function]';
              return value;
            }, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
