import * as echarts from "echarts";

export const DEVPILOT_THEME_NAME = "devpilot-graphite-coral";

export const devpilotEchartsTheme = {
  backgroundColor: "transparent",
  color: ["#E06D53", "#E4E4E7", "#7DD3FC", "#F59E0B", "#EF4444", "#71717A"],
  textStyle: {
    fontFamily: "JetBrains Mono, ui-monospace, monospace",
    color: "#A1A1AA",
    fontSize: 11,
  },
  radar: {
    axisName: {
      color: "#FAFAFA",
      fontSize: 11,
      fontFamily: "DM Sans, system-ui, sans-serif",
      fontWeight: 500,
    },
    splitLine: { lineStyle: { color: "#1D1D24", width: 1 } },
    splitArea: { show: false },
    axisLine: { lineStyle: { color: "#272730" } },
  },
  tooltip: {
    backgroundColor: "#1A1A21",
    borderColor: "#3A3A47",
    borderWidth: 1,
    textStyle: {
      color: "#FAFAFA",
      fontFamily: "JetBrains Mono, monospace",
      fontSize: 12,
    },
  },
  categoryAxis: {
    axisLine: { lineStyle: { color: "#272730" } },
    axisTick: { show: false },
    axisLabel: { color: "#A1A1AA", fontSize: 11 },
  },
  valueAxis: {
    axisLine: { show: false },
    splitLine: { lineStyle: { color: "#1D1D24" } },
    axisLabel: { color: "#71717A", fontSize: 11 },
  },
};

let themeRegistered = false;

export function ensureDevPilotEchartsTheme(): void {
  if (!themeRegistered) {
    echarts.registerTheme(DEVPILOT_THEME_NAME, devpilotEchartsTheme);
    themeRegistered = true;
  }
}
