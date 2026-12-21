"use client";

import React, { useMemo } from "react";
import type { EChartsCoreOption } from "echarts";
import { EChartWrapper } from "@/components/charts/EChartWrapper";

export function StageFunnelBar({
  items,
  height = 240,
}: {
  items: Array<{ label: string; value: number; color?: string }>;
  height?: number;
}) {
  const option = useMemo<EChartsCoreOption>(
    () => ({
      grid: { left: 120, right: 24, top: 12, bottom: 20 },
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      xAxis: { type: "value", minInterval: 1 },
      yAxis: {
        type: "category",
        inverse: true,
        data: items.map((i) => i.label),
      },
      series: [
        {
          type: "bar",
          barWidth: 14,
          data: items.map((i) => ({
            value: i.value,
            itemStyle: { color: i.color || "#42D6A4", borderRadius: [0, 4, 4, 0] },
          })),
        },
      ],
    }),
    [items]
  );

  return <EChartWrapper option={option} height={height} />;
}
