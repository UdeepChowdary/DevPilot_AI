"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Isolated GSAP scroll & entrance choreography strictly for the public `/` landing page.
 * Never imported inside `/app/*` workspace routes.
 */
export function LandingChoreo({ children }: { children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-hero-stagger]", {
          y: 14,
          opacity: 0,
          duration: 0.42,
          stagger: 0.06,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });

        gsap.utils.toArray<HTMLElement>("[data-scroll-band]").forEach((band) => {
          gsap.from(band, {
            y: 16,
            opacity: 0,
            duration: 0.36,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: band,
              start: "top 92%",
              once: true,
            },
          });
        });
      });
    }, rootRef);

    return () => {
      ctx.revert();
      mm.revert();
    };
  }, []);

  return <div ref={rootRef}>{children}</div>;
}
