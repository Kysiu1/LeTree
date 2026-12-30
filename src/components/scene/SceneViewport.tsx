import { forwardRef, useEffect, useImperativeHandle, useRef, type ReactNode } from 'react';
import { LeTreeRenderer } from '../../engine/treeRenderer';
import type { RendererSnapshot } from '../../engine/types';
import type { FocusState } from '../../hooks/useFocusTimer';
import type { Translations } from '../../i18n/translations';
import type { InspectedNode, LabelMode, Language, SessionMode, ZoomLevel } from '../../types/domain';
import { EmptyCta } from './EmptyCta';
import { FocusOverlay } from './FocusOverlay';
import { NodePopover } from './NodePopover';
import { SceneControls } from './SceneControls';

export interface SceneViewportHandle {
  focus: (branchId: string | null, level: ZoomLevel) => void;
  zoomBy: (factor: number) => void;
  resize: () => void;
  triggerPulse: (branchId: string, color?: string, isQuestBurst?: boolean) => void;
  exportPng: (stats: TreePngStats) => Promise<void>;
}

export interface TreePngStats {
  title: string;
  date: string;
  metrics: readonly { label: string; value: string }[];
}

interface SceneViewportProps {
  t: Translations;
  language: Language;
  snapshot: RendererSnapshot;
  isEmpty: boolean;
  inspectedNode: InspectedNode | null;
  focus: FocusState;
  focusBranchTitle: string;
  zoomLevel: ZoomLevel;
  labelMode: LabelMode;
  onSelectBranch: (branchId: string) => void;
  onInspectNode: (node: InspectedNode | null) => void;
  onClaimFruit: (fruitId: string) => void;
  onBankFruit: (fruitId: string) => void;
  onPlantFirst: () => void;
  onSetZoom: (level: ZoomLevel) => void;
  onResetView: () => void;
  onCycleLabelMode: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  cleanTree: boolean;
  onToggleCleanTree: () => void;
  onSetFocusMode: (mode: SessionMode) => void;
  onToggleFocusPause: () => void;
  onFinishFocus: () => void;
  children?: ReactNode;
}

