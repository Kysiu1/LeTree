import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';

interface Position {
  x: number;
  y: number;
}

interface DragState extends Position {
  pointerId: number;
  offsetX: number;
  offsetY: number;
}

export function useDraggableHud(storageKey: string) {
  const elementRef = useRef<HTMLElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const positionRef = useRef<Position | null>(null);
  const [position, setPosition] = useState<Position | null>(null);

  const applyPosition = useCallback((x: number, y: number) => {
    const element = elementRef.current;
    const parent = element?.parentElement;
    if (!element || !parent) return;
    const maxX = Math.max(0, parent.clientWidth - element.offsetWidth);
    const maxY = Math.max(0, parent.clientHeight - element.offsetHeight);
    const next = {
      x: Math.max(0, Math.min(maxX, x)),
      y: Math.max(0, Math.min(maxY, y)),
    };
    positionRef.current = next;
    setPosition(next);
  }, []);

  useEffect(() => {
    const element = elementRef.current;
    const parent = element?.parentElement;
    if (!element || !parent) return;

    let restored: Position | null = null;
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (
          typeof parsed === 'object' &&
          parsed !== null &&
          'x' in parsed &&
          'y' in parsed &&
          typeof parsed.x === 'number' &&
          Number.isFinite(parsed.x) &&
          typeof parsed.y === 'number' &&
          Number.isFinite(parsed.y)
        ) {
          restored = { x: parsed.x, y: parsed.y };
        }
      }
    } catch {
      // The HUD remains draggable when stored positions are unavailable.
    }

    const parentRect = parent.getBoundingClientRect();
    const elementRect = element.getBoundingClientRect();
    const initial = restored ?? {
      x: elementRect.left - parentRect.left,
      y: elementRect.top - parentRect.top,
    };
    applyPosition(initial.x, initial.y);

    const clampCurrentPosition = () => {
      const current = positionRef.current;
      if (current) applyPosition(current.x, current.y);
    };
    window.addEventListener('resize', clampCurrentPosition);
    return () => window.removeEventListener('resize', clampCurrentPosition);
  }, [applyPosition, storageKey]);

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0 || !elementRef.current) return;
    if (event.target instanceof HTMLElement && event.target.closest('button, input, select, a')) return;

    const rect = elementRef.current.getBoundingClientRect();
    const parentRect = elementRef.current.parentElement?.getBoundingClientRect();
    if (!parentRect) return;
    dragRef.current = {
      pointerId: event.pointerId,
      x: rect.left - parentRect.left,
      y: rect.top - parentRect.top,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
    };
    elementRef.current.setPointerCapture(event.pointerId);
    event.preventDefault();
  }, []);

  const onPointerMove = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    const parentRect = elementRef.current?.parentElement?.getBoundingClientRect();
    if (!drag || drag.pointerId !== event.pointerId || !parentRect) return;
    applyPosition(
      event.clientX - parentRect.left - drag.offsetX,
      event.clientY - parentRect.top - drag.offsetY,
    );
  }, [applyPosition]);

  const onPointerUp = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (positionRef.current) {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(positionRef.current));
      } catch {
        // The HUD remains in its new position for the current session.
      }
    }
  }, [storageKey]);

  const style: CSSProperties | undefined = position
    ? { left: position.x, top: position.y, right: 'auto', bottom: 'auto' }
    : undefined;

  return {
    elementRef,
    style,
    dragHandleProps: { onPointerDown },
    dragProps: { onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  };
}
