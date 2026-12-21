"use client";

import React, { useMemo } from "react";
import type { EChartsCoreOption } from "echarts";
import { EChartWrapper } from "@/components/charts/EChartWrapper";

export function RadarDiagnostic({
  indicators,
  candidateValues,
  benchmarkValues,
  candidateName = "Candidate",
  benchmarkName = "Benchmark",
  height = 300,
}: {
  indicators: Array<{ name: string; max?: number }>;
  candidateValues: number[];
  benchmarkValues?: number[];
  candidateName?: string;
  benchmarkName?: string;
  height?: number;
}) {
  const option = useMemo<EChartsCoreOption>(() => {
    const seriesData: Array<Record<string, unknown>> = [];
    if (benchmarkValues && benchmarkValues.length === indicators.length) {
      seriesData.push({
        value: benchmarkValues,
        name: benchmarkName,
        symbol: "none",
        itemStyle: { color: "#7DD3FC" },
        lineStyle: { color: "#7DD3FC", width: 1.5, type: "dashed" },
        areaStyle: { color: "rgba(125, 211, 252, 0.06)" },
      });
    }
    seriesData.push({
      value: candidateValues,
      name: candidateName,
      symbol: "circle",
      symbolSize: 5,
      itemStyle: { color: "#E06D53" },
      lineStyle: { color: "#E06D53", width: 2.0 },
      areaStyle: { color: "rgba(224, 109, 83, 0.12)" },
    });

    return {
      tooltip: { trigger: "item" },
      legend: benchmarkValues
        ? {
            bottom: 0,
            textStyle: {
              color: "#A1A1AA",
              fontSize: 11,
              fontFamily: "DM Sans, system-ui, sans-serif",
            },
            itemWidth: 14,
            itemHeight: 8,
          }
        : undefined,
      radar: {
        indicator: indicators.map((i) => ({ name: i.name, max: i.max ?? 100 })),
        radius: "66%",
        center: ["50%", benchmarkValues ? "45%" : "50%"],
        splitNumber: 4,
      },
      series: [{ type: "radar", data: seriesData }],
    };
  }, [benchmarkName, benchmarkValues, candidateName, candidateValues, indicators]);

  return <EChartWrapper option={option} height={height} />;
}
