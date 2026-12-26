import { asset } from "../asset.js";
import { useEffect, useRef, useState } from "react";
import { Maximize, Minimize, Minus, Plus, RotateCcw, MoveHorizontal } from "lucide-react";
import { useStore } from "../store/store.js";
import { IslandPreview, Portrait } from "./Art.js";
import type { View, mountWorld } from "../game/world.js";
import { statusFor } from "../panels/TaskDock.js";

type Props = { night: boolean; balance: number; scenic: boolean; toggleScenic: () => void };
export function StageSplit({ night, balance, scenic, toggleScenic }: Props) {
  const agents = useStore((s) => s.agents);
  const selected = useStore((s) => s.selectedId);
  const focus = useStore((s) =>
    s.selectedId ? (s.agents[s.selectedId]?.config.environment ?? s.focus) : s.focus,
  );
  const select = useStore((s) => s.select);
  const [poster, setPoster] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const start = useRef({ x: 0, angle: 0 });
  const host = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<ReturnType<typeof mountWorld>>();
  const view: View = { night, focus, zoom, rotation, balance };
  const current = useRef(view);
  current.current = view;
  useEffect(() => {
    let cancelled = false;
    void import("../game/world.js")
      .then(({ mountWorld }) => {
        if (cancelled) return;
        world.current = mountWorld(host.current!, canvas.current!, current.current, () => setPoster(true));
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      world.current?.destroy();
    };
  }, []);
  useEffect(() => {
    world.current?.update(current.current);
  }, [night, focus, zoom, rotation, balance, agents, poster, selected, scenic]);
  useEffect(() => {
    setZoom(1);
  }, [focus]);
  const rotate = (v: number) => setRotation(Math.min(0.48, Math.max(-0.59, v)));
  if (failed)
    return (
      <section className="stage">
        <IslandPreview failed />
      </section>
    );
  return (
    <>
      <div
        className={"stage" + (poster ? " poster" : "") + (ready ? " ready" : "")}
        ref={host}
        onPointerDown={(e) => {
          if (poster || e.target !== canvas.current) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = { x: e.clientX, angle: rotation };
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            rotate(start.current.angle + (e.clientX - start.current.x) * 0.005);
        }}
      >
        <canvas
          ref={canvas}
          aria-label="3D farm and office. Drag to rotate."
          tabIndex={poster ? -1 : 0}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") rotate(rotation - 0.1);
            if (e.key === "ArrowRight") rotate(rotation + 0.1);
            if (e.key === "Home") {
              setRotation(0);
              setZoom(1);
            }
          }}
        />
        {poster &&
          (["farm", "office"] as const).map((env) => (
            <img key={env} data-poster={env} alt="" src={asset("world/" + env + ".webp")} />
          ))}
        {!ready && <IslandPreview />}
        {Object.values(agents)
          .filter((a) => !focus || a.config.environment === focus)
          .map((a) => {
            const { id, name } = a.config;
            return (
              <button
                key={id}
                data-actor={id}
                className="actor"
                aria-label={"Chat with " + name}
                disabled={scenic}
                data-status={statusFor(a)}
                aria-pressed={selected === id}
                title={name + " · " + a.activity}
                onClick={() => select(id)}
              >
                <span className="tag">
                  <b>{name}</b>
                </span>
                {poster && <Portrait agent={a.config} />}
              </button>
            );
          })}
      </div>
      {ready && (
        <div className="tools">
          <div className="glass controls" role="group" aria-label="Camera controls">
            <button
              aria-label="Zoom out"
              title="Zoom out"
              disabled={zoom <= 0.8}
              onClick={() => setZoom((z) => Math.max(0.8, z - 0.1))}
            >
              <Minus />
            </button>
            <button
              aria-label="Reset view"
              title="Reset view"
              onClick={() => {
                setZoom(1);
                setRotation(0);
              }}
            >
              <RotateCcw />
            </button>
            <button
              aria-label="Zoom in"
              title="Zoom in"
              disabled={zoom >= 1.4}
              onClick={() => setZoom((z) => Math.min(1.4, z + 0.1))}
            >
              <Plus />
            </button>
            <button
              className="scene-toggle"
              aria-label={scenic ? "Show controls" : "Hide controls"}
              title={scenic ? "Show controls (Esc)" : "Hide controls"}
              onClick={toggleScenic}
            >
              {scenic ? <Minimize /> : <Maximize />}
            </button>
          </div>
          {!poster && (
            <span className="drag">
              <MoveHorizontal />
              Drag to rotate
            </span>
          )}
        </div>
      )}
    </>
  );
}
