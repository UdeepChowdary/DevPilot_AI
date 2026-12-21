"use client";

import React, { useMemo } from "react";
import type { EChartsCoreOption } from "echarts";
import { EChartWrapper } from "@/components/charts/EChartWrapper";

export function RadialGauge({
  value,
  label = "SCORE",
  height = 210,
}: {
  value: number;
  label?: string;
  height?: number;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const color = clamped >= 80 ? "#22C55E" : clamped >= 55 ? "#F59E0B" : "#EF4444";

  const option = useMemo<EChartsCoreOption>(
    () => ({
      series: [
        {
          type: "gauge",
          startAngle: 215,
          endAngle: -35,
          min: 0,
          max: 100,
          radius: "92%",
          progress: {
            show: true,
            width: 9,
            roundCap: true,
            itemStyle: { color },
          },
          axisLine: {
            roundCap: true,
            lineStyle: { width: 9, color: [[1, "#1D1D24"]] },
          },
          pointer: { show: false },
          axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: { show: false },
          anchor: { show: false },
          title: {
            offsetCenter: [0, "34%"],
            fontSize: 10,
            fontFamily: "JetBrains Mono, monospace",
            color: "#71717A",
          },
          detail: {
            valueAnimation: true,
            offsetCenter: [0, "-2%"],
            fontSize: 34,
            fontWeight: 600,
            fontFamily: "JetBrains Mono, monospace",
            color: "#FAFAFA",
            formatter: "{value}",
          },
          data: [{ value: clamped, name: label }],
        },
      ],
    }),
    [clamped, color, label]
  );

  return <EChartWrapper option={option} height={height} />;
}
