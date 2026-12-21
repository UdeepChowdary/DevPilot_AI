import * as echarts from "echarts";

export const DEVPILOT_THEME_NAME = "devpilot-obsidian";

export const devpilotEchartsTheme = {
  backgroundColor: "transparent",
  color: ["#42D6A4", "#62A8FF", "#35D399", "#F5B84B", "#F07178", "#647487"],
  textStyle: {
    fontFamily: "JetBrains Mono, ui-monospace, monospace",
    color: "#9BA9B8",
    fontSize: 11,
  },
  radar: {
    axisName: {
      color: "#F4F7FA",
      fontSize: 11,
      fontFamily: "Inter, sans-serif",
      fontWeight: 500,
    },
    splitLine: { lineStyle: { color: "#1C2734", width: 1 } },
    splitArea: { show: false },
    axisLine: { lineStyle: { color: "#263442" } },
  },
  tooltip: {
    backgroundColor: "#192431",
    borderColor: "#263442",
    borderWidth: 1,
    textStyle: {
      color: "#F4F7FA",
      fontFamily: "JetBrains Mono, monospace",
      fontSize: 12,
    },
  },
  categoryAxis: {
    axisLine: { lineStyle: { color: "#263442" } },
    axisTick: { show: false },
    axisLabel: { color: "#9BA9B8", fontSize: 11 },
  },
  valueAxis: {
    axisLine: { show: false },
    splitLine: { lineStyle: { color: "#1C2734" } },
    axisLabel: { color: "#647487", fontSize: 11 },
  },
};

let themeRegistered = false;

export function ensureDevPilotEchartsTheme(): void {
  if (!themeRegistered) {
    echarts.registerTheme(DEVPILOT_THEME_NAME, devpilotEchartsTheme);
    themeRegistered = true;
  }
}
