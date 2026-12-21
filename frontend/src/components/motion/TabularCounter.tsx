"use client";

import React, { useEffect, useState } from "react";
import { useSpring } from "framer-motion";

export function TabularCounter({
  value,
  decimals = 0,
  className,
}: {
  value: number;
  decimals?: number;
  className?: string;
}) {
  const spring = useSpring(0, { stiffness: 120, damping: 24, mass: 0.8 });
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  useEffect(() => {
    const unsub = spring.on("change", (latest) => {
      setDisplay(latest);
    });
    return () => unsub();
  }, [spring]);

  return <span className={className}>{display.toFixed(decimals)}</span>;
}
