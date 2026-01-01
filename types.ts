
export interface Point {
  x: number;
  y: number;
}

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
}

export interface Stroke {
  id: string;
  userId: string;
  points: Point[];
  color: string;
  size: number;
  opacity: number;
  tool: 'brush' | 'eraser';
  layerId: string;
}

export interface User {
  id: string;
  name: string;
  cursor: Point;
  color: string;
  isDrawing?: boolean;
  currentSettings?: {
    size: number;
    color: string;
    tool: string;
  };
}

export interface CanvasState {
  offset: Point;
  scale: number;
}

export type Tool = 'brush' | 'eraser' | 'hand';

export interface DrawingSettings {
  color: string;
  size: number;
  opacity: number;
  tool: Tool;
}
