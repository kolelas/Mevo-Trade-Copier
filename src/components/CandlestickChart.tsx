import React, { useEffect, useRef, useState } from 'react';
import { SYMBOL_CONFIGS, formatChartPrice } from '../data/defaults';
import type { CandleBar, ChartSymbol, ChartTimeframe } from '../types/copier';

interface CandlestickChartProps {
  symbol: ChartSymbol;
  timeframe: ChartTimeframe;
  candles: CandleBar[];
  onChangeSymbol: (symbol: ChartSymbol) => void;
  onChangeTimeframe: (tf: ChartTimeframe) => void;
}

export const CandlestickChart: React.FC<CandlestickChartProps> = ({
  symbol,
  timeframe,
  candles,
  onChangeSymbol,
  onChangeTimeframe,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const cfg = SYMBOL_CONFIGS[symbol] || SYMBOL_CONFIGS.XAUUSD;
  const lastCandle = candles[candles.length - 1];
  const lastPrice = lastCandle ? formatChartPrice(lastCandle.close, cfg) : '2,410,00';
  const hoveredCandle = hoverIdx !== null ? candles[hoverIdx] : null;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || candles.length === 0) return;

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
      const padLeft = 10;
      const padRight = 68;
      const padTop = 10;
      const padBottom = 22;

      const dividerY = Math.round(H * 0.63);
      const priceAreaTop = padTop;
      const priceAreaH = dividerY - priceAreaTop - 8;
      const volHeaderY = dividerY + 14;
      const volAreaTop = dividerY + 24;
      const volAreaH = H - padBottom - volAreaTop;

      ctx.fillStyle = '#0e1722';
      ctx.fillRect(0, 0, W, H);

      const highs = candles.map((d) => d.high);
      const lows = candles.map((d) => d.low);
      const dataMax = Math.max(...highs);
      const dataMin = Math.min(...lows);
      const span = Math.max(cfg.step * 2, dataMax - dataMin);
      const maxP = dataMax + span * 0.14;
      const minP = dataMin - span * 0.12;
      const maxV = 210;

      const yPrice = (p: number) => priceAreaTop + ((maxP - p) / (maxP - minP)) * priceAreaH;
      const plotW = W - padLeft - padRight;
      const stepX = plotW / candles.length;
      const candleW = Math.max(2.4, Math.min(5.5, stepX * 0.52));
      const volBarW = Math.max(2.2, Math.min(4.8, stepX * 0.48));

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'left';

      [0.12, 0.38, 0.64, 0.9].forEach((ratio) => {
        const pVal = maxP - ratio * (maxP - minP);
        const y = Math.round(yPrice(pVal)) + 0.5;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(W - padRight, y);
        ctx.stroke();
        ctx.fillText(formatChartPrice(pVal, cfg), W - padRight + 6, y + 3);
      });

      const computeEMA = (period: number) => {
        const k = 2 / (period + 1);
        let ema = candles[0].close;
        return candles.map((d, idx) => {
          if (idx === 0) return ema;
          ema = d.close * k + ema * (1 - k);
          return ema;
        });
      };

      const fastEma = computeEMA(7);
      const slowEma = computeEMA(19);

      candles.forEach((d, idx) => {
        const xCenter = padLeft + idx * stepX + stepX / 2;
        const isBull = d.close >= d.open;
        ctx.strokeStyle = isBull ? '#14b8a6' : '#f43f5e';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(xCenter, yPrice(d.high));
        ctx.lineTo(xCenter, yPrice(d.low));
        ctx.stroke();

        const yO = yPrice(d.open);
        const yC = yPrice(d.close);
        const bodyTop = Math.min(yO, yC);
        const bodyH = Math.max(2, Math.abs(yC - yO));
        ctx.fillStyle = isBull ? '#10b981' : '#ef4444';
        ctx.fillRect(xCenter - candleW / 2, bodyTop, candleW, bodyH);
      });

      const drawSmoothCurve = (values: number[], color: string, width: number) => {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        values.forEach((val, idx) => {
          const x = padLeft + idx * stepX + stepX / 2;
          const y = yPrice(val);
          if (idx === 0) {
            ctx.moveTo(x, y);
          } else {
            const prevX = padLeft + (idx - 1) * stepX + stepX / 2;
            const prevY = yPrice(values[idx - 1]);
            const midX = (prevX + x) / 2;
            const midY = (prevY + y) / 2;
            ctx.quadraticCurveTo(prevX, prevY, midX, midY);
            if (idx === values.length - 1) ctx.lineTo(x, y);
          }
        });
        ctx.stroke();
      };

      drawSmoothCurve(slowEma, '#f59e0b', 1.65);
      drawSmoothCurve(fastEma, '#38bdf8', 1.75);

      const last = candles[candles.length - 1];
      const lastY = Math.max(priceAreaTop + 10, Math.min(dividerY - 12, yPrice(last.close)));
      ctx.save();
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padLeft, Math.round(lastY) + 0.5);
      ctx.lineTo(W - padRight, Math.round(lastY) + 0.5);
      ctx.stroke();
      ctx.restore();

      const pillX = W - padRight + 2;
      const pillY = Math.round(lastY - 9);
      const pillW = padRight - 4;
      const pillH = 18;
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(pillX, pillY, pillW, pillH, 4);
      } else {
        ctx.rect(pillX, pillY, pillW, pillH);
      }
      ctx.fill();
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
      ctx.fillText(formatChartPrice(last.close, cfg), pillX + 4, pillY + 12);

      // Lower Institutional Volume Pane
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padLeft, dividerY + 0.5);
      ctx.lineTo(W - padRight, dividerY + 0.5);
      ctx.stroke();

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Institutional Volume', padLeft + 2, volHeaderY);

      ctx.font = '9.5px "JetBrains Mono", monospace';
      [
        { val: 200, label: '200K' },
        { val: 100, label: '100K' },
        { val: 0, label: '0' },
      ].forEach((t) => {
        const y = Math.round(volAreaTop + volAreaH - (t.val / maxV) * volAreaH) + 0.5;
        ctx.strokeStyle = t.val === 0 ? 'rgba(51, 65, 85, 0.7)' : 'rgba(148, 163, 184, 0.08)';
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(W - padRight, y);
        ctx.stroke();
        ctx.fillStyle = '#64748b';
        ctx.fillText(t.label, W - padRight + 6, y + 3);
      });

      candles.forEach((d, idx) => {
        const xCenter = padLeft + idx * stepX + stepX / 2;
        const isBull = d.close >= d.open;
        const vBarH = Math.max(2, (d.volume / maxV) * volAreaH);
        const barY = volAreaTop + volAreaH - vBarH;

        ctx.fillStyle = isBull ? 'rgba(20, 184, 166, 0.58)' : 'rgba(225, 29, 72, 0.58)';
        ctx.fillRect(xCenter - volBarW / 2, barY, volBarW, vBarH);

        ctx.fillStyle = isBull ? '#2dd4bf' : '#fb7185';
        ctx.fillRect(xCenter - volBarW / 2, barY, volBarW, 1.5);

        if (d.axisLabel) {
          ctx.fillStyle = '#64748b';
          ctx.font = '9.5px "JetBrains Mono", monospace';
          ctx.fillText(d.axisLabel, xCenter - 13, H - 6);
        }
      });

      if (hoverIdx !== null && candles[hoverIdx]) {
        const hx = Math.round(padLeft + hoverIdx * stepX + stepX / 2) + 0.5;
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx, priceAreaTop);
        ctx.lineTo(hx, volAreaTop + volAreaH);
        ctx.stroke();
        ctx.restore();
      }
    };

    render();
    const ro = new ResizeObserver(render);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [candles, cfg, hoverIdx]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || candles.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const padLeft = 10;
    const padRight = 68;
    const plotW = rect.width - padLeft - padRight;
    const stepX = plotW / candles.length;
    const mx = e.clientX - rect.left;
    const idx = Math.min(candles.length - 1, Math.max(0, Math.floor((mx - padLeft) / stepX)));
    setHoverIdx(idx);
  };

  return (
    <div className="glass-card rounded-xl p-3.5 space-y-2 bg-[#0e1722]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <select
            aria-label="Chart symbol"
            value={symbol}
            onChange={(e) => onChangeSymbol(e.target.value as ChartSymbol)}
            className="bg-[#090e1a] border border-slate-800 text-slate-200 font-mono-num font-semibold text-[11px] rounded-md px-2 py-1 focus:outline-none focus:border-cyan-500 cursor-pointer"
          >
            {(Object.keys(SYMBOL_CONFIGS) as ChartSymbol[]).map((sym) => (
              <option key={sym} value={sym}>
                {sym}.inst
              </option>
            ))}
          </select>
          <span className="px-2 py-0.5 rounded bg-[#2563eb]/20 border border-[#3b82f6]/40 font-mono-num text-[11px] font-bold text-[#60a5fa]">
            {lastPrice}
          </span>
          <span className="hidden sm:inline-flex items-center gap-3 text-[10px] text-slate-400 ml-2">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-[#38bdf8] inline-block" />
              EMA 8
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-[#f59e0b] inline-block" />
              EMA 21
            </span>
          </span>
        </div>
        <div className="flex items-center gap-1 bg-[#090e1a] p-0.5 rounded-md border border-[#1e293b]">
          {(['1M', '5M', '15M', '1H', '4H'] as ChartTimeframe[]).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => onChangeTimeframe(tf)}
              className={`px-2 py-0.5 rounded text-[10px] font-mono-num font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                timeframe === tf
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      <div className="relative w-full h-[335px]">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
          className="w-full h-full block rounded-lg cursor-crosshair"
        />
        {hoveredCandle && (
          <div className="pointer-events-none absolute top-2 left-2 bg-[#090e1a]/95 border border-slate-700/90 rounded-md px-2.5 py-1.5 text-[10px] font-mono-num text-slate-200 shadow-xl z-10">
            <span className="text-slate-400">{hoveredCandle.time}</span> | O:
            <span className="text-white">{formatChartPrice(hoveredCandle.open, cfg)}</span> H:
            <span className="text-emerald-400">{formatChartPrice(hoveredCandle.high, cfg)}</span> L:
            <span className="text-rose-400">{formatChartPrice(hoveredCandle.low, cfg)}</span> C:
            <span className="text-cyan-400 font-bold">{formatChartPrice(hoveredCandle.close, cfg)}</span> | Vol:
            <span className="text-amber-300">{hoveredCandle.volume}K</span>
          </div>
        )}
      </div>
    </div>
  );
};
