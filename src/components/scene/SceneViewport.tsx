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
  exportPng: () => Promise<void>;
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
      exportPng: () =>
        new Promise<void>((resolve, reject) => {
          const canvas = canvasRef.current;
          if (!canvas) {
            reject(new Error('Tree canvas is unavailable'));
            return;
          }
          canvas.toBlob((blob) => {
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
