import { VideoLinkItem } from '../types';

export interface ParsedVideoResult {
  platform: 'youtube' | 'bilibili';
  url: string;
  embedUrl: string;
  videoId: string;
  title?: string;
  page?: number;
  startSeconds?: number;
}

/** Extracts the first http(s) URL from raw pasted text (handles app share snippets). */
export function extractFirstUrl(raw: string): string | null {
  const match = raw.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/i);
  if (!match) return null;
  return match[0].replace(/[),.;!?，。；！？、】》）]+$/, '');
}

/** Parses YouTube timestamp strings like "90", "90s", "1m30s", "1h2m3s" into seconds. */
function parseTimeToSeconds(val: string | null): number | undefined {
  if (!val) return undefined;
  const trimmed = val.trim().toLowerCase();
  if (/^\d+$/.test(trimmed)) {
    const n = parseInt(trimmed, 10);
    return n > 0 ? n : undefined;
  }
  const match = trimmed.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  if (!match) return undefined;
  const hours = parseInt(match[1] || '0', 10);
  const mins = parseInt(match[2] || '0', 10);
  const secs = parseInt(match[3] || '0', 10);
  const total = hours * 3600 + mins * 60 + secs;
  return total > 0 ? total : undefined;
}

export function isXiaohongshuUrl(raw: string): boolean {
  return /(?:xiaohongshu\.com|xhslink\.com)/i.test(raw);
}

export function isBilibiliShortUrl(urlStr: string): boolean {
  try {
    const u = new URL(urlStr);
    const host = u.hostname.toLowerCase();
    return host === 'b23.tv' || host === 'bili2233.cn';
  } catch {
    return false;
  }
}

export function buildYoutubeEmbedUrl(
  videoId: string,
  startSeconds?: number,
  autoplay = false
): string {
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
  });
  if (autoplay) {
    params.set('autoplay', '1');
  }
  if (startSeconds && startSeconds > 0) {
    params.set('start', String(startSeconds));
  }
  return `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
}

export function buildBilibiliEmbedUrl(
  videoId: string,
  page = 1,
  startSeconds?: number
): string {
  const params = new URLSearchParams({
    page: String(page > 0 ? page : 1),
    high_quality: '1',
    danmaku: '0',
    autoplay: '0',
  });
  if (/^BV[0-9A-Za-z]+$/i.test(videoId)) {
    params.set('bvid', videoId);
  } else {
    const aid = videoId.replace(/^av/i, '');
    params.set('aid', aid);
  }
  if (startSeconds && startSeconds > 0) {
    params.set('t', String(startSeconds));
  }
  return `https://player.bilibili.com/player.html?${params.toString()}`;
}

