import { MANIFEST } from './manifest.generated';

export type AssetKey = string & { __brand: 'AssetKey' };
export type AssetKind = 'image' | 'video' | 'sequence-frame' | 'model' | 'texture' | 'vector' | 'environment';

export interface RawAsset {
  key: string; url: string; kind: AssetKind; format: string; bytes: number; sha256: string;
  width?: number; height?: number; durationS?: number; fps?: number;
  focalPoint: number[]; fallback?: string; poster?: string; mobile?: string;
  sequence?: string; timeSeconds?: number; variants?: string[]; note?: string;
}
export interface Asset extends Omit<RawAsset, 'key' | 'focalPoint' | 'fallback' | 'poster' | 'mobile'> {
  key: AssetKey; focalPoint: [number, number]; fallback?: AssetKey; poster?: AssetKey; mobile?: AssetKey;
}
export type SequenceId = 'origin' | 'heart' | 'craft' | 'layers' | 'final' | 'sapphire' | 'bridge';
export interface SequenceAsset { id: SequenceId; frames: Asset[]; width: number; height: number }
export interface VideoSource { mp4: Asset; webm?: Asset; poster: Asset; mobile?: { mp4: Asset; poster?: Asset } }

export type CaseId = 'obsidian' | 'titanium' | 'champagne';
export type StrapId = 'carbon' | 'umber';
export type ViewId = 'front' | 'back';
export interface Configuration { caseId: CaseId; strapId: StrapId; view: ViewId }

const k = (s: string) => s as AssetKey;
const toAsset = (r: RawAsset): Asset => {
  const { key, focalPoint, fallback, poster, mobile, ...rest } = r;
  const a: Asset = { ...rest, key: k(key), focalPoint: [focalPoint[0] ?? 0.5, focalPoint[1] ?? 0.5] };
  if (fallback) a.fallback = k(fallback);
  if (poster) a.poster = k(poster);
  if (mobile) a.mobile = k(mobile);
  return a;
};

const ASSETS: ReadonlyMap<string, Asset> = new Map(MANIFEST.map((r) => [r.key, toAsset(r)]));

export const allAssets = (): Asset[] => [...ASSETS.values()];

export function asset(key: string): Asset {
  const a = ASSETS.get(key);
  if (!a) throw new Error(`Unknown asset: ${key}`);
  return a;
}

export function sequence(id: SequenceId): SequenceAsset {
  const frames = allAssets()
    .filter((a) => (a as Asset & { sequence?: string }).sequence === id)
    .sort((x, y) => x.key.localeCompare(y.key));
  if (!frames.length) throw new Error(`Unknown sequence: ${id}`);
  const { width, height } = frames[0]!;
  if (!width || !height || frames.some((frame) => frame.width !== width || frame.height !== height)) {
    throw new Error("Inconsistent frame dimensions for " + id);
  }
  return { id, frames, width, height };
}

export function videoSource(id: string): VideoSource {
  const mp4 = asset(`video/${id}.mp4`);
  const webm = ASSETS.get(`video/${id}.webm`);
  const poster = asset(mp4.poster ?? mp4.fallback ?? '');
  const out: VideoSource = { mp4, poster };
  if (webm) out.webm = webm;
  if (mp4.mobile) {
    const mm = asset(mp4.mobile);
    const mp = mm.poster ? ASSETS.get(mm.poster) : undefined;
    out.mobile = mp ? { mp4: mm, poster: mp } : { mp4: mm };
  }
  return out;
}

export function inspectionImage(c: Configuration): Asset {
  return asset(`inspection/${c.caseId}-${c.strapId}-${c.view}.webp`);
}

export function configuratorImage(c: Configuration): Asset {
  return asset(`configurator/${c.caseId}-${c.strapId}-${c.view}.webp`);
}
