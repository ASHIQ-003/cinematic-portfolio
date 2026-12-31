import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#000000",
          color: "#ffffff",
          padding: "72px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 20,
            letterSpacing: "0.14em",
            color: "#a1a1aa",
          }}
        >
          <span>ASHIQ RAHMAN S</span>
          <span style={{ color: "#ff3b1d" }}>FOUNDER & CTO</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 120,
              fontWeight: 800,
              letterSpacing: "-0.05em",
              lineHeight: 0.88,
            }}
          >
            PORTFOLIO
          </div>
          <div style={{ fontSize: 32, color: "#a1a1aa" }}>
            Founder. Engineer. Innovator. — QueueFree Technologies
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
