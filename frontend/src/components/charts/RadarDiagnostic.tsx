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
        itemStyle: { color: "#62A8FF" },
        lineStyle: { color: "#62A8FF", width: 1.5, type: "dashed" },
        areaStyle: { color: "rgba(98, 168, 255, 0.06)" },
      });
    }
    seriesData.push({
      value: candidateValues,
      name: candidateName,
      symbol: "circle",
      symbolSize: 5,
      itemStyle: { color: "#42D6A4" },
      lineStyle: { color: "#42D6A4", width: 2.2 },
      areaStyle: { color: "rgba(66, 214, 164, 0.14)" },
    });

    return {
      tooltip: { trigger: "item" },
      legend: benchmarkValues
        ? {
            bottom: 0,
            textStyle: {
              color: "#9BA9B8",
              fontSize: 11,
              fontFamily: "Inter, sans-serif",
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
