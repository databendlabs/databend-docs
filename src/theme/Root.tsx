import React, { useEffect, type ReactNode } from "react";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import { context, register } from "../webmcp/register";

export default function Root({ children }: { children: ReactNode }) {
  const { siteConfig } = useDocusaurusContext();
  const cn = Boolean(siteConfig.customFields?.isChina);
  useEffect(() => {
    const ctx = context();
    if (!ctx?.registerTool) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;
    import("../webmcp/tools")
      .then(({ tools }) => {
        if (!disposed) cleanup = register(ctx, tools(cn), cn);
      })
      .catch(() => console.warn("WebMCP tools unavailable"));
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [cn]);
  return <>{children}</>;
}
