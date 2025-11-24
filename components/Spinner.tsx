import React from 'react';

export const Spinner: React.FC<{ label?: string }> = ({ label }) => (
  <div className="flex flex-col items-center justify-center space-y-4 animate-pulse">
    <div className="relative w-16 h-16">
      <div className="absolute top-0 left-0 w-full h-full border-4 border-magic-700 rounded-full opacity-25"></div>
      <div className="absolute top-0 left-0 w-full h-full border-4 border-t-magic-400 rounded-full animate-spin"></div>
    </div>
    {label && <p className="text-magic-200 font-serif tracking-widest text-sm">{label}</p>}
  </div>
);