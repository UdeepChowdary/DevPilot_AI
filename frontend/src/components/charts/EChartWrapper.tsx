"use client";

import React, { useEffect, useRef } from "react";
import * as echarts from "echarts";
import type { EChartsCoreOption } from "echarts";
import { DEVPILOT_THEME_NAME, ensureDevPilotEchartsTheme } from "@/components/charts/echartsTheme";
import { cn } from "@/lib/cn";

export function EChartWrapper({
  option,
  height = 280,
  className,
}: {
  option: EChartsCoreOption;
  height?: number;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    ensureDevPilotEchartsTheme();
    const chart = echarts.init(el, DEVPILOT_THEME_NAME, { renderer: "svg" });
    instanceRef.current = chart;

    const ro = new ResizeObserver(() => {
      chart.resize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.dispose();
      instanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (instanceRef.current) {
      instanceRef.current.setOption(option, true);
    }
  }, [option]);

  return <div ref={containerRef} style={{ height }} className={cn("w-full", className)} />;
}
