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
          y: 18,
          opacity: 0,
          duration: 0.55,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform",
        });

        gsap.utils.toArray<HTMLElement>("[data-scroll-band]").forEach((band) => {
          gsap.from(band, {
            y: 22,
            opacity: 0,
            duration: 0.5,
            ease: "power2.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: band,
              start: "top 84%",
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
