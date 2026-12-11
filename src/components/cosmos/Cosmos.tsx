"use client";
// The 3D cosmos: three orbits of chapters (karma above, bhakti in the middle, jñāna below)
// around Śrī Kṛṣṇa at the centre, with the five truths circling the core and teachings,
// life situations and Arjuna's questions drawn in by the verses that teach them.
// Positions come precomputed in graph.json, so no physics runs in the browser.
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import SpriteText from "three-spritetext";
import type { ForceGraphMethods, LinkObject, NodeObject } from "react-force-graph-3d";
import { useGraph } from "@/lib/useData";
import { KIND_INFO, endId, type GLink, type GNode, type LinkType, type NodeKind } from "@/lib/graph";
import { NodePanel } from "./NodePanel";

// next/dynamic drops the library's generic props, so the wrapper is typed loosely; the callbacks below are typed.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ForceGraph3D = dynamic(() => import("react-force-graph-3d"), { ssr: false }) as unknown as React.ComponentType<any>;

type N = NodeObject<GNode & { fx?: number; fy?: number; fz?: number }>;
type L = LinkObject<N, GLink>;

const ALL_KINDS = Object.keys(KIND_INFO) as NodeKind[];
const DEFAULT_HIDDEN_LINKS: LinkType[] = ["next-verse", "spoke", "mentions", "belongs-to", "answered-in", "refers-to"];

