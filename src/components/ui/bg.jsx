import { useEffect } from "react";

export function AuroraBackground({ animationSpeed = 20 }) {

  useEffect(() => {
    const styleId = "aurora-styles";
    if (document.getElementById(styleId)) return;

    const tag = document.createElement("style");
    tag.id = styleId;
    tag.innerHTML = `
      @keyframes aurora-shift {
        0%   { background-position: 0% 50%;   }
        50%  { background-position: 100% 50%; }
        100% { background-position: 0% 50%;   }
      }

      .aurora-bg {
        position: fixed;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        background: linear-gradient(
          135deg,
          #cdf7f2,
          #e3b8e3,
          #b6cbe7,
          #9bccec,
          #f0fdf4,
          #b2b8ca
        );
        background-size: 400% 400%;
        animation: aurora-shift ${20}s ease infinite;
      }
    `;
    document.head.appendChild(tag);
    return () => {
      const el = document.getElementById(styleId);
      if (el) el.remove();
    };
  }, []);

  // dynamically update animation speed via inline style
  useEffect(() => {
    const el = document.querySelector(".aurora-bg");
    if (el) el.style.animationDuration = `${animationSpeed}s`;
  }, [animationSpeed]);

  return <div className="aurora-bg" />;
}

export default AuroraBackground;