import { useEffect, useRef, RefObject } from 'react';

interface SwipeConfig {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  threshold?: number;        // Distancia mínima para considerar swipe (px)
  velocityThreshold?: number; // Velocidad mínima (px/ms)
  preventDefault?: boolean;   // Prevenir scroll durante swipe
}

interface TouchPoint {
  x: number;
  y: number;
  time: number;
}

export function useSwipeGesture<T extends HTMLElement = HTMLElement>(
  config: SwipeConfig
): RefObject<T> {
  const elementRef = useRef<T>(null);
  const touchStartRef = useRef<TouchPoint | null>(null);
  const touchEndRef = useRef<TouchPoint | null>(null);

  const {
    onSwipeLeft,
    onSwipeRight,
    onSwipeUp,
    onSwipeDown,
    threshold = 50,
    velocityThreshold = 0.3,
    preventDefault = true
  } = config;

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now()
      };
      touchEndRef.current = null;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (preventDefault && touchStartRef.current) {
        e.preventDefault();
      }

      const touch = e.touches[0];
      touchEndRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now()
      };
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!touchStartRef.current || !touchEndRef.current) return;

      const deltaX = touchEndRef.current.x - touchStartRef.current.x;
      const deltaY = touchEndRef.current.y - touchStartRef.current.y;
      const deltaTime = touchEndRef.current.time - touchStartRef.current.time;

      const distanceX = Math.abs(deltaX);
      const distanceY = Math.abs(deltaY);
      const velocityX = distanceX / deltaTime;
      const velocityY = distanceY / deltaTime;

      // Determinar si es un swipe horizontal o vertical
      const isHorizontal = distanceX > distanceY;

      if (isHorizontal) {
        // Swipe horizontal
        if (distanceX >= threshold && velocityX >= velocityThreshold) {
          if (deltaX > 0 && onSwipeRight) {
            onSwipeRight();
            
            // Feedback háptico
            if ('vibrate' in navigator) {
              navigator.vibrate(20);
            }
          } else if (deltaX < 0 && onSwipeLeft) {
            onSwipeLeft();
            
            if ('vibrate' in navigator) {
              navigator.vibrate(20);
            }
          }
        }
      } else {
        // Swipe vertical
        if (distanceY >= threshold && velocityY >= velocityThreshold) {
          if (deltaY > 0 && onSwipeDown) {
            onSwipeDown();
            
            if ('vibrate' in navigator) {
              navigator.vibrate(20);
            }
          } else if (deltaY < 0 && onSwipeUp) {
            onSwipeUp();
            
            if ('vibrate' in navigator) {
              navigator.vibrate(20);
            }
          }
        }
      }

      // Reset
      touchStartRef.current = null;
      touchEndRef.current = null;
    };

    // Event listeners
    element.addEventListener('touchstart', handleTouchStart, { passive: !preventDefault });
    element.addEventListener('touchmove', handleTouchMove, { passive: !preventDefault });
    element.addEventListener('touchend', handleTouchEnd);

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchEnd);
    };
  }, [onSwipeLeft, onSwipeRight, onSwipeUp, onSwipeDown, threshold, velocityThreshold, preventDefault]);

  return elementRef;
}