export const SceneViewport = forwardRef<SceneViewportHandle, SceneViewportProps>(function SceneViewport(
  {
    t,
    language,
    snapshot,
    isEmpty,
    inspectedNode,
    focus,
    focusBranchTitle,
    zoomLevel,
    labelMode,
    onSelectBranch,
    onInspectNode,
    onClaimFruit,
    onBankFruit,
    onPlantFirst,
    onSetZoom,
    onResetView,
    onCycleLabelMode,
    onZoomIn,
    onZoomOut,
    cleanTree,
    onToggleCleanTree,
    onSetFocusMode,
    onToggleFocusPause,
    onFinishFocus,
    children,
  },
  ref,
) {
  const wrapRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<LeTreeRenderer | null>(null);
  const callbacksRef = useRef({ onSelectBranch, onInspectNode });
  callbacksRef.current = { onSelectBranch, onInspectNode };

  useEffect(() => {
    if (!canvasRef.current || !wrapRef.current) return;
    const renderer = new LeTreeRenderer(canvasRef.current, wrapRef.current, snapshot, {
      onSelectBranch: (id) => callbacksRef.current.onSelectBranch(id),
      onInspectNode: (node) => callbacksRef.current.onInspectNode(node),
    });
    rendererRef.current = renderer;
    return () => {
      renderer.destroy();
      rendererRef.current = null;
    };
    // Mount Canvas renderer once; subsequent state updates flow via updateSnapshot()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    rendererRef.current?.updateSnapshot(snapshot);
  }, [snapshot]);

  useImperativeHandle(
    ref,
    () => ({
      focus: (branchId, level) => rendererRef.current?.focus(branchId, level),
      zoomBy: (factor) => rendererRef.current?.zoomBy(factor),
      resize: () => rendererRef.current?.resize(),
      triggerPulse: (branchId, color, isQuestBurst) =>
        rendererRef.current?.triggerPulse(branchId, color, isQuestBurst),
      exportPng: (stats) =>
        new Promise<void>((resolve, reject) => {
          const canvas = canvasRef.current;
          if (!canvas) {
            reject(new Error('Tree canvas is unavailable'));
            return;
          }

          const bounds = canvas.getBoundingClientRect();
          const scaleX = canvas.width / bounds.width;
          const scaleY = canvas.height / bounds.height;
          const columns = bounds.width >= 720 ? 4 : 2;
          const rows = Math.ceil(stats.metrics.length / columns);
          const footerHeight = 84 + rows * 52;
          const exportCanvas = document.createElement('canvas');
          exportCanvas.width = canvas.width;
          exportCanvas.height = canvas.height + Math.ceil(footerHeight * scaleY);
          const context = exportCanvas.getContext('2d');
          if (!context) {
            reject(new Error('Could not create export canvas'));
            return;
          }

          try {
            context.setTransform(scaleX, 0, 0, scaleY, 0, 0);
            context.drawImage(canvas, 0, 0, bounds.width, bounds.height);
            const footer = context.createLinearGradient(0, bounds.height, 0, bounds.height + footerHeight);
            footer.addColorStop(0, '#17132b');
            footer.addColorStop(1, '#0c1020');
            context.fillStyle = footer;
            context.fillRect(0, bounds.height, bounds.width, footerHeight);
            context.strokeStyle = 'rgba(196, 181, 253, 0.3)';
            context.lineWidth = 1;
            context.beginPath();
            context.moveTo(24, bounds.height + 1);
            context.lineTo(bounds.width - 24, bounds.height + 1);
            context.stroke();

            context.textBaseline = 'middle';
            context.textAlign = 'left';
            context.fillStyle = '#f5f3ff';
            context.font = '700 19px Inter, system-ui, sans-serif';
            context.fillText(stats.title, 28, bounds.height + 31, bounds.width - 56);
            context.textAlign = 'right';
            context.fillStyle = '#aaa5c5';
            context.font = '500 11px Inter, system-ui, sans-serif';
            context.fillText(stats.date, bounds.width - 28, bounds.height + 31, Math.max(0, bounds.width * 0.32));

            const cellWidth = bounds.width / columns;
            stats.metrics.forEach((metric, index) => {
              const column = index % columns;
              const row = Math.floor(index / columns);
              const x = column * cellWidth + 28;
              const y = bounds.height + 78 + row * 52;
              context.textAlign = 'left';
              context.fillStyle = '#aaa5c5';
              context.font = '500 10px Inter, system-ui, sans-serif';
              context.fillText(metric.label, x, y, Math.max(0, cellWidth - 40));
              context.fillStyle = '#f5f3ff';
              context.font = '700 15px Inter, system-ui, sans-serif';
              context.fillText(metric.value, x, y + 17, Math.max(0, cellWidth - 40));
            });

            exportCanvas.toBlob((blob) => {
              if (!blob) {
                reject(new Error('Could not export tree image'));
                return;
              }
              try {
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = 'letree-tree.png';
                document.body.append(link);
                link.click();
                link.remove();
                window.setTimeout(() => URL.revokeObjectURL(url), 1000);
                resolve();
              } catch (error) {
                reject(error);
              }
            }, 'image/png');
          } catch (error) {
            reject(error);
          }
        }),
    }),
    [],
  );

  return (
    <main ref={wrapRef} className="scene-wrap">
      <canvas ref={canvasRef} className="tree-canvas" />

      <NodePopover
        t={t}
        language={language}
        node={inspectedNode}
        onClose={() => onInspectNode(null)}
        onClaimFruit={onClaimFruit}
        onBankFruit={onBankFruit}
      />

      {children}

      {isEmpty && <EmptyCta t={t} onPlant={onPlantFirst} />}

      <FocusOverlay
        t={t}
        focus={focus}
        branchTitle={focusBranchTitle}
        onSetMode={onSetFocusMode}
        onTogglePause={onToggleFocusPause}
        onFinish={onFinishFocus}
      />

      <SceneControls
        t={t}
        zoomLevel={zoomLevel}
        labelMode={labelMode}
        onSetZoom={onSetZoom}
        onResetView={onResetView}
        onCycleLabelMode={onCycleLabelMode}
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
        cleanTree={cleanTree}
        onToggleCleanTree={onToggleCleanTree}
      />
    </main>
  );
});
