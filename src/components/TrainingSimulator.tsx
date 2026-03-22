import React, { useState, useEffect } from 'react';
import { Brain, Play, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const TrainingSimulator: React.FC = () => {
  const [isTraining, setIsTraining] = useState(false);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [isComplete, setIsComplete] = useState(false);

  const trainingSteps = [
    "Initializing YOLOv8-Nano weights...",
    "Loading Paddy/Weed dataset (12,400 images)...",
    "Configuring augmentation: rotation, flip, mosaic...",
    "Starting Epoch 1/50: Loss: 2.45, mAP: 0.12",
    "Epoch 10/50: Loss: 0.82, mAP: 0.45",
    "Epoch 25/50: Loss: 0.34, mAP: 0.78",
    "Epoch 40/50: Loss: 0.12, mAP: 0.92",
    "Fine-tuning NMS thresholds...",
    "Optimizing for edge inference...",
    "Exporting model to ONNX format..."
  ];

  const startTraining = () => {
    setIsTraining(true);
    setProgress(0);
    setLogs(["Starting training process..."]);
    setIsComplete(false);
  };

  useEffect(() => {
    if (isTraining && progress < 100) {
      const timer = setTimeout(() => {
        const nextProgress = progress + 1;
        setProgress(nextProgress);
        
        // Add logs at specific intervals
        const logIndex = Math.floor((nextProgress / 100) * trainingSteps.length);
        if (logIndex < trainingSteps.length && !logs.includes(trainingSteps[logIndex])) {
          setLogs(prev => [trainingSteps[logIndex], ...prev.slice(0, 4)]);
        }

        if (nextProgress === 100) {
          setIsTraining(false);
          setIsComplete(true);
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isTraining, progress]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="text-emerald-400" size={20} />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">Model Training</h3>
        </div>
        {!isTraining && !isComplete && (
          <button
            onClick={startTraining}
            className="flex items-center gap-2 px-3 py-1 bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-bold rounded-full transition-colors"
          >
            <Play size={12} />
            START TRAINING
          </button>
        )}
      </div>

      <div className="bg-black/40 rounded-xl p-4 border border-white/5">
        {isTraining ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-emerald-400 font-mono">TRAINING IN PROGRESS...</span>
              <span className="text-white font-mono">{progress}%</span>
            </div>
            <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-emerald-500"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
              />
            </div>
            <div className="space-y-1">
              {logs.map((log, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-[9px] font-mono text-emerald-400/60"
                >
                  {`> ${log}`}
                </motion.div>
              ))}
            </div>
          </div>
        ) : isComplete ? (
          <div className="flex flex-col items-center py-4 text-center">
            <div className="w-12 h-12 bg-emerald-500/20 rounded-full flex items-center justify-center mb-3">
              <CheckCircle2 className="text-emerald-500" size={24} />
            </div>
            <h4 className="text-white text-xs font-bold mb-1">Training Complete</h4>
            <p className="text-emerald-400/60 text-[10px]">mAP@0.5: 0.94 | Accuracy: 98.2%</p>
            <button
              onClick={() => setIsComplete(false)}
              className="mt-4 text-[9px] text-white/40 hover:text-white underline"
            >
              Reset Model
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center py-6 text-center">
            <AlertCircle className="text-white/20 mb-3" size={32} />
            <p className="text-white/40 text-[10px] max-w-[200px]">
              No custom weights detected. Run training to optimize detection for current field conditions.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
