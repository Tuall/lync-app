import React from "react";

export default function LoadingSpinner({ size = "md", center = false }) {
  const spinner = <div className={`spinner spinner-${size}`} />;
  if (center) return <div className="spinner-wrap-full">{spinner}</div>;
  return spinner;
}
