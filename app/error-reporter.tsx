"use client";

import { useEffect } from "react";
import { installGlobalErrorReporting } from "../lib/error-reporting";

export default function ErrorReporter() {
  useEffect(() => {
    installGlobalErrorReporting();
  }, []);
  return null;
}
