import type { CloudProvider, WorkType } from '../types/library';

export interface ResolvedCloudLink {
  valid: boolean;
  error?: string;
  rawUrl: string;
  provider: CloudProvider;
  providerLabel: string;
  embedUrl: string | null;
  streamUrl: string | null;
  downloadUrl: string | null;
  isDirectAudio: boolean;
  isDirectPdf: boolean;
  isEmbeddable: boolean;
  hintAr: string;
}

const AUDIO_EXT_RE = /\.(mp3|m4a|wav|ogg|aac|flac|opus)(\?.*)?$/i;
const PDF_EXT_RE = /\.(pdf)(\?.*)?$/i;

export function getProviderLabel(provider: CloudProvider): string {
  switch (provider) {
    case 'google_drive':
      return 'Google Drive';
    case 'dropbox':
      return 'Dropbox';
    case 'onedrive':
      return 'OneDrive';
    case 'archive_org':
      return 'Archive.org';
    case 'soundcloud':
      return 'SoundCloud';
    case 'direct_link':
      return 'رابط سحابي مباشر';
    case 'native':
    default:
      return 'منشور داخل المكتبة';
  }
}

function extractGoogleDriveId(url: URL): string | null {
  // Matches /file/d/<ID>/view or /d/<ID>
  const pathMatch = url.pathname.match(/\/(?:file\/)?d\/([a-zA-Z0-9_-]{10,})/);
  if (pathMatch) return pathMatch[1];

  // Matches /open?id=<ID> or /uc?id=<ID>
  const queryId = url.searchParams.get('id');
  if (queryId && /^[a-zA-Z0-9_-]{10,}$/.test(queryId)) {
    return queryId;
  }
  return null;
}

