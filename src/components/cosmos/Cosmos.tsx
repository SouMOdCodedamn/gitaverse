"use client";
// The 3D cosmos: three orbits of chapters (karma above, bhakti in the middle, jñāna below)
// around Śrī Kṛṣṇa at the centre, with the domains (tattvas) circling the core and teachings,
// life situations and Arjuna's questions drawn in by the verses that teach them.
// Positions come precomputed in graph.json, so no physics runs in the browser.
// Look: always a night sky. Smooth lit spheres with soft halos, glowing orbit rings, a starfield,
// a gentle bloom over everything, and HTML labels placed each frame so that no two ever overlap.
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { ForceGraphMethods, LinkObject, NodeObject } from "react-force-graph-3d";
import { useBook, useGraph } from "@/lib/useData";
import { type Lang } from "@/lib/i18n";
import { useT } from "@/lib/i18n-client";
import { KIND_INFO, endId, kindLabel, type GLink, type GNode, type LinkType, type NodeKind } from "@/lib/graph";
import { NodePanel } from "./NodePanel";

// next/dynamic drops the library's generic props, so the wrapper is typed loosely; the callbacks below are typed.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ForceGraph3D = dynamic(() => import("react-force-graph-3d"), { ssr: false }) as unknown as React.ComponentType<any>;

type N = NodeObject<GNode & { fx?: number; fy?: number; fz?: number }>;
type L = LinkObject<N, GLink>;

const ALL_KINDS = Object.keys(KIND_INFO) as NodeKind[];
const DEFAULT_HIDDEN_LINKS: LinkType[] = ["next-verse", "spoke", "mentions", "belongs-to", "answered-in", "refers-to"];
const BG = "#070a18";
const GOLD = "#f2c76e";
// The cosmos turns slowly around Śrī Kṛṣṇa, always (radians per second; about one turn in 4 minutes).
const SPIN = 0.026;
// Paths that always carry a slow flow of light, even with nothing selected.
const FLOWING = new Set<LinkType>(["in-section", "part-of", "heart", "asks", "teaches", "helps-with"]);
const FLOW = "#b9b2ff";
/** A point turned with the cosmos (rotation about the vertical axis). */
const turned = ([x, y, z]: [number, number, number], a: number): [number, number, number] => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];

// Label priority (lower wins a contested spot) and size by kind.
const LABEL: Record<NodeKind, { pri: number; px: number; weight: number; gap: number }> = {
  core: { pri: 0, px: 16, weight: 700, gap: 22 },
  section: { pri: 1, px: 13, weight: 700, gap: 14 },
  chapter: { pri: 2, px: 12, weight: 600, gap: 12 },
  domain: { pri: 3, px: 11.5, weight: 600, gap: 11 },
  question: { pri: 5, px: 11, weight: 500, gap: 9 },
  concept: { pri: 4, px: 11, weight: 500, gap: 9 },
  situation: { pri: 4, px: 11, weight: 500, gap: 9 },
  speaker: { pri: 6, px: 11, weight: 500, gap: 9 },
  verse: { pri: 7, px: 10.5, weight: 500, gap: 6 },
};
const MAX_CHARS = 30;
const clip = (t: string) => (t.length > MAX_CHARS ? `${t.slice(0, MAX_CHARS - 1).trimEnd()}…` : t);
const labelText = (n: GNode, lang: Lang) =>
  clip(n.kind === "chapter" ? `${n.n}. ${n.sub}` : n.kind === "speaker" ? `${n.label} (${lang === "hi" ? "वक्ता" : "speaker"})` : n.label);

