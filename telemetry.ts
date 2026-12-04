import { TelemetryEvent, DualDevAccountBackup, UserAccessProfile, CookiePreferences } from '../types';

export const TELEMETRY_STORAGE_KEY = 'dualdev_telemetria_local';
export const COOKIE_CONSENT_STORAGE_KEY = 'dualdev_cookie_consent';

const SESSION_ID = 'sess_' + Date.now().toString(36);

export function getSessionId(): string {
  return SESSION_ID;
}

export function lerConsentimentoCookies(): CookiePreferences | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CookiePreferences;
    if (typeof parsed === 'object' && parsed !== null) {
      return {
        essential: true,
        preferences: Boolean(parsed.preferences),
        analytics: Boolean(parsed.analytics),
        updatedAt: parsed.updatedAt || new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function salvarConsentimentoCookies(prefs: CookiePreferences): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(prefs));
    const cookieVal = encodeURIComponent(
      JSON.stringify({
        essential: true,
        preferences: prefs.preferences,
        analytics: prefs.analytics,
      })
    );
    document.cookie = `dualdev_cookies=${cookieVal}; path=/; max-age=15552000; SameSite=Lax`;
    window.dispatchEvent(new CustomEvent('dualdev:cookie-consent-updated', { detail: prefs }));
  } catch {}
}

export function isAnalyticsCookieAllowed(): boolean {
  const consent = lerConsentimentoCookies();
  return consent?.analytics === true;
}

export function classificarFaixaEtaria(idade?: number): string {
  if (idade === undefined || idade === null || isNaN(idade) || idade <= 0) {
    return 'Não informada';
  }
  if (idade < 14) return 'Menor de 14 anos';
  if (idade <= 17) return '14 a 17 anos';
  if (idade <= 24) return '18 a 24 anos';
  if (idade <= 35) return '25 a 35 anos';
  return '36+ anos';
}

export function lerEventosTelemetria(): TelemetryEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(TELEMETRY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function salvarEventosTelemetria(eventos: TelemetryEvent[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(TELEMETRY_STORAGE_KEY, JSON.stringify(eventos));
    window.dispatchEvent(new CustomEvent('dualdev:telemetry-updated'));
  } catch {}
}

export function registrarEventoTelemetria(tipo: string, dados: Record<string, any> = {}): void {
  if (typeof window === 'undefined') return;
  const optionalTypes = ['page_view', 'scroll', 'click', 'cta_click', 'time_on_section', 'exit', 'form_start'];
  if (optionalTypes.includes(tipo) && !isAnalyticsCookieAllowed()) {
    return;
  }
  const atual = lerEventosTelemetria();
  const novoEvento: TelemetryEvent = {
    sessao: SESSION_ID,
    tipo,
    timestamp: Date.now(),
    url: window.location.href,
    viewport: { w: window.innerWidth, h: window.innerHeight },
    scrollY: window.scrollY,
    dados,
  };
  atual.push(novoEvento);
  salvarEventosTelemetria(atual);
}

export function limparTelemetriaLocal(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(TELEMETRY_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('dualdev:telemetry-updated'));
  } catch {}
}

export function extrairSeoDom() {
  if (typeof document === 'undefined') return {};
  const h1s = document.querySelectorAll('h1');
  const imgs = Array.from(document.querySelectorAll('img'));
  const noAlt = imgs.filter((i) => !(i.getAttribute('alt') || '').trim()).length;
  const txt = (document.body.innerText || '').replace(/\s+/g, ' ').trim();

  return {
    title: document.title,
    metaDescription: document.querySelector('meta[name="description"]')?.getAttribute('content') || '',
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '',
    htmlLang: document.documentElement.lang || '',
    hasViewport: !!document.querySelector('meta[name="viewport"]'),
    h1Count: h1s.length,
    h2Count: document.querySelectorAll('h2').length,
    h3Count: document.querySelectorAll('h3').length,
    totalImages: imgs.length,
    imagesWithoutAlt: noAlt,
    hasSchemaJsonLd: !!document.querySelector('script[type="application/ld+json"]'),
    ctaCount: document.querySelectorAll('[data-track], button, a.btn').length,
    wordCount: txt ? txt.split(' ').length : 0,
  };
}

function readJsonStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function lerContaAtual(): DualDevAccountBackup {
  const userAccess = readJsonStorage<UserAccessProfile | null>('dualdev_user_access', null);
  const xpRaw = typeof window !== 'undefined' ? localStorage.getItem('dualdev_xp') : null;
  const streakRaw = typeof window !== 'undefined' ? localStorage.getItem('dualdev_streak') : null;
  const xp = xpRaw ? parseInt(xpRaw, 10) || 0 : 0;
  const streak = streakRaw ? parseInt(streakRaw, 10) || 0 : 0;

  return {
    userAccess,
    progresso: {
      xp,
      streak,
      completedLessonIds: readJsonStorage<string[]>('dualdev_completed_lessons', []),
      codeDrafts: readJsonStorage<Record<string, string>>('dualdev_code_drafts', {}),
      missions: readJsonStorage('dualdev_missions', []),
      achievements: readJsonStorage('dualdev_achievements', []),
      currentTrackId: readJsonStorage('dualdev_current_track', 'java'),
      currentLessonId: readJsonStorage('dualdev_current_lesson', 'java-intro'),
    },
  };
}

export function extrairContaDeJson(parsed: any): DualDevAccountBackup | null {
  if (!parsed || typeof parsed !== 'object') return null;

  if (parsed.conta && (parsed.conta.userAccess || parsed.conta.progresso)) {
    return parsed.conta as DualDevAccountBackup;
  }

  if (parsed.userAccess) {
    return {
      userAccess: parsed.userAccess as UserAccessProfile,
      progresso: parsed.progresso,
    };
  }

  // Fallback para JSONs antigos que só possuem eventos form_submit
  const eventos = Array.isArray(parsed) ? parsed : Array.isArray(parsed.eventos) ? parsed.eventos : [];
  const lastSubmit = [...eventos].reverse().find((ev) => ev?.tipo === 'form_submit');
  if (lastSubmit?.dados) {
    const d = lastSubmit.dados;
    const rawAge = typeof d.idade === 'number' ? d.idade : undefined;
    return {
      userAccess: {
        name: String(d.nome_mascarado || 'Visitante').replace(/\s*\*\*\*$/, '') || 'Visitante',
        email: String(d.email_mascarado || 'restaurado@dualdev.local'),
        interest: String(d.servico || 'Informações Gerais'),
        persona: String(d.persona_hint || 'estudante'),
        age: rawAge,
        ageGroup: String(d.faixa_etaria || classificarFaixaEtaria(rawAge)),
        registeredAt: lastSubmit.timestamp
          ? new Date(lastSubmit.timestamp).toISOString()
          : new Date().toISOString(),
      },
    };
  }

  return null;
}

export function gerarPayloadTelemetria() {
  const eventos = lerEventosTelemetria();
  const formularios = eventos.filter((e) => e.tipo === 'form_submit');
  const faixasEtarias: Record<string, number> = {};

  formularios.forEach((f) => {
    const faixa = f.dados?.faixa_etaria || 'Não informada';
    faixasEtarias[faixa] = (faixasEtarias[faixa] || 0) + 1;
  });

  const conta = lerContaAtual();

  return {
    schema: 'DualDev-Site-Telemetry',
    exportedAt: new Date().toISOString(),
    seoMeta: extrairSeoDom(),
    resumoFaixaEtaria: faixasEtarias,
    conta,
    eventos,
  };
}