export function resolveCloudLink(rawInput: string, workType: WorkType = 'book'): ResolvedCloudLink {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: true,
      rawUrl: '',
      provider: 'native',
      providerLabel: getProviderLabel('native'),
      embedUrl: null,
      streamUrl: null,
      downloadUrl: null,
      isDirectAudio: false,
      isDirectPdf: false,
      isEmbeddable: false,
      hintAr: 'محتوى محفوظ ومقروء مباشرة داخل التطبيق.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: 'الرابط غير صالح. يرجى إدخال رابط يبدأ بـ https://',
      rawUrl: trimmed,
      provider: 'direct_link',
      providerLabel: getProviderLabel('direct_link'),
      embedUrl: null,
      streamUrl: null,
      downloadUrl: null,
      isDirectAudio: false,
      isDirectPdf: false,
      isEmbeddable: false,
      hintAr: '',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      valid: false,
      error: 'يُسمح فقط بروابط الويب الآمنة (https:// أو http://).',
      rawUrl: trimmed,
      provider: 'direct_link',
      providerLabel: getProviderLabel('direct_link'),
      embedUrl: null,
      streamUrl: null,
      downloadUrl: null,
      isDirectAudio: false,
      isDirectPdf: false,
      isEmbeddable: false,
      hintAr: '',
    };
  }

  const host = parsed.hostname.toLowerCase();

  // 1. Google Drive
  if (host === 'drive.google.com' || host === 'docs.google.com') {
    const fileId = extractGoogleDriveId(parsed);
    if (fileId) {
      return {
        valid: true,
        rawUrl: trimmed,
        provider: 'google_drive',
        providerLabel: 'Google Drive',
        embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
        streamUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
        downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
        isDirectAudio: false,
        isDirectPdf: workType !== 'audio',
        isEmbeddable: true,
        hintAr:
          workType === 'audio'
            ? 'رابط Google Drive جاهز للتشغيل المدمج. تأكد من تفعيل خيار "أي شخص لديه الرابط" في إعدادات المشاركة.'
            : 'رابط Google Drive جاهز للعرض والقراءة داخل المكتبة مباشرة مع خيار التحميل.',
      };
    }
    return {
      valid: true,
      rawUrl: trimmed,
      provider: 'google_drive',
      providerLabel: 'Google Drive',
      embedUrl: null,
      streamUrl: null,
      downloadUrl: trimmed,
      isDirectAudio: false,
      isDirectPdf: false,
      isEmbeddable: false,
      hintAr: 'مجلد أو رابط Google Drive — سيتم فتحه مباشرة للأصدقاء.',
    };
  }

  // 2. Dropbox
  if (host === 'dropbox.com' || host.endsWith('.dropbox.com')) {
    const streamParsed = new URL(trimmed);
    streamParsed.searchParams.delete('dl');
    streamParsed.searchParams.set('raw', '1');
    const dlParsed = new URL(trimmed);
    dlParsed.searchParams.delete('raw');
    dlParsed.searchParams.set('dl', '1');

    const directAudio = AUDIO_EXT_RE.test(parsed.pathname) || workType === 'audio';
    const directPdf = PDF_EXT_RE.test(parsed.pathname);

    return {
      valid: true,
      rawUrl: trimmed,
      provider: 'dropbox',
      providerLabel: 'Dropbox',
      embedUrl: directPdf ? streamParsed.toString() : null,
      streamUrl: streamParsed.toString(),
      downloadUrl: dlParsed.toString(),
      isDirectAudio: directAudio,
      isDirectPdf: directPdf,
      isEmbeddable: directPdf,
      hintAr: directAudio
        ? 'تم تحويل رابط Dropbox تلقائياً للبث الصوتي المباشر داخل المشغل.'
        : 'تم تجهيز رابط Dropbox للعرض والتحميل السريع.',
    };
  }

  // 3. OneDrive
  if (host === '1drv.ms' || host === 'onedrive.live.com' || host.endsWith('.sharepoint.com')) {
    return {
      valid: true,
      rawUrl: trimmed,
      provider: 'onedrive',
      providerLabel: 'OneDrive',
      embedUrl: null,
      streamUrl: null,
      downloadUrl: trimmed,
      isDirectAudio: false,
      isDirectPdf: false,
      isEmbeddable: false,
      hintAr: 'رابط OneDrive جاهز للمشاركة والفتح المباشر في نافذة القراءة أو التحميل.',
    };
  }

  // 4. Archive.org
  if (host === 'archive.org' || host.endsWith('.archive.org')) {
    const detailsMatch = parsed.pathname.match(/^\/details\/([^/]+)/);
    const directAudio = AUDIO_EXT_RE.test(parsed.pathname);
    const embedUrl = detailsMatch ? `https://archive.org/embed/${detailsMatch[1]}` : null;
    return {
      valid: true,
      rawUrl: trimmed,
      provider: 'archive_org',
      providerLabel: 'Archive.org',
      embedUrl,
      streamUrl: directAudio ? trimmed : null,
      downloadUrl: trimmed,
      isDirectAudio: directAudio,
      isDirectPdf: PDF_EXT_RE.test(parsed.pathname),
      isEmbeddable: Boolean(embedUrl),
      hintAr: 'مادة مؤرشفة على Archive.org — مثالية للمكتبات الكبيرة والصوتيات الطويلة بلا حدود مساحة.',
    };
  }

  // 5. SoundCloud
  if (host === 'soundcloud.com' || host.endsWith('.soundcloud.com')) {
    const embedUrl = `https://w.soundcloud.com/player/?url=${encodeURIComponent(trimmed)}&color=%231B3B6F&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false`;
    return {
      valid: true,
      rawUrl: trimmed,
      provider: 'soundcloud',
      providerLabel: 'SoundCloud',
      embedUrl,
      streamUrl: null,
      downloadUrl: trimmed,
      isDirectAudio: false,
      isDirectPdf: false,
      isEmbeddable: true,
      hintAr: 'رابط SoundCloud جاهز للاستماع المدمج داخل المكتبة.',
    };
  }

  // 6. Direct Link (MP3 / PDF / General Cloud CDN)
  const isDirectAudio = AUDIO_EXT_RE.test(parsed.pathname);
  const isDirectPdf = PDF_EXT_RE.test(parsed.pathname);

  return {
    valid: true,
    rawUrl: trimmed,
    provider: 'direct_link',
    providerLabel: getProviderLabel('direct_link'),
    embedUrl: isDirectPdf ? trimmed : null,
    streamUrl: isDirectAudio ? trimmed : null,
    downloadUrl: trimmed,
    isDirectAudio,
    isDirectPdf,
    isEmbeddable: isDirectPdf,
    hintAr: isDirectAudio
      ? 'ملف صوتي مباشر — يعمل داخل المشغل الصوتي الفوري مع التحكم بالسرعة.'
      : isDirectPdf
        ? 'ملف PDF مباشر — جاهز للعرض والقراءة والتحميل.'
        : 'رابط سحابي خارجي جاهز للمشاركة مع أصدقائك وزملائك.',
  };
}
