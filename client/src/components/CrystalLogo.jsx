import React from "react";

export function CrystalLogo({ className = "w-8 h-8" }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Crystal Group Logo"
    >
      <rect width="40" height="40" rx="10" fill="#0F172A" />
      <path
        d="M20 8L31 19L27.5 22.5L20 15L12.5 22.5L9 19L20 8Z"
        fill="#38BDF8"
      />
      <path
        d="M20 18L29 27L25.5 30.5L20 25L14.5 30.5L11 27L20 18Z"
        fill="#E0F2FE"
      />
    </svg>
  );
}