function useSize(ref: React.RefObject<HTMLDivElement | null>) {
  const [size, setSize] = useState({ w: 800, h: 600 });
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

export function Cosmos({ initialFocus }: { initialFocus?: string | null }) {
  const { data: graph, error } = useGraph();
  const wrap = useRef<HTMLDivElement>(null);
  const fg = useRef<ForceGraphMethods<N, L> | undefined>(undefined);
  const size = useSize(wrap);
  const [selected, setSelected] = useState<string | null>(initialFocus ?? null);
  const [hover, setHover] = useState<string | null>(null);
  const [hiddenKinds, setHiddenKinds] = useState<Set<NodeKind>>(new Set());
  const [showWeak, setShowWeak] = useState(false);
  const [dark, setDark] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setDark(mq.matches);
    const on = (e: MediaQueryListEvent) => setDark(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const data = useMemo(() => {
    if (!graph) return { nodes: [] as N[], links: [] as L[] };
    const nodes: N[] = graph.nodes.map((n) => ({ ...n, x: n.pos[0], y: n.pos[1], z: n.pos[2], fx: n.pos[0], fy: n.pos[1], fz: n.pos[2] }));
    const links: L[] = graph.links.map((l) => ({ ...l }));
    return { nodes, links };
  }, [graph]);

  const adjacency = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const l of graph?.links ?? []) {
      if (!m.has(l.source)) m.set(l.source, new Set());
      if (!m.has(l.target)) m.set(l.target, new Set());
      m.get(l.source)!.add(l.target);
      m.get(l.target)!.add(l.source);
    }
    return m;
  }, [graph]);

  const focus = hover ?? selected;
  const lit = useMemo(() => {
    if (!focus) return null;
    const s = new Set(adjacency.get(focus) ?? []);
    s.add(focus);
    return s;
  }, [focus, adjacency]);

  // Fly the camera to a node.
  const flyTo = useCallback(
    (id: string) => {
      const n = data.nodes.find((x) => x.id === id);
      if (!n || !fg.current) return;
      const [x, y, z] = n.pos;
      const len = Math.hypot(x, y, z) || 1;
      const dist = n.kind === "verse" ? 160 : 240;
      const k = 1 + dist / len;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      fg.current.cameraPosition(len < 5 ? { x: 0, y: 120, z: 380 } : { x: x * k, y: y * k + 40, z: z * k }, { x, y, z }, reduce ? 0 : 1000);
    },
    [data.nodes],
  );

  // First camera position, once the 3D view has mounted (it loads after the data).
  const placed = useRef(false);
  const [mounted, setMounted] = useState(false);
  const placeCamera = useCallback(() => {
    if (placed.current || !fg.current) return;
    placed.current = true;
    setMounted(true);
    if (selected) flyTo(selected);
    else fg.current.cameraPosition({ x: 0, y: 380, z: 1050 }, { x: 0, y: 0, z: 0 }, 0);
  }, [selected, flyTo]);

  // The 3D view loads after the data, so wait for it to appear before placing the camera.
  useEffect(() => {
    if (!graph) return;
    const t = window.setInterval(() => {
      if (fg.current) {
        window.clearInterval(t);
        placeCamera();
      }
    }, 100);
    return () => window.clearInterval(t);
  }, [graph, placeCamera]);

  // Keep the URL shareable: /cosmos/?focus=2.47
  useEffect(() => {
    const url = new URL(window.location.href);
    if (selected) url.searchParams.set("focus", selected);
    else url.searchParams.delete("focus");
    window.history.replaceState(null, "", url);
  }, [selected]);

  // Scene: soft fog for depth, and a faint ring through each orbit of chapters.
  useEffect(() => {
    if (!fg.current || !graph) return;
    const scene = fg.current.scene();
    scene.fog = new THREE.Fog(dark ? "#0b0a14" : "#f6f1e7", 900, 2600);
    const old = scene.getObjectByName("orbits");
    if (old) scene.remove(old);
    const group = new THREE.Group();
    group.name = "orbits";
    for (const y of [190, 0, -190]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(420, 0.6, 6, 160),
        new THREE.MeshBasicMaterial({ color: dark ? "#3a3560" : "#d9cdb5", transparent: true, opacity: 0.7 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      group.add(ring);
    }
    scene.add(group);
  }, [graph, dark, mounted]);

  const nodeObject = useCallback(
    (raw: N) => {
      const n = raw as N & GNode;
      const info = KIND_INFO[n.kind];
      const dim = lit && !lit.has(n.id);
      const group = new THREE.Group();
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(info.size, n.kind === "verse" ? 6 : 16, n.kind === "verse" ? 6 : 12),
        new THREE.MeshLambertMaterial({ color: info.color, transparent: true, opacity: dim ? 0.12 : n.kind === "verse" ? 0.85 : 1, emissive: info.color, emissiveIntensity: n.kind === "core" ? 0.8 : 0.25 }),
      );
      group.add(sphere);
      const showLabel = n.kind !== "verse" || (lit?.has(n.id) && (n.id === focus || (lit?.size ?? 0) < 40));
      if (showLabel && !dim) {
        const text = n.kind === "chapter" ? `${n.n}. ${n.sub}` : n.kind === "question" ? n.label : n.label;
        const label = new SpriteText(text, n.kind === "verse" ? 3.2 : n.kind === "core" || n.kind === "section" ? 7 : 4.2, dark ? "#efe9dc" : "#2a241b");
        label.fontFace = "'Noto Sans Variable', 'Noto Sans Devanagari Variable', sans-serif";
        const obj = label as unknown as THREE.Object3D;
        obj.position.y = n.kind === "section" ? 12 : info.size + (n.kind === "verse" ? 3 : 6);
        group.add(obj);
      }
      return group;
    },
    [lit, focus, dark],
  );

  const linkVisible = useCallback(
    (l: L) => {
      const t = (l as GLink).type;
      const s = endId(l.source);
      const d = endId(l.target);
      const kinds = [data.nodes.find((n) => n.id === s)?.kind, data.nodes.find((n) => n.id === d)?.kind];
      if (kinds.some((k) => k && hiddenKinds.has(k))) return false;
      if (focus && (s === focus || d === focus)) return true;
      if (t === "mentions") return showWeak;
      return !DEFAULT_HIDDEN_LINKS.includes(t);
    },
    [focus, hiddenKinds, showWeak, data.nodes],
  );

  if (error) return <p className="error">{error}</p>;

  const selectedNode = graph?.nodes.find((n) => n.id === selected) ?? null;

  return (
    <div className="cosmos">
      <div className="cosmos-canvas" ref={wrap}>
        {!graph && <p className="cosmos-loading">Opening the cosmos…</p>}
        {graph && (
          <ForceGraph3D
            ref={fg}
            width={size.w}
            height={size.h}
            graphData={data}
            backgroundColor={dark ? "#0b0a14" : "#f6f1e7"}
            showNavInfo={false}
            enableNodeDrag={false}
            cooldownTicks={0}
            warmupTicks={0}
            nodeThreeObject={nodeObject}
            nodeLabel={(n: N) => `<div class="tip"><b>${escapeHtml((n as GNode).label)}</b>${(n as GNode).sub ? `<br>${escapeHtml(((n as GNode).sub ?? "").slice(0, 140))}` : ""}</div>`}
            nodeVisibility={(n: N) => !hiddenKinds.has((n as GNode).kind)}
            linkVisibility={linkVisible}
            linkColor={(l: L) => {
              const on = focus && (endId(l.source) === focus || endId(l.target) === focus);
              if (on) return dark ? "#f4d08a" : "#a05a10";
              return dark ? "rgba(180,170,220,0.18)" : "rgba(90,70,40,0.18)";
            }}
            linkWidth={(l: L) => (focus && (endId(l.source) === focus || endId(l.target) === focus) ? 1.4 : 0)}
            linkOpacity={0.5}
            onNodeHover={(n: N | null) => setHover(n ? (n.id as string) : null)}
            onNodeClick={(n: N) => {
              setSelected(n.id as string);
              flyTo(n.id as string);
            }}
            onBackgroundClick={() => setSelected(null)}

          />
        )}
      </div>

      <details className="cosmos-legend" open={!isNarrow()}>
        <summary>Legend</summary>
        {ALL_KINDS.map((k) => (
          <label key={k} className="legend-item">
            <input
              type="checkbox"
              checked={!hiddenKinds.has(k)}
              onChange={() =>
                setHiddenKinds((s) => {
                  const next = new Set(s);
                  if (next.has(k)) next.delete(k);
                  else next.add(k);
                  return next;
                })
              }
            />
            <span className="dot" style={{ background: KIND_INFO[k].color }} />
            {KIND_INFO[k].label}
          </label>
        ))}
        <label className="legend-item">
          <input type="checkbox" checked={showWeak} onChange={() => setShowWeak((v) => !v)} />
          <span className="dot dot-line" />
          Word-match links
        </label>
        <button type="button" className="legend-reset" onClick={() => { setSelected(null); fg.current?.cameraPosition({ x: 0, y: 380, z: 1050 }, { x: 0, y: 0, z: 0 }, 800); }}>
          Reset view
        </button>
      </details>

      {graph && !selectedNode && <p className="cosmos-hint">Drag to turn · scroll or pinch to zoom · tap a point</p>}

      {graph && selectedNode && (
        <NodePanel
          graph={graph}
          node={selectedNode}
          onSelect={(id) => {
            setSelected(id);
            flyTo(id);
          }}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

const isNarrow = () => typeof window !== "undefined" && window.innerWidth < 700;

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
