import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { GREENSTEPS_SCENES, TOTAL_DURATION_SEC } from '../data/greenstepsScenes';

export type AspectRatioMode = '16:9' | '9:16';

interface MotionVideoCanvasProps {
  aspectRatio: AspectRatioMode;
  onAspectRatioChange: (ratio: AspectRatioMode) => void;
  externalSeekSec?: number | null;
  onTimeUpdate?: (sec: number) => void;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutCubic = (t: number) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const segProgress = (t: number, start: number, end: number) =>
  clamp01((t - start) / Math.max(0.001, end - start));

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawFootprint(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  angleRad: number,
  isRight: boolean,
  fillStyle: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.scale(isRight ? scale : -scale, scale);

  ctx.fillStyle = fillStyle;
  // Forefoot sole silhouette (purely footwear print, zero person/face)
  ctx.beginPath();
  ctx.ellipse(0, -10, 9.5, 14, -0.08, 0, Math.PI * 2);
  ctx.fill();

  // Heel print
  ctx.beginPath();
  ctx.ellipse(1, 13, 7, 8.5, 0.05, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawArabicText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: {
    size: number;
    weight?: string;
    color?: string;
    align?: CanvasTextAlign;
    alpha?: number;
    fontFamily?: string;
  }
) {
  ctx.save();
  ctx.globalAlpha = options.alpha ?? 1;
  ctx.direction = 'rtl';
  ctx.textAlign = options.align ?? 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = options.color ?? '#FFFFFF';
  ctx.font = `${options.weight ?? '600'} ${options.size}px ${
    options.fontFamily ?? '"IBM Plex Sans Arabic", system-ui, sans-serif'
  }`;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function renderGreenStepsFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number
) {
  const isPortrait = h > w;

  // Base background transition across the 15s arc
  const darkMix = clamp01(1 - segProgress(t, 12.2, 13.4)) * 0.92 + 0.08;
  ctx.fillStyle = t < 3.0 ? '#151E1C' : t < 12.2 ? '#0D2621' : '#0E3B33';
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural grid texture
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${0.035 * darkMix + 0.02})`;
  ctx.lineWidth = 1;
  const gridStep = isPortrait ? 48 : 64;
  for (let gx = 0; gx < w; gx += gridStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 0; gy < h; gy += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Top subtle progress indicator inside video frame (clean editorial caption)
  const activeIdx = Math.min(4, Math.floor(t / 3));
  const sceneMeta = GREENSTEPS_SCENES[activeIdx];
  drawArabicText(ctx, `المشهد ${activeIdx + 1} من 5  ·  ${sceneMeta.kicker}`, w / 2, isPortrait ? 52 : 40, {
    size: isPortrait ? 18 : 16,
    weight: '500',
    color: '#9EC5BA',
    alpha: 0.9,
  });

  // =========================================================================
  // SCENE 1 (0s - 3s): THE PROBLEM — Wasted energy from 3.77M visitors
  // =========================================================================
  if (t < 3.15) {
    const p = segProgress(t, 0, 3);
    const fadeOut = 1 - segProgress(t, 2.75, 3.15);
    const fadeIn = easeOutCubic(segProgress(t, 0, 0.35));
    const alpha = fadeIn * fadeOut;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Perspective stone walkway at bottom
    const floorTopY = isPortrait ? h * 0.45 : h * 0.48;
    const floorBotY = h * 0.92;
    ctx.fillStyle = '#202B28';
    ctx.beginPath();
    ctx.moveTo(w * 0.32, floorTopY);
    ctx.lineTo(w * 0.68, floorTopY);
    ctx.lineTo(w * 0.92, floorBotY);
    ctx.lineTo(w * 0.08, floorBotY);
    ctx.closePath();
    ctx.fill();

    // Tile grid lines on muted walkway
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i <= 6; i++) {
      const fy = floorTopY + ((floorBotY - floorTopY) * i) / 6;
      const spread = 0.18 + (0.42 - 0.18) * (i / 6);
      ctx.beginPath();
      ctx.moveTo(w * (0.5 - spread), fy);
      ctx.lineTo(w * (0.5 + spread), fy);
      ctx.stroke();
    }

    // Sequential footprints fading without harvesting energy
    const stepTimes = [0.25, 0.7, 1.15, 1.6, 2.05, 2.45];
    stepTimes.forEach((st, idx) => {
      const local = t - st;
      if (local > 0 && local < 1.35) {
        const stepAlpha = Math.sin((local / 1.35) * Math.PI) * 0.75;
        const progressY = idx / (stepTimes.length - 1);
        const fy = floorBotY - 55 - progressY * (floorBotY - floorTopY - 85);
        const isRight = idx % 2 === 0;
        const fx = w / 2 + (isRight ? 28 : -28) * (1 - progressY * 0.4);
        const scale = 1.15 - progressY * 0.45;

        // Fading grey ripple (lost mechanical energy)
        ctx.save();
        ctx.strokeStyle = `rgba(180, 190, 185, ${stepAlpha * 0.5})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(fx, fy, (18 + local * 26) * scale, (8 + local * 12) * scale, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        drawFootprint(ctx, fx, fy, scale, 0, isRight, '#94A39E', stepAlpha);
      }
    });

    // Kinetic Stat Counter: 3.77 Million
    const countVal = (easeOutCubic(segProgress(t, 0.2, 1.8)) * 3.77).toFixed(2);
    drawArabicText(ctx, `${countVal} مليون زائر في ربع واحد`, w / 2, isPortrait ? h * 0.22 : h * 0.22, {
      size: isPortrait ? 44 : 52,
      weight: '700',
      color: '#F6F5F1',
    });

    drawArabicText(ctx, 'طاقة تُهدر... وممرات لا تتفاعل', w / 2, isPortrait ? h * 0.30 : h * 0.33, {
      size: isPortrait ? 26 : 30,
      weight: '500',
      color: '#C78A5B',
    });

    const barW = isPortrait ? w * 0.5 : w * 0.32;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    roundRectPath(ctx, w / 2 - barW / 2, isPortrait ? h * 0.36 : h * 0.4, barW, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#C78A5B';
    roundRectPath(ctx, w / 2 - barW / 2, isPortrait ? h * 0.36 : h * 0.4, barW * (1 - p * 0.65), 6, 3);
    ctx.fill();

    ctx.restore();
  }

  // =========================================================================
  // SCENE 2 (3s - 6s): TECHNICAL PATH — 3-layer Piezoelectric Tile Cross-section
  // =========================================================================
  if (t >= 2.85 && t < 6.15) {
    const p = segProgress(t, 3, 6);
    const fadeIn = easeOutCubic(segProgress(t, 2.85, 3.25));
    const fadeOut = 1 - segProgress(t, 5.75, 6.15);
    const alpha = fadeIn * fadeOut;

    ctx.save();
    ctx.globalAlpha = alpha;

    drawArabicText(ctx, 'المسار التقني: كيف تولّد البلاطة الكهرباء؟', w / 2, isPortrait ? h * 0.14 : h * 0.16, {
      size: isPortrait ? 32 : 38,
      weight: '700',
      color: '#FFFFFF',
    });

    // Press cycle at t=3.8..4.6 and t=4.9..5.6
    const press1 = Math.sin(clamp01((t - 3.6) / 0.85) * Math.PI);
    const press2 = Math.sin(clamp01((t - 4.7) / 0.85) * Math.PI);
    const pressAmount = Math.max(press1, press2);
    const energyGlow = easeOutCubic(clamp01((t - 3.7) / 1.4));

    const boxW = isPortrait ? w * 0.72 : w * 0.38;
    const boxX = isPortrait ? (w - boxW) / 2 : w * 0.14;
    const baseY = isPortrait ? h * 0.38 : h * 0.40;
    const compressOffset = pressAmount * 14;

    // Shoe sole stepping down from above (only sole silhouette, no face/person)
    const shoeY = baseY - 68 + compressOffset * 1.6 + (1 - easeOutCubic(segProgress(t, 3.1, 3.7))) * -40;
    ctx.save();
    ctx.fillStyle = '#E6E2D8';
    ctx.beginPath();
    ctx.ellipse(boxX + boxW * 0.5, shoeY, 64, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // Shoe heel block
    roundRectPath(ctx, boxX + boxW * 0.5 - 62, shoeY - 22, 44, 20, 6);
    ctx.fill();
    // Forefoot upper curve (no leg, no face)
    ctx.beginPath();
    ctx.moveTo(boxX + boxW * 0.5 - 16, shoeY - 4);
    ctx.quadraticCurveTo(boxX + boxW * 0.5 + 30, shoeY - 32, boxX + boxW * 0.5 + 64, shoeY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Layer 1: Top Tile (١. البلاطة)
    const l1Y = baseY + compressOffset;
    ctx.fillStyle = '#D5CFC2';
    roundRectPath(ctx, boxX, l1Y, boxW, 38, 6);
    ctx.fill();
    ctx.strokeStyle = pressAmount > 0.2 ? '#4ADE80' : '#8FA39B';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Layer 2: Springs & Piezo Discs (٢. الزنبرك والأقراص)
    const l2Y = l1Y + 46;
    const l2H = 74 - compressOffset * 0.6;
    ctx.fillStyle = '#153830';
    roundRectPath(ctx, boxX + 12, l2Y, boxW - 24, l2H, 6);
    ctx.fill();

    // Draw 2 metallic springs + central glowing piezo discs
    const springXs = [boxX + boxW * 0.22, boxX + boxW * 0.78];
    springXs.forEach((sx) => {
      ctx.strokeStyle = '#9FB5AE';
      ctx.lineWidth = 3;
      ctx.beginPath();
      const coils = 5;
      for (let c = 0; c <= coils; c++) {
        const cy = l2Y + 8 + ((l2H - 16) * c) / coils;
        const cx = sx + (c % 2 === 0 ? -14 : 14);
        if (c === 0) ctx.moveTo(sx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    });

    // Central piezoelectric disc stack
    const discColor = pressAmount > 0.15 ? '#4ADE80' : '#2DD4BF';
    ctx.fillStyle = discColor;
    for (let d = 0; d < 3; d++) {
      roundRectPath(ctx, boxX + boxW * 0.5 - 38, l2Y + 14 + d * ((l2H - 28) / 3), 76, 10, 4);
      ctx.fill();
    }

    // Layer 3: Collection & Protection Unit (٣. التجميع والحماية)
    const l3Y = baseY + 132;
    ctx.fillStyle = '#0B241E';
    roundRectPath(ctx, boxX + 12, l3Y, boxW - 24, 62, 8);
    ctx.fill();
    ctx.strokeStyle = '#2DD4BF';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Glowing battery / capacitor bars inside Layer 3
    for (let b = 0; b < 5; b++) {
      const activeBar = energyGlow > b * 0.18;
      ctx.fillStyle = activeBar ? '#4ADE80' : 'rgba(255,255,255,0.12)';
      roundRectPath(ctx, boxX + 36 + b * ((boxW - 88) / 5), l3Y + 18, (boxW - 120) / 5, 26, 4);
      ctx.fill();
    }

    // Conduit wire sending electricity from Layer 3 to LED Bollard on the right / bottom
    const conduitStartX = isPortrait ? boxX + boxW * 0.5 : boxX + boxW - 12;
    const conduitStartY = isPortrait ? l3Y + 62 : l3Y + 31;
    const bollardX = isPortrait ? w * 0.5 : w * 0.76;
    const bollardY = isPortrait ? h * 0.77 : baseY + 185;

    ctx.strokeStyle = 'rgba(74, 222, 128, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(conduitStartX, conduitStartY);
    if (isPortrait) {
      ctx.lineTo(bollardX, bollardY - 60);
    } else {
      ctx.lineTo(bollardX - 80, conduitStartY);
      ctx.lineTo(bollardX, bollardY - 12);
    }
    ctx.stroke();

    // Animated pulse dot along conduit
    const pulseT = (p * 3) % 1;
    const px = isPortrait
      ? conduitStartX
      : conduitStartX + (bollardX - conduitStartX) * pulseT;
    const py = isPortrait
      ? conduitStartY + (bollardY - 60 - conduitStartY) * pulseT
      : conduitStartY + (bollardY - 12 - conduitStartY) * clamp01((pulseT - 0.6) * 2.5);
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();

    // LED Bollard Lamp illuminating
    const lampRadius = 45 + energyGlow * 65;
    const grad = ctx.createRadialGradient(bollardX, bollardY - 90, 6, bollardX, bollardY - 90, lampRadius);
    grad.addColorStop(0, `rgba(74, 222, 128, ${0.85 * energyGlow})`);
    grad.addColorStop(1, 'rgba(74, 222, 128, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bollardX, bollardY - 90, lampRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#244A40';
    roundRectPath(ctx, bollardX - 16, bollardY - 110, 32, 110, 6);
    ctx.fill();
    ctx.fillStyle = energyGlow > 0.2 ? '#86EFAC' : '#475569';
    roundRectPath(ctx, bollardX - 12, bollardY - 102, 24, 26, 4);
    ctx.fill();

    // Clear Arabic Labels for the 3 layers
    if (!isPortrait) {
      drawArabicText(ctx, '١. البلاطة السطحية', boxX + boxW + 125, l1Y + 19, {
        size: 18,
        color: '#E6E2D8',
        align: 'right',
      });
      drawArabicText(ctx, '٢. الزنبرك والأقراص', boxX + boxW + 125, l2Y + l2H / 2, {
        size: 18,
        color: '#4ADE80',
        align: 'right',
      });
      drawArabicText(ctx, '٣. التجميع والحماية', boxX + boxW + 125, l3Y + 31, {
        size: 18,
        color: '#2DD4BF',
        align: 'right',
      });
      drawArabicText(ctx, 'إنارة LED نظيفة', bollardX, bollardY + 26, {
        size: 19,
        color: '#86EFAC',
      });
    } else {
      drawArabicText(ctx, '١. البلاطة  ·  ٢. الزنبرك والأقراص  ·  ٣. التجميع والحماية', w / 2, h * 0.87, {
        size: 18,
        color: '#A7F3D0',
      });
    }

    ctx.restore();
  }

  // =========================================================================
  // SCENE 3 (6s - 9s): ENVIRONMENTAL PATH — Illuminated Walkway & Green Units
  // =========================================================================
  if (t >= 5.85 && t < 9.15) {
    const p = segProgress(t, 6, 9);
    const fadeIn = easeOutCubic(segProgress(t, 5.85, 6.25));
    const fadeOut = 1 - segProgress(t, 8.75, 9.15);
    const alpha = fadeIn * fadeOut;

    ctx.save();
    ctx.globalAlpha = alpha;

    drawArabicText(ctx, 'المسار البيئي: إضاءة تفاعلية ووحدات خضراء', w / 2, isPortrait ? h * 0.14 : h * 0.16, {
      size: isPortrait ? 31 : 38,
      weight: '700',
      color: '#FFFFFF',
    });
    drawArabicText(ctx, 'تمتص الكربون وتلطف الأجواء المحيطة بالمشاة', w / 2, isPortrait ? h * 0.20 : h * 0.24, {
      size: isPortrait ? 20 : 22,
      weight: '400',
      color: '#A7F3D0',
    });

    // Perspective illuminated pathway (inspired by Slide 7 artwork)
    const horizonY = isPortrait ? h * 0.40 : h * 0.38;
    const bottomY = h * 0.90;
    const rows = 8;
    const cols = 5;

    for (let r = 0; r < rows; r++) {
      const t0 = r / rows;
      const t1 = (r + 1) / rows;
      const y0 = horizonY + (bottomY - horizonY) * (t0 * t0 * 0.55 + t0 * 0.45);
      const y1 = horizonY + (bottomY - horizonY) * (t1 * t1 * 0.55 + t1 * 0.45);
      const halfW0 = w * (0.09 + 0.34 * t0);
      const halfW1 = w * (0.09 + 0.34 * t1);

      for (let c = 0; c < cols; c++) {
        const c0 = -1 + (2 * c) / cols;
        const c1 = -1 + (2 * (c + 1)) / cols;

        const isCenterStep = (r + c) % 2 === 0 && (c === 1 || c === 2 || c === 3);
        const waveTrigger = clamp01((p * 1.4 - (rows - r) * 0.08) * 2.5);
        const lit = isCenterStep && waveTrigger > 0.2;

        ctx.fillStyle = lit
          ? `rgba(74, 222, 128, ${0.25 + 0.55 * waveTrigger})`
          : '#16352E';
        ctx.strokeStyle = 'rgba(255,255,255,0.10)';
        ctx.lineWidth = 1.2;

        ctx.beginPath();
        ctx.moveTo(w / 2 + halfW0 * c0, y0);
        ctx.lineTo(w / 2 + halfW0 * c1, y0);
        ctx.lineTo(w / 2 + halfW1 * c1, y1);
        ctx.lineTo(w / 2 + halfW1 * c0, y1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Green Carbon-Absorbing Planter Units along both sides
    const planterDepths = [0.22, 0.52, 0.82];
    planterDepths.forEach((d, idx) => {
      const py = horizonY + (bottomY - horizonY) * (d * d * 0.55 + d * 0.45);
      const halfW = w * (0.09 + 0.34 * d);
      const sz = 24 + d * 28;

      [-1, 1].forEach((side) => {
        const px = w / 2 + side * (halfW + sz * 0.9);
        // Planter base
        ctx.fillStyle = '#244A40';
        roundRectPath(ctx, px - sz * 0.7, py - sz * 0.35, sz * 1.4, sz * 0.55, 5);
        ctx.fill();
        // Green foliage clusters
        ctx.fillStyle = idx % 2 === 0 ? '#16A34A' : '#22C55E';
        ctx.beginPath();
        ctx.arc(px, py - sz * 0.5, sz * 0.52, 0, Math.PI * 2);
        ctx.arc(px - sz * 0.38, py - sz * 0.38, sz * 0.38, 0, Math.PI * 2);
        ctx.arc(px + sz * 0.38, py - sz * 0.38, sz * 0.38, 0, Math.PI * 2);
        ctx.fill();

        // CO2 absorption particle flowing down into plant
        const co2Y = py - sz * 1.6 + ((p * 2 + idx * 0.3) % 1) * (sz * 1.0);
        const co2Alpha = 1 - ((p * 2 + idx * 0.3) % 1);
        ctx.save();
        ctx.globalAlpha = alpha * co2Alpha * 0.85;
        ctx.strokeStyle = '#9EC5BA';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, co2Y, 12, 0, Math.PI * 2);
        ctx.stroke();
        drawArabicText(ctx, 'CO₂', px, co2Y + 1, {
          size: 10,
          color: '#D1FAE5',
          fontFamily: '"IBM Plex Mono", monospace',
        });
        ctx.restore();
      });
    });

    ctx.restore();
  }

  // =========================================================================
  // SCENE 4 (9s - 12s): INTERACTIVE PATH — Visitor App (8,420 steps, 36 Wh, +240 pts)
  // =========================================================================
  if (t >= 8.85 && t < 12.15) {
    const p = segProgress(t, 9, 12);
    const fadeIn = easeOutCubic(segProgress(t, 8.85, 9.25));
    const fadeOut = 1 - segProgress(t, 11.75, 12.15);
    const alpha = fadeIn * fadeOut;

    ctx.save();
    ctx.globalAlpha = alpha;

    const phoneW = isPortrait ? w * 0.54 : 250;
    const phoneH = isPortrait ? h * 0.54 : 470;
    const phoneX = isPortrait ? (w - phoneW) / 2 : w * 0.18;
    const phoneY = isPortrait ? h * 0.32 : (h - phoneH) / 2 + 25;

    // Phone outer frame
    ctx.fillStyle = '#0A211C';
    roundRectPath(ctx, phoneX, phoneY, phoneW, phoneH, 28);
    ctx.fill();
    ctx.strokeStyle = '#2DD4BF';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Inner screen
    const pad = 12;
    ctx.fillStyle = '#F6F5F1';
    roundRectPath(ctx, phoneX + pad, phoneY + pad, phoneW - pad * 2, phoneH - pad * 2, 20);
    ctx.fill();

    const sCx = phoneX + phoneW / 2;
    const animProg = easeOutCubic(segProgress(t, 9.15, 10.9));

    // App metrics directly matching Slide 6
    const stepsVal = Math.round(8420 * animProg).toLocaleString('en-US');
    const energyVal = Math.round(36 * animProg);
    const pointsVal = Math.round(240 * animProg);

    drawArabicText(ctx, 'خطوات اليوم', sCx, phoneY + 52, { size: 14, color: '#51635E' });
    drawArabicText(ctx, stepsVal, sCx, phoneY + 84, {
      size: 34,
      weight: '700',
      color: '#0E3B33',
      fontFamily: '"IBM Plex Mono", monospace',
    });

    drawArabicText(ctx, 'الطاقة المولّدة', sCx, phoneY + 124, { size: 13, color: '#51635E' });
    drawArabicText(ctx, `${energyVal} Wh`, sCx, phoneY + 150, {
      size: 22,
      weight: '700',
      color: '#16A34A',
      fontFamily: '"IBM Plex Mono", monospace',
    });

    // Animated green bar chart inside app
    const bars = [0.45, 0.65, 0.85, 0.72, 1.0];
    const chartBaseY = phoneY + phoneH - 150;
    const barW = (phoneW - 72) / bars.length - 8;
    bars.forEach((bh, idx) => {
      const hVal = 95 * bh * animProg;
      const bx = phoneX + 36 + idx * (barW + 8);
      ctx.fillStyle = idx === 4 ? '#16A34A' : '#4ADE80';
      roundRectPath(ctx, bx, chartBaseY - hVal, barW, hVal, 4);
      ctx.fill();
    });

    drawArabicText(ctx, 'النقاط الخضراء', sCx, phoneY + phoneH - 112, { size: 13, color: '#51635E' });
    drawArabicText(ctx, `+${pointsVal}`, sCx, phoneY + phoneH - 82, {
      size: 26,
      weight: '700',
      color: '#0E3B33',
      fontFamily: '"IBM Plex Mono", monospace',
    });

    // Redeem button inside phone
    ctx.fillStyle = '#0E3B33';
    roundRectPath(ctx, phoneX + 30, phoneY + phoneH - 54, phoneW - 60, 30, 8);
    ctx.fill();
    drawArabicText(ctx, 'استبدل نقاطك بمزايا', sCx, phoneY + phoneH - 39, {
      size: 13,
      weight: '600',
      color: '#FFFFFF',
    });

    // Side callouts (Desktop) or Top Headline (Portrait)
    if (!isPortrait) {
      drawArabicText(ctx, 'المسار التفاعلي: تطبيق الزائر', w * 0.67, h * 0.25, {
        size: 36,
        weight: '700',
        color: '#FFFFFF',
      });

      const items = [
        { title: 'بيانات فورية', desc: 'رصد حي للخطوات والطاقة المولّدة والأثر البيئي' },
        { title: 'نقاط خضراء (+240)', desc: 'تحويل كل مشوار إلى مكافآت ومزايا لدى الشركاء' },
        { title: 'مشاركة مستدامة', desc: 'تعزيز سلوك المشي الصديق للبيئة في معالم المدينة' },
      ];
      items.forEach((item, idx) => {
        const itemAlpha = easeOutCubic(clamp01((p - idx * 0.16) * 3));
        const iy = h * 0.42 + idx * 115;
        ctx.save();
        ctx.globalAlpha = alpha * itemAlpha;
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        roundRectPath(ctx, w * 0.46, iy - 34, w * 0.42, 86, 12);
        ctx.fill();
        drawArabicText(ctx, item.title, w * 0.85, iy - 6, {
          size: 22,
          weight: '700',
          color: '#4ADE80',
          align: 'right',
        });
        drawArabicText(ctx, item.desc, w * 0.85, iy + 26, {
          size: 17,
          weight: '400',
          color: '#E2ECE8',
          align: 'right',
        });
        ctx.restore();
      });
    } else {
      drawArabicText(ctx, 'المسار التفاعلي: خطواتك تتحول لنقاط خضراء', w / 2, h * 0.16, {
        size: 28,
        weight: '700',
        color: '#FFFFFF',
      });
      drawArabicText(ctx, 'بيانات فورية · مكافآت ومزايا مستدامة', w / 2, h * 0.22, {
        size: 19,
        color: '#A7F3D0',
      });
    }

    ctx.restore();
  }

  // =========================================================================
  // SCENE 5 (12s - 15s): QUBA BOULEVARD & LANDMARKS -> GREENSTEPS BRAND CLOSE
  // =========================================================================
  if (t >= 11.85) {
    const p = segProgress(t, 12, 15);
    const fadeIn = easeOutCubic(segProgress(t, 11.85, 12.25));

    ctx.save();
    ctx.globalAlpha = fadeIn;

    // Horizon line & Mount Uhud silhouette
    const horizonY = isPortrait ? h * 0.62 : h * 0.60;
    ctx.fillStyle = '#184A40';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    ctx.lineTo(w * 0.16, horizonY - 68);
    ctx.lineTo(w * 0.32, horizonY - 22);
    ctx.lineTo(w * 0.48, horizonY - 84);
    ctx.lineTo(w * 0.66, horizonY - 20);
    ctx.lineTo(w * 0.84, horizonY - 58);
    ctx.lineTo(w, horizonY - 12);
    ctx.lineTo(w, horizonY + 8);
    ctx.lineTo(0, horizonY + 8);
    ctx.closePath();
    ctx.fill();

    // Stylized Mosque Domes & Minarets silhouette (Al-Masjid An-Nabawi & Quba)
    ctx.fillStyle = '#F6F5F1';
    const drawDomeComplex = (cx: number, cy: number, scale: number, greenDome: boolean) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      // Base wall
      ctx.fillStyle = '#EAE6DC';
      ctx.fillRect(-75, -36, 150, 36);
      // Minarets
      [-86, 76].forEach((mx) => {
        ctx.fillStyle = '#EAE6DC';
        ctx.fillRect(mx, -98, 10, 98);
        ctx.beginPath();
        ctx.arc(mx + 5, -98, 6, Math.PI, 0);
        ctx.fill();
      });
      // Main dome
      ctx.fillStyle = greenDome ? '#16A34A' : '#EAE6DC';
      ctx.beginPath();
      ctx.arc(0, -36, 26, Math.PI, 0);
      ctx.fill();
      // Side domes
      ctx.fillStyle = '#EAE6DC';
      [-42, 42].forEach((dx) => {
        ctx.beginPath();
        ctx.arc(dx, -36, 15, Math.PI, 0);
        ctx.fill();
      });
      ctx.restore();
    };

    drawDomeComplex(w * 0.24, horizonY, isPortrait ? 0.65 : 0.9, true);
    drawDomeComplex(w * 0.76, horizonY, isPortrait ? 0.65 : 0.9, false);

    // Glowing smart pathway connecting landmarks at bottom
    const roadTop = horizonY;
    const roadBot = h;
    ctx.fillStyle = '#09231E';
    ctx.fillRect(0, roadTop, w, roadBot - roadTop);

    const pathGlow = easeInOutCubic(segProgress(t, 12.1, 13.8));
    ctx.fillStyle = '#16A34A';
    ctx.beginPath();
    ctx.moveTo(w * 0.45, roadTop);
    ctx.lineTo(w * 0.55, roadTop);
    ctx.lineTo(w * (0.5 + 0.24 * pathGlow), roadBot);
    ctx.lineTo(w * (0.5 - 0.24 * pathGlow), roadBot);
    ctx.closePath();
    ctx.fill();

    // Illuminated tile segments on the connecting Quba boulevard
    for (let i = 0; i < 6; i++) {
      const ty = roadTop + 16 + ((roadBot - roadTop - 30) * i) / 6;
      const tw = 30 + i * 24;
      ctx.fillStyle = `rgba(167, 243, 208, ${0.4 + 0.4 * Math.sin(p * 6 - i)})`;
      roundRectPath(ctx, w / 2 - tw / 2, ty, tw, 12, 4);
      ctx.fill();
    }

    // Final Brand Lockup
    const brandScale = 0.94 + 0.06 * easeOutCubic(segProgress(t, 12.4, 13.5));
    ctx.save();
    ctx.translate(w / 2, isPortrait ? h * 0.28 : h * 0.25);
    ctx.scale(brandScale, brandScale);

    drawArabicText(ctx, 'GreenSteps', 0, -24, {
      size: isPortrait ? 52 : 64,
      weight: '700',
      color: '#FFFFFF',
      fontFamily: '"Plus Jakarta Sans", sans-serif',
    });
    drawArabicText(ctx, 'ممر سياحي ذكي ومستدام في المدينة المنورة', 0, 34, {
      size: isPortrait ? 22 : 28,
      weight: '600',
      color: '#A7F3D0',
    });
    drawArabicText(ctx, 'جادة قباء · محيط المسجد النبوي · جبل أحد  |  فريق درب', 0, 76, {
      size: isPortrait ? 15 : 18,
      weight: '400',
      color: '#D1DFDA',
    });

    ctx.restore();
    ctx.restore();
  }
}

export const MotionVideoCanvas: React.FC<MotionVideoCanvasProps> = ({
  aspectRatio,
  onAspectRatioChange,
  externalSeekSec,
  onTimeUpdate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastStepCueRef = useRef<number>(-1);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [sfxEnabled, setSfxEnabled] = useState(false); // Silent by default, strictly NO music
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const [playerMode, setPlayerMode] = useState<'interactive' | 'mp4'>('interactive');
  const [copiedLink, setCopiedLink] = useState(false);

  const ratioSlug = aspectRatio === '9:16' ? '9x16' : '16x9';
  const relativeVideoPath = `/videos/greensteps-15s-${ratioSlug}.mp4`;
  const downloadVideoPath = `/api/download-video/${ratioSlug}`;
  const fullVideoUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${relativeVideoPath}`
      : relativeVideoPath;

  const handleCopyVideoLink = async () => {
    try {
      await navigator.clipboard.writeText(fullVideoUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const timeRef = useRef(0);
  const isPlayingRef = useRef(true);
  const sfxRef = useRef(false);

  const dims =
    aspectRatio === '16:9' ? { width: 1280, height: 720 } : { width: 720, height: 1280 };

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    sfxRef.current = sfxEnabled;
  }, [sfxEnabled]);

  useEffect(() => {
    if (typeof externalSeekSec === 'number' && !isExporting) {
      timeRef.current = Math.max(0, Math.min(TOTAL_DURATION_SEC, externalSeekSec));
      setCurrentTime(timeRef.current);
      setIsPlaying(true);
    }
  }, [externalSeekSec, isExporting]);

  // Subtle non-musical tactile footstep / LED pulse click SFX only (never music)
  const playSubtleMechanicalPulse = (timeSec: number) => {
    if (!sfxRef.current) return;
    const cueIndex = Math.floor(timeSec * 2);
    if (cueIndex === lastStepCueRef.current) return;
    lastStepCueRef.current = cueIndex;

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const actx = audioCtxRef.current;
      if (actx.state === 'suspended') {
        void actx.resume();
      }
      const osc = actx.createOscillator();
      const gain = actx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(timeSec >= 3 && timeSec < 6 ? 210 : 140, actx.currentTime);
      gain.gain.setValueAtTime(0.025, actx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.06);
      osc.connect(gain);
      gain.connect(actx.destination);
      osc.start();
      osc.stop(actx.currentTime + 0.065);
    } catch {
      // AudioContext unavailable in restricted context
    }
  };

  useEffect(() => {
    let rafId = 0;
    let lastTimestamp = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
      lastTimestamp = now;

      if (isPlayingRef.current && !isExporting) {
        let next = timeRef.current + dt;
        if (next >= TOTAL_DURATION_SEC) {
          next = 0;
        }
        timeRef.current = next;
        setCurrentTime(next);
        onTimeUpdate?.(next);
        playSubtleMechanicalPulse(next);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderGreenStepsFrame(ctx, canvas.width, canvas.height, timeRef.current);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [aspectRatio, isExporting, onTimeUpdate]);

  const handleRestart = () => {
    timeRef.current = 0;
    setCurrentTime(0);
    setIsPlaying(true);
    lastStepCueRef.current = -1;
  };

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    timeRef.current = val;
    setCurrentTime(val);
    onTimeUpdate?.(val);
  };

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || isExporting) return;
    setExportError(null);

    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      setExportError('المتصفح الحالي لا يدعم تصدير الفيديو المباشر عبر MediaRecorder.');
      return;
    }

    const preferredTypes = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const mimeType = preferredTypes.find((type) => MediaRecorder.isTypeSupported(type)) || '';
    if (!mimeType) {
      setExportError('تنسيق WebM غير مدعوم في هذا المتصفح.');
      return;
    }

    setIsExporting(true);
    setIsPlaying(false);
    setExportProgress(0);

    try {
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 4_500_000,
      });

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      const recordingDone = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: mimeType }));
        };
      });

      recorder.start(250);

      const startMs = performance.now();
      const totalMs = TOTAL_DURATION_SEC * 1000;

      await new Promise<void>((resolve) => {
        const tickExport = (now: number) => {
          const elapsedMs = now - startMs;
          const tSec = Math.min(TOTAL_DURATION_SEC, elapsedMs / 1000);
          timeRef.current = tSec;
          setCurrentTime(tSec);
          setExportProgress(Math.min(100, Math.round((elapsedMs / totalMs) * 100)));

          const ctx = canvas.getContext('2d');
          if (ctx) {
            renderGreenStepsFrame(ctx, canvas.width, canvas.height, tSec);
          }

          if (elapsedMs < totalMs) {
            requestAnimationFrame(tickExport);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(tickExport);
      });

      recorder.stop();
      const blob = await recordingDone;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `greensteps-motion-15s-${aspectRatio.replace(':', 'x')}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      setExportError('تعذر إكمال تسجيل الفيديو. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsExporting(false);
      setExportProgress(0);
      timeRef.current = 0;
      setCurrentTime(0);
      setIsPlaying(true);
    }
  };

  const activeSceneIdx = Math.min(4, Math.floor(currentTime / 3));

  return (
    <div className="bg-white border border-[#DCE4E0] rounded-2xl p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EAEFEA]">
        <div>
          <h2 className="text-lg font-semibold text-[#14201D]">
            معاينة فيديو الموشن جرافيك (15 ثانية)
          </h2>
          <p className="text-xs text-[#51635E] mt-1">
            صامت بدون موسيقى · بدون ظهور أوجه أشخاص · دقة عالية جاهزة للعرض
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F1F4F2] rounded-lg" role="group" aria-label="وضع العرض">
            <button
              type="button"
              onClick={() => setPlayerMode('interactive')}
              disabled={isExporting}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                playerMode === 'interactive'
                  ? 'bg-[#0E3B33] text-white'
                  : 'text-[#42544F] hover:text-[#14201D]'
              }`}
            >
              عرض تفاعلي
            </button>
            <button
              type="button"
              onClick={() => setPlayerMode('mp4')}
              disabled={isExporting}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                playerMode === 'mp4'
                  ? 'bg-[#0E3B33] text-white'
                  : 'text-[#42544F] hover:text-[#14201D]'
              }`}
            >
              ملف MP4
            </button>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F1F4F2] rounded-lg" role="group" aria-label="نسبة العرض">
            <button
              type="button"
              onClick={() => onAspectRatioChange('16:9')}
              disabled={isExporting}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                aspectRatio === '16:9'
                  ? 'bg-[#0E3B33] text-white'
                  : 'text-[#42544F] hover:text-[#14201D]'
              }`}
            >
              16:9 أفقي
            </button>
            <button
              type="button"
              onClick={() => onAspectRatioChange('9:16')}
              disabled={isExporting}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                aspectRatio === '9:16'
                  ? 'bg-[#0E3B33] text-white'
                  : 'text-[#42544F] hover:text-[#14201D]'
              }`}
            >
              9:16 عمودي
            </button>
          </div>
        </div>
      </div>

      {/* Viewport: Canvas Interactive Player or Direct MP4 Video */}
      <div className="mt-5 flex justify-center bg-[#0D1E1A] rounded-xl overflow-hidden border border-[#1E3B34] p-2 sm:p-4">
        {playerMode === 'mp4' ? (
          <video
            key={relativeVideoPath}
            src={relativeVideoPath}
            controls
            autoPlay
            loop
            playsInline
            className={
              aspectRatio === '16:9'
                ? 'w-full aspect-video max-h-[540px] object-contain rounded-lg bg-black'
                : 'h-[500px] sm:h-[560px] aspect-[9/16] object-contain rounded-lg bg-black'
            }
          />
        ) : (
          <canvas
            ref={canvasRef}
            width={dims.width}
            height={dims.height}
            className={
              aspectRatio === '16:9'
                ? 'w-full aspect-video max-h-[540px] object-contain rounded-lg'
                : 'h-[500px] sm:h-[560px] aspect-[9/16] object-contain rounded-lg'
            }
          />
        )}
      </div>

      {/* Interactive Timeline & Transport Controls */}
      <div className="mt-5 space-y-4">
        <div className="flex items-center gap-3">
          <span className="font-mono-tabular text-xs font-medium text-[#14201D] w-14 text-left shrink-0">
            00:{Math.floor(currentTime).toString().padStart(2, '0')}
          </span>
          <input
            type="range"
            min={0}
            max={TOTAL_DURATION_SEC}
            step={0.05}
            value={currentTime}
            onChange={handleScrub}
            disabled={isExporting}
            aria-label="شريط الزمن"
            className="w-full accent-[#0E3B33] cursor-pointer h-2 bg-[#E5ECE8] rounded-lg"
          />
          <span className="font-mono-tabular text-xs text-[#51635E] w-14 text-right shrink-0">
            00:15
          </span>
        </div>

        {/* 5 Scene Jump Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {GREENSTEPS_SCENES.map((scene, idx) => {
            const active = idx === activeSceneIdx;
            return (
              <button
                key={scene.id}
                type="button"
                disabled={isExporting}
                onClick={() => {
                  timeRef.current = scene.startSec;
                  setCurrentTime(scene.startSec);
                  setIsPlaying(true);
                  onTimeUpdate?.(scene.startSec);
                }}
                className={`text-right px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EBF2EF] border-[#0E3B33] text-[#0E3B33]'
                    : 'bg-white border-[#E4EAE7] text-[#51635E] hover:border-[#B6C7C0] hover:text-[#14201D]'
                }`}
              >
                <div className="font-mono-tabular text-[11px] opacity-80">{scene.kicker}</div>
                <div className="text-xs font-semibold truncate mt-0.5">{scene.title}</div>
              </button>
            );
          })}
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0E3B33] text-white text-sm font-medium hover:bg-[#134D43] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}</span>
            </button>

            <button
              type="button"
              onClick={handleRestart}
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-[#D4DFDA] text-[#14201D] text-sm font-medium hover:bg-[#F3F6F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة</span>
            </button>

            <button
              type="button"
              onClick={() => setSfxEnabled((s) => !s)}
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-[#D4DFDA] text-[#14201D] text-sm font-medium hover:bg-[#F3F6F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              title="مؤثرات نقر ميكانيكية خفيفة فقط دون أي موسيقى"
            >
              {sfxEnabled ? <Volume2 className="w-4 h-4 text-[#16A34A]" /> : <VolumeX className="w-4 h-4" />}
              <span>{sfxEnabled ? 'نبض الخطوة: مفعّل (بلا موسيقى)' : 'صامت تماماً'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={downloadVideoPath}
              download={`greensteps-15s-${ratioSlug}.mp4`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#16A34A] text-white text-sm font-semibold hover:bg-[#15803D] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>حفظ الفيديو في جهازي (MP4)</span>
            </a>

            <button
              type="button"
              onClick={handleExportVideo}
              disabled={isExporting}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-[#D4DFDA] text-[#14201D] text-xs font-medium hover:bg-[#F3F6F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70"
            >
              <span>
                {isExporting
                  ? `جاري التسجيل (${exportProgress}%)`
                  : 'تصدير WebM'}
              </span>
            </button>
          </div>
        </div>

        {/* Direct Working Video Link Bar */}
        <div className="mt-3 pt-4 border-t border-[#EAEFEA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="text-xs font-semibold text-[#14201D]">رابط الفيديو المباشر (MP4)</div>
            <div
              dir="ltr"
              className="font-mono-tabular text-xs text-[#42544F] bg-[#F6F5F1] border border-[#DCE4E0] rounded-lg px-3 py-2 truncate select-all"
            >
              {fullVideoUrl}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 sm:pt-5">
            <button
              type="button"
              onClick={handleCopyVideoLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4DFDA] bg-white text-xs font-medium text-[#14201D] hover:bg-[#F3F6F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'تم نسخ الرابط' : 'نسخ الرابط'}</span>
            </button>

            <a
              href={relativeVideoPath}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E3B33] text-white text-xs font-medium hover:bg-[#134D43] transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>فتح الفيديو</span>
            </a>
          </div>
        </div>

        {exportError && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {exportError}
          </p>
        )}
      </div>
    </div>
  );
};