// Shared three.js resources, made once.
let haloTexture: THREE.Texture | null = null;
function halo() {
  if (haloTexture) return haloTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,0.9)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.35)");
  grad.addColorStop(0.6, "rgba(255,255,255,0.08)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  haloTexture = new THREE.CanvasTexture(c);
  return haloTexture;
}
const geometries = new Map<string, THREE.SphereGeometry>();
const sphereGeometry = (r: number, seg: number) => {
  const k = `${r}|${seg}`;
  if (!geometries.has(k)) geometries.set(k, new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)));
  return geometries.get(k)!;
};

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
  // The 3D scene is built once from the graph's structure; names come from the page's language,
  // so switching English ⇄ हिन्दी changes every label in place without rebuilding the cosmos.
  const { data: graph, error } = useGraph("en");
  const { data: named } = useGraph();
  useBook("hi"); // fetched ahead, so the switch to Hindi is instant
  const { lang, t } = useT();
  const nameOf = useMemo(() => new Map((named ?? graph)?.nodes.map((n) => [n.id, n]) ?? []), [named, graph]);
  const shown = useCallback((n: GNode) => nameOf.get(n.id) ?? n, [nameOf]);
  useEffect(() => {
    document.title = lang === "hi" ? "ब्रह्माण्ड · गीतावर्स" : "Cosmos · GītāVerse";
  }, [lang]);
  const wrap = useRef<HTMLDivElement>(null);
  const fg = useRef<ForceGraphMethods<N, L> | undefined>(undefined);
  const size = useSize(wrap);
  const [selected, setSelected] = useState<string | null>(initialFocus ?? null);
  const [hover, setHover] = useState<string | null>(null);
  const [hiddenKinds, setHiddenKinds] = useState<Set<NodeKind>>(new Set());
  const [showWeak, setShowWeak] = useState(false);
  const labelLayer = useRef<HTMLDivElement>(null);
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const reduceMotion = useRef(false);
  const spin = useRef({ angle: 0, speed: 0 });
  useEffect(() => {
    reduceMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
      const [x, y, z] = turned(n.pos, spin.current.angle);
      const len = Math.hypot(x, y, z) || 1;
      const dist = n.kind === "verse" ? 170 : 340;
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
    else fg.current.cameraPosition(home(), { x: 0, y: 0, z: 0 }, 0);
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

  // Scene: night sky, stars, glowing orbit rings, bloom and slow drift.
  useEffect(() => {
    const f = fg.current;
    if (!f || !graph || !mounted) return;
    const scene = f.scene();
    scene.fog = new THREE.Fog(BG, 1300, 3600);
    // an opaque background, so the glow pass never leaves see-through pixels that brighten the sky
    scene.background = new THREE.Color(BG);
    scene.getObjectByName("sky")?.removeFromParent();
    const sky = new THREE.Group();
    sky.name = "sky";

    // orbit rings: a crisp line and a wide faint glow around it
    const ring = (radius: number, y: number, color: string, tube: number, opacity: number) => {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(radius, tube, 16, 512),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      m.rotation.x = Math.PI / 2;
      m.position.y = y;
      sky.add(m);
    };
    for (const y of [190, 0, -190]) {
      ring(420, y, "#7c74d6", 0.45, 0.75);
      ring(420, y, "#5a52b8", 2.6, 0.045);
    }
    ring(150, 0, "#c6a66b", 0.35, 0.55);
    ring(150, 0, "#c6a66b", 1.8, 0.035);

    // stars on a far shell, some warm, some cool, in two layers that twinkle out of step
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
    const palette = [new THREE.Color("#ffffff"), new THREE.Color("#ffe3b0"), new THREE.Color("#b9c6ff")];
    const points = (count: number, size: number, place: (i: number) => [number, number, number], bright: () => number, name: string, parent: THREE.Object3D) => {
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos.set(place(i), i * 3);
        const c = palette[Math.floor(rnd() * 3)];
        const b = bright();
        col.set([c.r * b, c.g * b, c.b * b], i * 3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      const p = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: halo(), vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
      p.name = name;
      parent.add(p);
    };
    const shell = (): [number, number, number] => {
      const u = rnd() * 2 - 1;
      const t = rnd() * Math.PI * 2;
      const r = 1900 + rnd() * 1700;
      const q = Math.sqrt(1 - u * u);
      return [r * q * Math.cos(t), r * u, r * q * Math.sin(t)];
    };
    points(1300, 4.5, shell, () => 0.2 + rnd() * 0.45, "stars-a", sky);
    points(1300, 4.5, shell, () => 0.2 + rnd() * 0.45, "stars-b", sky);

    // the Milky Way: a tilted band of faint stars with soft clouds of light along it, turning slowly
    const milky = new THREE.Group();
    milky.name = "milky";
    milky.rotation.set(0.38, 0, 0.28);
    const narrowSky = sizeRef.current.w < 700;
    points(narrowSky ? 3500 : 6000, 3.2, () => {
      const t = rnd() * Math.PI * 2;
      const r = 1700 + rnd() * 1200;
      return [r * Math.cos(t), gauss() * 220, r * Math.sin(t)];
    }, () => 0.25 + rnd() * 0.45, "milky-stars", milky);
    const cloud = (color: string, scale: number, opacity: number, t: number, lift: number) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      sp.scale.set(scale, scale * 0.45, 1);
      sp.position.set(2200 * Math.cos(t), lift, 2200 * Math.sin(t));
      milky.add(sp);
    };
    for (let i = 0; i < 14; i++) cloud(["#8f86ff", "#c98bd8", "#7fb2ff", "#ffd9a0"][i % 4], 1000 + rnd() * 900, 0.09 + rnd() * 0.07, (i / 14) * Math.PI * 2 + rnd() * 0.3, gauss() * 120);
    sky.add(milky);

    // a soft golden aura behind Śrī Kṛṣṇa and faint nebulae far away
    const glow = (color: string, scale: number, opacity: number, at: [number, number, number]) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      sp.scale.set(scale, scale, 1);
      sp.position.set(...at);
      sky.add(sp);
    };
    glow("#f2b84b", 380, 0.12, [0, 0, 0]);
    const aura = sky.children[sky.children.length - 1];
    aura.name = "aura";
    scene.add(sky);

    // bloom: everything bright glows softly
    const composer = f.postProcessingComposer();
    const narrow = sizeRef.current.w < 700;
    const bloom = new UnrealBloomPass(new THREE.Vector2(sizeRef.current.w, sizeRef.current.h), narrow ? 0.65 : 0.8, 0.5, 0.42);
    // the output pass turns the linear result back into screen colours, so the night stays dark
    const output = new OutputPass();
    composer.addPass(bloom);
    composer.addPass(output);

    // slow drift until the reader takes over
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const controls = f.controls() as any;
    if (controls) {
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      // the cosmos itself turns (below), so the camera stays where the reader puts it
      controls.autoRotate = false;
    }
    return () => {
      composer.removePass(bloom);
      composer.removePass(output);
      bloom.dispose();
      output.dispose();
      sky.removeFromParent();
    };
  }, [graph, mounted]);

  // Always in motion: the cosmos turns around Śrī Kṛṣṇa like a solar system, the Milky Way and the stars drift,
  // two layers of stars twinkle and the golden aura breathes. The turning eases to a stop while a point is
  // pointed at or open, so it can be read, and stays still for readers who ask for reduced motion.
  const holdRef = useRef(false);
  holdRef.current = !!(hover || selected);
  useEffect(() => {
    const f = fg.current;
    if (!f || !graph || !mounted) return;
    const scene = f.scene();
    const sky = scene.getObjectByName("sky");
    // the graph's own object: the scene child that holds the points and paths
    const world = scene.children.find((o) => o !== sky && o.children.length > 100);
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      const still = reduceMotion.current;
      const s = spin.current;
      const target = still || holdRef.current ? 0 : SPIN;
      s.speed += (target - s.speed) * Math.min(1, dt * (target ? 0.8 : 4));
      s.angle += s.speed * dt;
      if (world) world.rotation.y = s.angle;
      if (still) return;
      const milky = sky?.getObjectByName("milky");
      if (milky) {
        milky.rotateY(dt * 0.03);
        milky.position.y = 60 * Math.sin(t * 0.12);
      }
      const a = sky?.getObjectByName("stars-a") as THREE.Points | undefined;
      const b = sky?.getObjectByName("stars-b") as THREE.Points | undefined;
      if (a && b) {
        a.rotation.y -= dt * 0.016;
        b.rotation.y -= dt * 0.011;
        a.rotation.x = 0.06 * Math.sin(t * 0.05);
        (a.material as THREE.PointsMaterial).opacity = 0.6 + 0.4 * Math.sin(t * 1.3);
        (b.material as THREE.PointsMaterial).opacity = 0.6 + 0.4 * Math.sin(t * 1.3 + Math.PI);
      }
      const aura = sky?.getObjectByName("aura");
      if (aura) {
        const k = 380 * (1 + 0.07 * Math.sin(t * 0.8));
        aura.scale.set(k, k, 1);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [graph, mounted]);

  // Labels: HTML, placed every frame in screen space; a label that would touch one already placed is skipped.
  const candidates = useMemo(() => {
    if (!graph) return [];
    return graph.nodes
      .filter((n) => !hiddenKinds.has(n.kind))
      .filter((n) => (n.kind !== "verse" ? !lit || lit.has(n.id) || ["core", "section", "chapter"].includes(n.kind) : !!lit?.has(n.id) && (lit.size < 60 || n.id === focus)))
      .map((n) => {
        const L = LABEL[n.kind];
        const isFocus = n.id === focus;
        const near = !!lit?.has(n.id);
        return { id: n.id, text: labelText(shown(n), lang), pos: n.pos, kind: n.kind, pri: isFocus ? -2 : near ? L.pri - 1 : L.pri, px: isFocus ? L.px + 2 : L.px, weight: isFocus ? 700 : L.weight, gap: L.gap, dim: !!lit && !near };
      });
  }, [graph, hiddenKinds, lit, focus, lang, shown]);
  const candRef = useRef(candidates);
  candRef.current = candidates;

  useEffect(() => {
    if (!mounted) return;
    const layer = labelLayer.current;
    if (!layer) return;
    const ctx = document.createElement("canvas").getContext("2d")!;
    const widths = new Map<string, number>();
    const measure = (text: string, px: number, weight: number) => {
      const k = `${weight}|${px}|${text}`;
      let w = widths.get(k);
      if (w == null) {
        ctx.font = `${weight} ${px}px 'Noto Sans Variable', 'Noto Sans Devanagari Variable', sans-serif`;
        w = ctx.measureText(text).width;
        widths.set(k, w);
      }
      return w;
    };
    const pool: HTMLDivElement[] = [];
    const v = new THREE.Vector3();
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const f = fg.current;
      if (!f) return;
      const cam = f.camera();
      const { w, h } = sizeRef.current;
      const max = w < 700 ? 28 : 70;
      const items: { c: (typeof candidates)[number]; x: number; y: number; z: number }[] = [];
      for (const c of candRef.current) {
        v.set(...turned(c.pos, spin.current.angle)).project(cam);
        if (v.z > 1 || v.z < -1) continue;
        const x = ((v.x + 1) / 2) * w;
        const y = ((1 - v.y) / 2) * h;
        if (x < -40 || x > w + 40 || y < -20 || y > h + 20) continue;
        items.push({ c, x, y, z: v.z });
      }
      items.sort((a, b) => a.c.pri - b.c.pri || a.z - b.z);
      const boxes: number[] = [];
      // keep labels out from under the legend, the details panel and the hint
      const host = layer.getBoundingClientRect();
      layer.parentElement?.parentElement?.querySelectorAll<HTMLElement>(".cosmos-legend, .node-panel, .cosmos-hint").forEach((el) => {
        const r = el.getBoundingClientRect();
        boxes.push(r.left - host.left, r.top - host.top, r.right - host.left, r.bottom - host.top);
      });
      let used = 0;
      for (const it of items) {
        if (used >= max) break;
        const tw = measure(it.c.text, it.c.px, it.c.weight) + 8;
        const th = it.c.px * 1.45;
        const left = it.x - tw / 2;
        const top = it.y - it.c.gap - th;
        if (left < 2 || left + tw > w - 2 || top < 2) continue;
        let clash = false;
        for (let i = 0; i < boxes.length; i += 4) {
          if (left < boxes[i + 2] + 3 && left + tw + 3 > boxes[i] && top < boxes[i + 3] + 2 && top + th + 2 > boxes[i + 1]) {
            clash = true;
            break;
          }
        }
        if (clash) continue;
        boxes.push(left, top, left + tw, top + th);
        let el = pool[used];
        if (!el) {
          el = document.createElement("div");
          el.className = "cosmos-label";
          layer.appendChild(el);
          pool.push(el);
        }
        if (el.textContent !== it.c.text) el.textContent = it.c.text;
        const cls = `cosmos-label k-${it.c.kind}${it.c.dim ? " is-dim" : ""}${it.c.pri === -2 ? " is-focus" : ""}`;
        if (el.className !== cls) el.className = cls;
        el.style.font = `${it.c.weight} ${it.c.px}px 'Noto Sans Variable', 'Noto Sans Devanagari Variable', sans-serif`;
        el.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
        el.style.display = "block";
        used++;
      }
      for (let i = used; i < pool.length; i++) pool[i].style.display = "none";
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      pool.forEach((el) => el.remove());
    };
  }, [mounted]);

  const nodeObject = useCallback(
    (raw: N) => {
      const n = raw as N & GNode;
      const info = KIND_INFO[n.kind];
      const dim = lit && !lit.has(n.id);
      const isVerse = n.kind === "verse";
      const group = new THREE.Group();
      const sphere = new THREE.Mesh(
        sphereGeometry(info.size, isVerse ? 12 : n.kind === "core" ? 48 : 32),
        new THREE.MeshPhongMaterial({
          color: info.color,
          emissive: info.color,
          emissiveIntensity: n.kind === "core" ? 0.9 : isVerse ? 0.35 : 0.45,
          shininess: 40,
          transparent: true,
          opacity: dim ? 0.035 : isVerse ? 0.9 : 1,
        }),
      );
      group.add(sphere);
      if ((!isVerse || n.id === focus) && !dim) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color: info.color, transparent: true, opacity: dim ? 0.05 : n.id === focus ? 0.75 : 0.42, depthWrite: false, blending: THREE.AdditiveBlending }));
        const k = n.kind === "core" ? 7 : isVerse ? 9 : 4.2;
        sp.scale.set(info.size * k, info.size * k, 1);
        group.add(sp);
      }
      return group;
    },
    [lit, focus],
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

  const selectedNode = (selected && nameOf.get(selected)) || null;

  return (
    <div className="cosmos">
      <div className="cosmos-canvas" ref={wrap}>
        {!graph && <p className="cosmos-loading">{t("openingCosmos")}</p>}
        <div className="cosmos-labels" ref={labelLayer} aria-hidden="true" />
        {graph && (
          <ForceGraph3D
            ref={fg}
            width={size.w}
            height={size.h}
            graphData={data}
            backgroundColor={BG}
            controlType="orbit"
            showNavInfo={false}
            enableNodeDrag={false}
            cooldownTicks={0}
            warmupTicks={0}
            nodeThreeObject={nodeObject}
            nodeLabel={(n: N) => {
              const s = shown(n as GNode);
              return `<div class="tip"><b>${escapeHtml(s.label)}</b>${s.sub ? `<br>${escapeHtml(s.sub.slice(0, 140))}` : ""}</div>`;
            }}
            nodeVisibility={(n: N) => !hiddenKinds.has((n as GNode).kind)}
            linkVisibility={linkVisible}
            linkColor={(l: L) => {
              const on = focus && (endId(l.source) === focus || endId(l.target) === focus);
              if (on) return GOLD;
              return focus ? "rgba(120,130,210,0.08)" : "rgba(130,140,235,0.28)";
            }}
            linkWidth={0}
            linkOpacity={0.55}
            linkDirectionalParticles={(l: L) => {
              if (focus) return endId(l.source) === focus || endId(l.target) === focus ? 2 : 0;
              return FLOWING.has((l as GLink).type) && !reduceMotion.current ? (["teaches", "helps-with"].includes((l as GLink).type) ? 1 : 2) : 0;
            }}
            linkDirectionalParticleWidth={(l: L) => (focus ? 1.8 : FLOWING.has((l as GLink).type) ? 1.5 : 1.8)}
            linkDirectionalParticleSpeed={() => (focus ? 0.006 : 0.0045)}
            linkDirectionalParticleColor={() => (focus ? GOLD : FLOW)}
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
        <summary>{t("legend")}</summary>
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
            {kindLabel(k, lang)}
          </label>
        ))}
        <label className="legend-item">
          <input type="checkbox" checked={showWeak} onChange={() => setShowWeak((v) => !v)} />
          <span className="dot dot-line" />
          {t("wordLinks")}
        </label>
        <button type="button" className="legend-reset" onClick={() => { setSelected(null); fg.current?.cameraPosition(home(), { x: 0, y: 0, z: 0 }, 800); }}>
          {t("resetView")}
        </button>
      </details>

      {graph && !selectedNode && <p className="cosmos-hint">{t("cosmosHint")}</p>}

      {graph && selectedNode && (
        <NodePanel
          graph={named ?? graph}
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

/** Opening view: the whole cosmos, a little from above; farther back on tall, narrow screens. */
const home = () => {
  const aspect = typeof window !== "undefined" ? window.innerWidth / Math.max(1, window.innerHeight) : 1.6;
  const k = aspect < 0.8 ? 1.45 : aspect < 1.2 ? 1.2 : 1;
  return { x: 0, y: 360 * k, z: 1080 * k };
};

const isNarrow = () => typeof window !== "undefined" && window.innerWidth < 700;

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