/** Client-side parser for full YouTube and Bilibili URLs. Returns null if unrecognized or needs shortlink resolution. */
export function parseEmbedVideoUrl(rawInput: string): ParsedVideoResult | null {
  const extracted = extractFirstUrl(rawInput.trim());
  if (!extracted) return null;

  let u: URL;
  try {
    u = new URL(extracted);
  } catch {
    return null;
  }

  const host = u.hostname.toLowerCase().replace(/^www\./, '');

  // YouTube
  if (
    host === 'youtu.be' ||
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = u.pathname.replace(/^\/+/, '').split('/')[0] || '';
    } else if (u.pathname.startsWith('/watch')) {
      videoId = u.searchParams.get('v') || '';
    } else if (u.pathname.startsWith('/shorts/')) {
      videoId = u.pathname.split('/shorts/')[1]?.split('/')[0] || '';
    } else if (u.pathname.startsWith('/embed/')) {
      videoId = u.pathname.split('/embed/')[1]?.split('/')[0] || '';
    } else if (u.pathname.startsWith('/live/')) {
      videoId = u.pathname.split('/live/')[1]?.split('/')[0] || '';
    }

    if (!/^[a-zA-Z0-9_-]{6,15}$/.test(videoId)) {
      return null;
    }

    const startSeconds = parseTimeToSeconds(
      u.searchParams.get('t') || u.searchParams.get('start')
    );

    return {
      platform: 'youtube',
      url: `https://www.youtube.com/watch?v=${videoId}${startSeconds ? `&t=${startSeconds}s` : ''}`,
      embedUrl: buildYoutubeEmbedUrl(videoId, startSeconds),
      videoId,
      startSeconds,
    };
  }

  // Bilibili
  if (host === 'bilibili.com' || host === 'm.bilibili.com' || host === 'player.bilibili.com') {
    let bvid = '';
    let aid = '';
    let page = parseInt(u.searchParams.get('p') || u.searchParams.get('page') || '1', 10) || 1;
    const startSeconds = parseTimeToSeconds(u.searchParams.get('t'));

    if (host === 'player.bilibili.com') {
      bvid = u.searchParams.get('bvid') || '';
      aid = u.searchParams.get('aid') || '';
    } else {
      const bvMatch = u.pathname.match(/\/video\/(BV[0-9A-Za-z]+)/i);
      const avMatch = u.pathname.match(/\/video\/av(\d+)/i);
      if (bvMatch) bvid = bvMatch[1];
      else if (avMatch) aid = avMatch[1];
    }

    if (bvid) {
      return {
        platform: 'bilibili',
        url: `https://www.bilibili.com/video/${bvid}${page > 1 ? `?p=${page}` : ''}`,
        embedUrl: buildBilibiliEmbedUrl(bvid, page, startSeconds),
        videoId: bvid,
        page,
        startSeconds,
      };
    }

    if (aid) {
      const videoId = `av${aid}`;
      return {
        platform: 'bilibili',
        url: `https://www.bilibili.com/video/${videoId}${page > 1 ? `?p=${page}` : ''}`,
        embedUrl: buildBilibiliEmbedUrl(videoId, page, startSeconds),
        videoId,
        page,
        startSeconds,
      };
    }
  }

  return null;
}

/** Resolves YouTube/Bilibili URLs (including b23.tv short links) and fetches video title via server route. */
export async function resolveVideoLink(rawInput: string): Promise<VideoLinkItem> {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('请输入 YouTube 或 B站 链接');
  }

  if (isXiaohongshuUrl(trimmed)) {
    throw new Error('小红书需登录查看，暂不支持嵌入播放');
  }

  const extracted = extractFirstUrl(trimmed);
  if (!extracted) {
    throw new Error('未识别到有效链接');
  }

  const localParsed = parseEmbedVideoUrl(extracted);
  const needsShortResolve = !localParsed && isBilibiliShortUrl(extracted);

  if (!localParsed && !needsShortResolve) {
    throw new Error('仅支持 YouTube 或 B站 视频链接');
  }

  try {
    const resp = await fetch(`/api/resolve-video?url=${encodeURIComponent(extracted)}`);
    if (resp.ok) {
      const data = (await resp.json()) as ParsedVideoResult;
      if (data?.platform && data?.embedUrl && data?.videoId) {
        return {
          id: `vid_${data.platform}_${data.videoId}_${Date.now()}`,
          platform: data.platform,
          url: data.url,
          embedUrl: data.embedUrl,
          videoId: data.videoId,
          title: data.title,
          page: data.page,
          startSeconds: data.startSeconds,
        };
      }
    } else if (needsShortResolve) {
      const errJson = await resp.json().catch(() => null);
      throw new Error(errJson?.error || '短链解析失败，请粘贴完整 B站 链接');
    }
  } catch (err: any) {
    if (needsShortResolve) {
      throw new Error(err?.message || '短链解析失败，请粘贴完整 B站 链接');
    }
  }

  // Graceful fallback to local parsed result when server title lookup fails
  return {
    id: `vid_${localParsed!.platform}_${localParsed!.videoId}_${Date.now()}`,
    platform: localParsed!.platform,
    url: localParsed!.url,
    embedUrl: localParsed!.embedUrl,
    videoId: localParsed!.videoId,
    page: localParsed!.page,
    startSeconds: localParsed!.startSeconds,
  };
}
