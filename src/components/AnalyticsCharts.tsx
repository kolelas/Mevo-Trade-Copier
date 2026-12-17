import React, { useEffect, useRef } from 'react';

export const AttributionChart: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(dpr, dpr);

      const W = rect.width;
      const H = rect.height;
      ctx.clearRect(0, 0, W, H);

      const series = [
        { color: '#10b981', fill: 'rgba(16, 185, 129, 0.14)', pts: [18, 22, 20, 29, 36, 48, 65, 84] },
        { color: '#06b6d4', fill: null, pts: [25, 24, 28, 32, 30, 39, 46, 58] },
        { color: '#ef4444', fill: null, pts: [34, 38, 32, 27, 25, 22, 20, 18] },
      ];

      series.forEach((s) => {
        const stepX = W / (s.pts.length - 1);
        ctx.beginPath();
        s.pts.forEach((v, i) => {
          const x = i * stepX;
          const y = H - (v / 100) * (H - 12) - 6;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 2;
        ctx.stroke();
        if (s.fill) {
          ctx.lineTo(W, H);
          ctx.lineTo(0, H);
          ctx.closePath();
          ctx.fillStyle = s.fill;
          ctx.fill();
        }
      });
    };

    render();
    const ro = new ResizeObserver(render);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  return <canvas ref={canvasRef} className="w-full h-full block" />;
};

export const EquityCurveChart: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.scale(dpr, dpr);

      const W = rect.width;
      const H = rect.height;
      ctx.clearRect(0, 0, W, H);

      const masterPts = [100, 102.4, 104.3, 103.9, 107.1, 110.0, 112.1, 115.8, 118.4, 121.9, 124.6];
      const slavePts = [100, 102.3, 104.2, 103.8, 107.0, 109.9, 112.0, 115.7, 118.3, 121.8, 124.5];
      const minV = 98;
      const maxV = 127;
      const stepX = (W - 40) / (masterPts.length - 1);
      const yPos = (v: number) => H - 20 - ((v - minV) / (maxV - minV)) * (H - 36);

      ctx.strokeStyle = 'rgba(30,41,59,0.7)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = 16 + ((H - 36) * i) / 4;
        ctx.beginPath();
        ctx.moveTo(20, y);
        ctx.lineTo(W - 20, y);
        ctx.stroke();
      }

      const plotLine = (pts: number[], color: string, dash: number[] = []) => {
        ctx.setLineDash(dash);
        ctx.beginPath();
        pts.forEach((v, i) => {
          const x = 20 + i * stepX;
          const y = yPos(v);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.setLineDash([]);
      };

      plotLine(masterPts, '#10b981');
      plotLine(slavePts, '#06b6d4', [4, 4]);
    };

    render();
    const ro = new ResizeObserver(render);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  return <canvas ref={canvasRef} className="w-full h-full block" />;
};
