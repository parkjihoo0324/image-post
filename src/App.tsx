/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect, ChangeEvent } from 'react';
import { 
  Menu, 
  Globe, 
  Upload, 
  RotateCcw, 
  Download, 
  ImagePlus, 
  Check, 
  Lock, 
  Unlock 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ImageInfo {
  width: number;
  height: number;
  size: number;
  name: string;
  type: string;
}

export default function App() {
  // State
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [originalInfo, setOriginalInfo] = useState<ImageInfo | null>(null);
  
  const [width, setWidth] = useState<number>(0);
  const [height, setHeight] = useState<number>(0);
  const [isPercent, setIsPercent] = useState<boolean>(false);
  const [lockAspectRatio, setLockAspectRatio] = useState<boolean>(true);
  const [aspectRatio, setAspectRatio] = useState<number>(1);
  
  const [currentInfo, setCurrentInfo] = useState<{ width: number; height: number; size: number }>({
    width: 0,
    height: 0,
    size: 0
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Handle image upload
  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          setOriginalImage(img);
          setPreviewSrc(event.target?.result as string);
          
          const info = {
            width: img.width,
            height: img.height,
            size: file.size,
            name: file.name,
            type: file.type
          };
          
          setOriginalInfo(info);
          setWidth(img.width);
          setHeight(img.height);
          setAspectRatio(img.width / img.height);
          setCurrentInfo({
            width: img.width,
            height: img.height,
            size: file.size
          });
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle Dimension Changes
  const handleWidthChange = (val: number) => {
    let newWidth = val;
    if (isPercent) {
      // In percent mode, we don't strictly lock aspect ratio here to match typical UI behavior 
      // unless specified, but for "Resizer" tools, percent usually scales both.
      setWidth(newWidth);
      if (lockAspectRatio) {
        setHeight(newWidth);
      }
    } else {
      setWidth(newWidth);
      if (lockAspectRatio && aspectRatio) {
        setHeight(Math.round(newWidth / aspectRatio));
      }
    }
  };

  const handleHeightChange = (val: number) => {
    let newHeight = val;
    if (isPercent) {
      setHeight(newHeight);
      if (lockAspectRatio) {
        setWidth(newHeight);
      }
    } else {
      setHeight(newHeight);
      if (lockAspectRatio && aspectRatio) {
        setWidth(Math.round(newHeight * aspectRatio));
      }
    }
  };

  const togglePercent = () => {
    if (!isPercent) {
      // Switch to %
      setIsPercent(true);
      setWidth(100);
      setHeight(100);
    } else {
      // Switch to px
      setIsPercent(false);
      if (originalInfo) {
        setWidth(originalInfo.width);
        setHeight(originalInfo.height);
      }
    }
  };

  // Process Resize (Canvas)
  const processResize = () => {
    if (!originalImage || !originalInfo) return;

    const targetWidth = isPercent ? (originalInfo.width * width) / 100 : width;
    const targetHeight = isPercent ? (originalInfo.height * height) / 100 : height;

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(originalImage, 0, 0, targetWidth, targetHeight);
      
      const resizedDataUrl = canvas.toDataURL(originalInfo.type);
      setPreviewSrc(resizedDataUrl);
      
      // Approximate size (data url is ~33% larger than binary)
      const approxSize = Math.round((resizedDataUrl.length * 3) / 4);
      setCurrentInfo({
        width: Math.round(targetWidth),
        height: Math.round(targetHeight),
        size: approxSize
      });
    }
  };

  const resetChanges = () => {
    if (originalInfo) {
      setWidth(originalInfo.width);
      setHeight(originalInfo.height);
      setPreviewSrc(originalImage?.src || null);
      setIsPercent(false);
      setCurrentInfo({
        width: originalInfo.width,
        height: originalInfo.height,
        size: originalInfo.size
      });
    }
  };

  const downloadImage = () => {
    if (!previewSrc || !originalInfo) return;
    
    const link = document.createElement('a');
    link.download = `resized_${originalInfo.name}`;
    link.href = previewSrc;
    link.click();
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div className="flex flex-col h-screen bg-[#F8F9FA] font-sans text-[#1A1A1A]">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 bg-white border-b border-gray-200 shrink-0">
        <div className="flex items-center gap-4">
          <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <Menu size={20} />
          </button>
          <span className="text-xl font-bold tracking-tight text-blue-600">Pixel</span>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 rounded-full border border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors">
            <Globe size={14} className="text-gray-500" />
            <span className="text-sm font-medium">KO</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - Controls */}
        <aside className="w-[340px] bg-white border-r border-gray-200 overflow-y-auto p-6 flex flex-col gap-8 shrink-0">
          
          {/* Upload Button */}
          <section>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center justify-center gap-2 font-medium transition-all shadow-sm shadow-blue-100"
            >
              <Upload size={18} />
              Upload new image
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              accept="image/*" 
              className="hidden" 
            />
          </section>

          {/* Info Table */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Image Information</h3>
            <div className="border border-gray-100 rounded-xl overflow-hidden divide-y divide-gray-100">
              <div className="grid grid-cols-2 bg-gray-50/50">
                <div className="p-3 text-[11px] font-semibold text-gray-500">PROPERTY</div>
                <div className="p-3 text-[11px] font-semibold text-gray-500">CURRENT / ORIGINAL</div>
              </div>
              <div className="grid grid-cols-2">
                <div className="p-3 text-xs font-medium text-gray-600">Width</div>
                <div className="p-3 text-xs font-mono">
                  {currentInfo.width} <span className="text-gray-300 mx-1">/</span> {originalInfo?.width || 0}
                </div>
              </div>
              <div className="grid grid-cols-2">
                <div className="p-3 text-xs font-medium text-gray-600">Height</div>
                <div className="p-3 text-xs font-mono">
                  {currentInfo.height} <span className="text-gray-300 mx-1">/</span> {originalInfo?.height || 0}
                </div>
              </div>
              <div className="grid grid-cols-2">
                <div className="p-3 text-xs font-medium text-gray-600">File size</div>
                <div className="p-3 text-xs font-mono">
                  {formatSize(currentInfo.size)} <span className="text-gray-300 mx-1">/</span> {formatSize(originalInfo?.size || 0)}
                </div>
              </div>
            </div>
          </section>

          {/* Size Controls */}
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Size Settings</h3>
              <div className="flex items-center bg-gray-100 p-0.5 rounded-lg border border-gray-200">
                <button 
                  onClick={() => setIsPercent(false)}
                  className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${!isPercent ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-400'}`}
                >
                  PX
                </button>
                <button 
                  onClick={() => setIsPercent(true)}
                  className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${isPercent ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-400'}`}
                >
                  %
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-500 flex items-center gap-1">Width {isPercent ? '(%)' : '(px)'}</label>
                <input 
                  type="number"
                  value={width}
                  onChange={(e) => handleWidthChange(Number(e.target.value))}
                  className="w-full h-11 bg-gray-50 border border-gray-200 rounded-lg px-4 text-sm font-semibold focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-semibold text-gray-500 flex items-center gap-1">Height {isPercent ? '(%)' : '(px)'}</label>
                <input 
                  type="number"
                  value={height}
                  onChange={(e) => handleHeightChange(Number(e.target.value))}
                  className="w-full h-11 bg-gray-50 border border-gray-200 rounded-lg px-4 text-sm font-semibold focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 py-2">
              <button 
                onClick={() => setLockAspectRatio(!lockAspectRatio)}
                className={`w-10 h-6 rounded-full relative transition-colors ${lockAspectRatio ? 'bg-blue-600' : 'bg-gray-200'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${lockAspectRatio ? 'left-5' : 'left-1'}`} />
              </button>
              <span className="text-sm font-medium text-gray-700 flex items-center gap-2">
                {lockAspectRatio ? <Lock size={14} className="text-blue-500" /> : <Unlock size={14} className="text-gray-400" />}
                Fix aspect ratio
              </span>
            </div>

            <button 
              onClick={processResize}
              disabled={!originalImage}
              className="w-full h-12 bg-gray-900 hover:bg-black text-white rounded-lg flex items-center justify-center font-bold tracking-wide transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-4"
            >
              Resize Image
            </button>
          </section>
        </aside>

        {/* Right Panel - Preview */}
        <div className="flex-1 overflow-hidden flex flex-col items-center justify-center p-8 bg-[#F0F2F5] relative">
          <AnimatePresence mode="wait">
            {!previewSrc ? (
              <motion.div 
                key="empty"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="flex flex-col items-center gap-4 text-gray-400 max-w-md text-center"
              >
                <div className="w-20 h-20 bg-gray-200 rounded-3xl flex items-center justify-center text-gray-300">
                  <ImagePlus size={40} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-800 mb-1">Pixel Image Resizer</h2>
                  <p className="text-sm font-medium">Upload an image to start resizing and previewing in real-time.</p>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="preview"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full h-full flex flex-col items-center justify-center gap-6"
              >
                <div className="flex-1 w-full max-w-4xl bg-white rounded-2xl shadow-xl shadow-gray-200/50 p-6 flex flex-col items-center justify-center overflow-hidden border border-gray-100">
                  <img 
                    src={previewSrc} 
                    alt="Preview" 
                    className="max-w-full max-h-full object-contain drop-shadow-2xl"
                  />
                </div>
                <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-full border border-gray-200 shadow-sm text-[11px] font-medium text-gray-500">
                  <div className="w-4 h-4 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-[10px] font-bold italic">i</div>
                  Reduced image is displayed in preview for performance
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Action Floating Buttons Bar (Bottom right or overall bottom) */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-full max-w-3xl flex items-center justify-center gap-4 px-6 pointer-events-none">
            <div className="flex items-center gap-2 p-2 bg-white/80 backdrop-blur-md rounded-2xl border border-white shadow-2xl shadow-gray-400/20 pointer-events-auto">
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="h-10 px-4 hover:bg-gray-50 rounded-xl flex items-center gap-2 text-sm font-bold text-gray-700 transition-colors"
              >
                <ImagePlus size={16} className="text-blue-500" />
                New Upload
              </button>
              <div className="w-px h-6 bg-gray-200" />
              <button 
                onClick={resetChanges}
                className="h-10 px-4 hover:bg-gray-50 rounded-xl flex items-center gap-2 text-sm font-bold text-gray-700 transition-colors"
              >
                <RotateCcw size={16} className="text-orange-500" />
                Reset Changes
              </button>
              <div className="w-px h-6 bg-gray-200" />
              <button 
                onClick={downloadImage}
                disabled={!previewSrc}
                className="h-10 px-6 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl flex items-center gap-2 text-sm font-bold transition-all shadow-lg shadow-blue-500/20"
              >
                <Download size={16} />
                Download
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Hidden processing canvas */}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
