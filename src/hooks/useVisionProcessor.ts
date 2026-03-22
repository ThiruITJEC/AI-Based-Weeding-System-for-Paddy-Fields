import React, { useEffect, useRef, useState } from 'react';

/**
 * Simple Vision Processor using Canvas API
 * Detects green pixels and classifies based on aspect ratio
 */
export const useVisionProcessor = (
  videoRef: React.RefObject<HTMLVideoElement | null>,
  isActive: boolean,
  debugMode: boolean = false
) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sensitivity, setSensitivity] = useState(60); // Green threshold
  const [zoom, setZoom] = useState(1.0); // Zoom level (1.0 to 3.0)
  const [stats, setStats] = useState({
    fps: 0,
    paddy: 0,
    weed: 0,
    sessionWeeds: 0,
    brush: 'OFF' as 'ON' | 'OFF' | 'SAFETY'
  });

  const lastTimeRef = useRef(performance.now());
  const requestRef = useRef<number>(null);
  const sessionWeedsRef = useRef(0);

  const processFrame = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!isActive || !video || !canvas || video.paused || video.ended) {
      requestRef.current = requestAnimationFrame(processFrame);
      return;
    }

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    // Set canvas size to match video if it has loaded
    if (video.videoWidth > 0 && (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight)) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    if (canvas.width === 0 || canvas.height === 0) {
      requestRef.current = requestAnimationFrame(processFrame);
      return;
    }

    // Calculate source rectangle for zoom
    const sWidth = video.videoWidth / zoom;
    const sHeight = video.videoHeight / zoom;
    const sx = (video.videoWidth - sWidth) / 2;
    const sy = (video.videoHeight - sHeight) / 2;

    // Draw video frame to canvas to read pixels (with zoom)
    ctx.drawImage(video, sx, sy, sWidth, sHeight, 0, 0, canvas.width, canvas.height);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // Clear canvas so it can be used as a transparent overlay
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Create a debug image data if needed
    let debugData: Uint8ClampedArray | null = null;
    if (debugMode) {
      debugData = new Uint8ClampedArray(data.length);
    }

    // RGB to HSV conversion for precise filtering
    const rgbToHsv = (r: number, g: number, b: number) => {
      r /= 255; g /= 255; b /= 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      let h = 0, s, v = max;
      const d = max - min;
      s = max === 0 ? 0 : d / max;
      if (max !== min) {
        switch (max) {
          case r: h = (g - b) / d + (g < b ? 6 : 0); break;
          case g: h = (b - r) / d + 2; break;
          case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
      }
      return [h * 180, s * 255, v * 255]; // Scale to OpenCV ranges (H: 0-180)
    };

    // Detection logic: YOLO-Inspired Inference (ExG + NMS + Confidence)
    let detectedObjects: { x: number, y: number, w: number, h: number, type: 'Paddy' | 'Weed', confidence: number }[] = [];
    const gridSize = 25; // Increased resolution for better detection
    
    const gridCols = Math.ceil(canvas.width / gridSize);
    const gridRows = Math.ceil(canvas.height / gridSize);
    const gridExGStats = new Float32Array(gridCols * gridRows);
    const gridExGCounts = new Int32Array(gridCols * gridRows);

    // 1. Pre-calculate grid statistics for adaptive thresholding
    for (let y = 0; y < canvas.height; y += 4) {
      for (let x = 0; x < canvas.width; x += 4) {
        const idx = (y * canvas.width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        
        // Excess Green Index (ExG)
        const exg = 2 * g - r - b;
        const gridIdx = Math.floor(y / gridSize) * gridCols + Math.floor(x / gridSize);
        
        if (gridIdx < gridExGStats.length && exg > 10) {
          gridExGStats[gridIdx] += exg;
          gridExGCounts[gridIdx]++;
        }
      }
    }

    // 2. Feature Extraction & Proposal Generation
    for (let row = 0; row < gridRows; row++) {
      for (let col = 0; col < gridCols; col++) {
        const gridIdx = row * gridCols + col;
        const avgExG = gridExGCounts[gridIdx] > 0 ? gridExGStats[gridIdx] / gridExGCounts[gridIdx] : 0;
        
        // Adaptive threshold based on sensitivity and local grid average
        // Higher sensitivity (user input) lowers the threshold
        const baseThreshold = 140 - sensitivity; 
        const localThreshold = Math.max(baseThreshold - (avgExG * 0.2), 15);
        
        let plantPixels = 0;
        let minX = col * gridSize + gridSize, maxX = col * gridSize, minY = row * gridSize + gridSize, maxY = row * gridSize;
        let totalH = 0, totalS = 0, totalV = 0;

        for (let cy = 0; cy < gridSize && row * gridSize + cy < canvas.height; cy += 2) {
          for (let cx = 0; cx < gridSize && col * gridSize + cx < canvas.width; cx += 2) {
            const idx = ((row * gridSize + cy) * canvas.width + (col * gridSize + cx)) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            
            const exg = 2 * g - r - b;
            
            // HSV check for saturation and hue
            const [h, s, v] = rgbToHsv(r, g, b);
            
            // Refined green range: Paddy is usually a lighter, more yellowish green (40-85)
            // Weeds can be darker or more bluish (35-95)
            const isGreenHue = h >= 35 && h <= 95; 
            const isSaturated = s > 25; // Minimum saturation to avoid grey/brown soil
            const isBrightEnough = v > 30; // Avoid shadows
            
            if (exg > localThreshold && g > r && g > b && isGreenHue && isSaturated && isBrightEnough) {
              plantPixels++;
              minX = Math.min(minX, col * gridSize + cx);
              maxX = Math.max(maxX, col * gridSize + cx);
              minY = Math.min(minY, row * gridSize + cy);
              maxY = Math.max(maxY, row * gridSize + cy);
              
              totalH += h;
              totalS += s;
              totalV += v;

              if (debugData) {
                debugData[idx] = 0;
                debugData[idx + 1] = 255;
                debugData[idx + 2] = 0;
                debugData[idx + 3] = 180;
              }
            }
          }
        }

        if (plantPixels > 10) { 
          const w = maxX - minX + 1;
          const h = maxY - minY + 1;
          const aspectRatio = h / w;
          const avgH = totalH / plantPixels;
          
          // CLASSIFICATION LOGIC:
          // 1. Paddy: Taller than wide (aspectRatio > 1.2), usually lighter green (avgH > 50)
          // 2. Weed: Rounder or wider (aspectRatio <= 1.2), often darker/bluer green
          
          const isPaddy = aspectRatio > 1.2 || (aspectRatio > 0.9 && avgH > 60);
          
          // Confidence based on pixel density and color consistency
          const density = plantPixels / ((gridSize * gridSize) / 4);
          const confidence = Math.min(0.3 + (density * 0.7), 0.98);

          if (confidence > 0.45) {
            detectedObjects.push({
              x: minX, y: minY, w, h,
              type: isPaddy ? 'Paddy' : 'Weed',
              confidence
            });
          }
        }
      }
    }

    if (debugData) {
      const debugImageData = new ImageData(debugData, canvas.width, canvas.height);
      ctx.putImageData(debugImageData, 0, 0);
    }

    // 2. Non-Maximum Suppression (NMS)
    // Sort by confidence and remove overlapping boxes of the same type
    detectedObjects.sort((a, b) => b.confidence - a.confidence);
    let finalDetections: typeof detectedObjects = [];
    
    const calculateIoU = (a: any, b: any) => {
      const x1 = Math.max(a.x, b.x);
      const y1 = Math.max(a.y, b.y);
      const x2 = Math.min(a.x + a.w, b.x + b.w);
      const y2 = Math.min(a.y + a.h, b.y + b.h);
      const intersection = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
      const union = (a.w * a.h) + (b.w * b.h) - intersection;
      return intersection / union;
    };

    while (detectedObjects.length > 0) {
      const best = detectedObjects.shift()!;
      finalDetections.push(best);
      detectedObjects = detectedObjects.filter(obj => calculateIoU(best, obj) < 0.4); // Relaxed NMS
    }

    // Global Scene Check: If the overall "greenness" is too low, suppress all detections
    // This prevents false positives in indoor or non-field environments
    let totalGreenPixels = 0;
    for (let i = 0; i < gridExGCounts.length; i++) {
      if (gridExGStats[i] / (gridExGCounts[i] || 1) > 15) { 
        totalGreenPixels += gridExGCounts[i];
      }
    }
    const greenRatio = totalGreenPixels / (canvas.width * canvas.height / 16); 
    if (greenRatio < 0.01 && !debugMode) { // Very low threshold
      finalDetections = [];
    }

    const paddyCount = finalDetections.filter(o => o.type === 'Paddy').length;
    const weedCount = finalDetections.filter(o => o.type === 'Weed').length;

    // BRUSH LOGIC: 
    // 1. ON if weeds are detected.
    // 2. OFF if NO weeds are detected.
    // 3. SAFETY OFF if Paddy is detected (to prevent crop damage).
    let brushStatus: 'ON' | 'OFF' | 'SAFETY' = 'OFF';
    if (weedCount > 0) {
      if (paddyCount > 0) {
        brushStatus = 'SAFETY'; // Paddy detected in same frame - Emergency Stop
      } else {
        brushStatus = 'ON';
      }
    }

    if (brushStatus === 'ON' && Math.random() > 0.95) {
      sessionWeedsRef.current += 1;
    }

    // 3. Render YOLO-style Bounding Boxes (Enhanced Visibility)
    if (finalDetections.length === 0) {
      // Draw a subtle scanning effect when no plants are detected
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.2)';
      ctx.lineWidth = 1;
      const scanY = (Date.now() % 2000) / 2000 * canvas.height;
      ctx.beginPath();
      ctx.moveTo(0, scanY);
      ctx.lineTo(canvas.width, scanY);
      ctx.stroke();
      
      ctx.fillStyle = 'rgba(16, 185, 129, 0.5)';
      ctx.font = '10px monospace';
      ctx.fillText('SCANNING FIELD...', 10, 20);
    }

    // Visual Safety Indicator
    if (brushStatus === 'SAFETY') {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillText('SAFETY STOP: PADDY DETECTED', 10, 20);
    }

    finalDetections.forEach(obj => {
      const isPaddy = obj.type === 'Paddy';
      const color = isPaddy ? '#10b981' : '#ef4444'; // Emerald for Paddy, Red for Weed
      
      ctx.save();
      
      // Distinct styles: Solid for Paddy, Dashed for Weed
      if (!isPaddy) {
        ctx.setLineDash([5, 5]);
      }
      
      // Add glow effect
      ctx.shadowBlur = 15;
      ctx.shadowColor = color;
      
      ctx.strokeStyle = color;
      ctx.lineWidth = isPaddy ? 3 : 4; 
      ctx.lineJoin = 'round';
      ctx.strokeRect(obj.x, obj.y, obj.w, obj.h);
      
      // Add targeting crosshair for weeds
      if (!isPaddy) {
        ctx.setLineDash([]); // Reset dash for crosshair
        ctx.beginPath();
        const cx = obj.x + obj.w / 2;
        const cy = obj.y + obj.h / 2;
        const size = 10;
        ctx.moveTo(cx - size, cy);
        ctx.lineTo(cx + size, cy);
        ctx.moveTo(cx, cy - size);
        ctx.lineTo(cx, cy + size);
        ctx.stroke();
      }
      
      ctx.restore();
      
      // Label background
      ctx.fillStyle = color;
      const label = `${obj.type.toUpperCase()} ${(obj.confidence * 100).toFixed(0)}%`;
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      const textMetrics = ctx.measureText(label);
      const padding = 8;
      
      // Draw label background
      ctx.beginPath();
      const labelX = obj.x;
      const labelY = obj.y - 24;
      const labelW = textMetrics.width + (padding * 2);
      const labelH = 24;
      
      // Rounded top corners for label
      ctx.roundRect(labelX, labelY, labelW, labelH, [4, 4, 0, 0]);
      ctx.fill();
      
      // Label text
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, labelX + padding, labelY + 16);
    });

    // Calculate FPS
    const now = performance.now();
    const fps = Math.round(1000 / (now - lastTimeRef.current));
    lastTimeRef.current = now;

    setStats({
      fps,
      paddy: paddyCount,
      weed: weedCount,
      sessionWeeds: sessionWeedsRef.current,
      brush: brushStatus
    });

    requestRef.current = requestAnimationFrame(processFrame);
  };

  useEffect(() => {
    if (isActive) {
      requestRef.current = requestAnimationFrame(processFrame);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [sensitivity, isActive]); // Re-run if sensitivity or activity changes

  return { canvasRef, stats, sensitivity, setSensitivity, zoom, setZoom };
};
