
import React, { useState, useRef, useEffect } from 'react';
import type { SelectionRect } from '../types';

interface ImageSelectorProps {
  imageUrl: string;
  onSelectionChange: (selection: SelectionRect | null) => void;
  imageRef: React.RefObject<HTMLImageElement>;
}

const ImageSelector: React.FC<ImageSelectorProps> = ({ imageUrl, onSelectionChange, imageRef }) => {
  const [selection, setSelection] = useState<SelectionRect | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const startPointRef = useRef<{ x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    onSelectionChange(selection);
  }, [selection, onSelectionChange]);

  const getRelativeCoords = (e: React.MouseEvent) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    startPointRef.current = getRelativeCoords(e);
    setSelection(null);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !startPointRef.current) return;
    const currentPoint = getRelativeCoords(e);
    
    const x = Math.min(startPointRef.current.x, currentPoint.x);
    const y = Math.min(startPointRef.current.y, currentPoint.y);
    const width = Math.abs(currentPoint.x - startPointRef.current.x);
    const height = Math.abs(currentPoint.y - startPointRef.current.y);
    
    setSelection({ x, y, width, height });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    startPointRef.current = null;
  };
  
  const handleMouseLeave = () => {
    if (isDragging) {
        setIsDragging(false);
        startPointRef.current = null;
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full cursor-crosshair touch-none select-none"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
    >
      <img
        ref={imageRef}
        src={imageUrl}
        alt="Pasted content"
        className="max-w-full max-h-full object-contain"
        draggable="false"
      />
      {selection && (
        <div
          className="absolute border-2 border-teal-500 bg-teal-500 bg-opacity-30"
          style={{
            left: selection.x,
            top: selection.y,
            width: selection.width,
            height: selection.height,
          }}
        />
      )}
    </div>
  );
};

export default ImageSelector;