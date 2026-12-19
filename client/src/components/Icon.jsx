import React from "react";

export function Icon({ name, className = "text-[18px]", filled = false }) {
  return (
    <span
      className={`material-symbols-rounded inline-flex items-center justify-center align-middle ${
        filled ? "filled" : ""
      } ${className}`}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
