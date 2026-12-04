import React, { useState, useEffect } from 'react';
import { Cookie, ShieldCheck, SlidersHorizontal, Check, X, Lock } from 'lucide-react';
import { useDualDev } from '../context/DualDevContext';

export const CookieConsent: React.FC = () => {
  const {
    cookiePreferences,
    isCookieModalOpen,
    setIsCookieModalOpen,
    setIsPrivacyOpen,
    acceptAllCookies,
    rejectOptionalCookies,
    saveCustomCookies,
  } = useDualDev();

  const [prefEnabled, setPrefEnabled] = useState<boolean>(true);
  const [analyticsEnabled, setAnalyticsEnabled] = useState<boolean>(true);

  useEffect(() => {
    if (isCookieModalOpen) {
      setPrefEnabled(cookiePreferences ? cookiePreferences.preferences : true);
      setAnalyticsEnabled(cookiePreferences ? cookiePreferences.analytics : true);
    }
  }, [isCookieModalOpen, cookiePreferences]);

  const showBanner = cookiePreferences === null && !isCookieModalOpen;

  return (
    <>
      {/* BANNER DE COOKIES (aparece até o usuário aceitar, rejeitar ou customizar) */}
      {showBanner && (
        <div
          role="region"
          aria-label="Aviso de Cookies e Privacidade"
          className="fixed bottom-4 left-4 right-20 sm:right-24 z-40 max-w-3xl rounded-xl border border-[#6fb7db]/40 bg-[#0e1626]/95 backdrop-blur-md p-4 shadow-2xl"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ffbe82]/15 border border-[#ffbe82]/30 text-[#ffbe82] mt-0.5">
                <Cookie className="h-4 w-4" />
              </div>
              <div className="space-y-1 text-xs">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <span>Privacidade & Cookies no DualDev</span>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  Usamos armazenamento local e cookies <strong>essenciais</strong> para salvar seu progresso (XP e lições)
                  e cookies <strong>opcionais</strong> para preferências e telemetria local. Você pode aceitar, rejeitar ou
                  customizar suas escolhas na{' '}
                  <button
                    type="button"
                    onClick={() => setIsPrivacyOpen(true)}
                    className="text-[#9FD6F2] underline hover:text-white font-semibold cursor-pointer"
                  >
                    Política de Privacidade
                  </button>
                  .
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={rejectOptionalCookies}
                className="px-3 py-1.5 rounded-lg bg-[#141f30] border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Rejeitar opcionais
              </button>
              <button
                type="button"
                onClick={() => setIsCookieModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141f30] border border-[#6fb7db]/50 text-[#9FD6F2] hover:bg-[#1a2942] text-xs font-semibold transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Customizar</span>
              </button>
              <button
                type="button"
                onClick={acceptAllCookies}
                className="aero-btn-primary px-4 py-1.5 text-xs font-bold shadow-xs"
              >
                Aceitar todos
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CUSTOMIZAÇÃO DE COOKIES */}
      {isCookieModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-6"
        >
          <div className="aero-card w-full max-w-lg bg-[#0e1626] border border-[#6fb7db]/40 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Cabeçalho */}
            <div className="flex items-center justify-between border-b border-slate-800 bg-[#0b101b]/90 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ffbe82]/15 border border-[#ffbe82]/30 text-[#ffbe82]">
                  <SlidersHorizontal className="h-4 w-4" />
                </div>
                <div>
                  <h2 id="cookie-modal-title" className="text-sm sm:text-base font-bold text-white">
                    Customizar Preferências de Cookies
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Escolha o que deseja manter ativo durante seu estudo no DualDev
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCookieModalOpen(false)}
                aria-label="Fechar customização de cookies"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Lista de Categorias */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3.5 text-xs">
              {/* 1. ESSENCIAIS (Sempre ativos - não rejeitáveis) */}
              <div className="rounded-xl border border-emerald-800/50 bg-[#0b101b]/80 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white text-sm">Cookies Essenciais</span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-950/60 border border-emerald-700/60 text-[#86efac] text-[10px] font-semibold">
                      <Lock className="h-2.5 w-2.5" />
                      Sempre ativo (Não pode rejeitar)
                    </span>
                  </div>

                  {/* Switch travado ativo */}
                  <div
                    title="Obrigatório para funcionamento do DualDev"
                    className="w-10 h-5 rounded-full bg-emerald-500/80 flex items-center justify-end px-0.5 opacity-80 cursor-not-allowed shrink-0"
                  >
                    <div className="h-4 w-4 rounded-full bg-white flex items-center justify-center shadow">
                      <Check className="h-2.5 w-2.5 text-emerald-700 stroke-[3]" />
                    </div>
                  </div>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  Indispensáveis para o funcionamento básico do site: liberam seu acesso após preencher as credenciais,
                  salvam suas lições concluídas, XP, rascunhos de código e guardam esta preferência de privacidade.
                </p>
              </div>

              {/* 2. PREFERÊNCIAS (Opcional - pode rejeitar) */}
              <div className="rounded-xl border border-slate-800 bg-[#0b101b]/80 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white text-sm">Preferências & Personalização</span>
                    <span className="px-2 py-0.5 rounded-md bg-[#9FD6F2]/10 border border-[#9FD6F2]/30 text-[#9FD6F2] text-[10px] font-semibold">
                      Opcional • Pode rejeitar
                    </span>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefEnabled}
                    aria-label="Alternar cookies de Preferências"
                    onClick={() => setPrefEnabled((v) => !v)}
                    className={`w-10 h-5 rounded-full flex items-center px-0.5 transition-colors cursor-pointer shrink-0 ${
                      prefEnabled ? 'bg-[#6fb7db] justify-end' : 'bg-slate-700 justify-start'
                    }`}
                  >
                    <span className="h-4 w-4 rounded-full bg-white shadow block" />
                  </button>
                </div>
                <p className="text-slate-400 leading-relaxed">
                  Lembram automaticamente a última trilha selecionada (Java, Python, JS, HTML ou CSS), a lição em
                  andamento e personalizam as recomendações na tela inicial.
                </p>
              </div>

              {/* 3. ANALÍTICOS / TELEMETRIA LOCAL (Opcional - pode rejeitar) */}
              <div className="rounded-xl border border-slate-800 bg-[#0b101b]/80 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white text-sm">Analíticos & Telemetria Local</span>
                    <span className="px-2 py-0.5 rounded-md bg-[#ffbe82]/10 border border-[#ffbe82]/30 text-[#ffbe82] text-[10px] font-semibold">
                      Opcional • Pode rejeitar
                    </span>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={analyticsEnabled}
                    aria-label="Alternar cookies Analíticos"
                    onClick={() => setAnalyticsEnabled((v) => !v)}
                    className={`w-10 h-5 rounded-full flex items-center px-0.5 transition-colors cursor-pointer shrink-0 ${
                      analyticsEnabled ? 'bg-[#ffbe82] justify-end' : 'bg-slate-700 justify-start'
                    }`}
                  >
                    <span className="h-4 w-4 rounded-full bg-white shadow block" />
                  </button>
                </div>
                <p className="text-slate-400 leading-relaxed">
                  Permitem registrar localmente métricas de uso (cliques em botões, profundidade de scroll, tempo por
                  seção e resumo de faixas etárias) para melhorar os exercícios da plataforma.
                </p>
              </div>

              <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                <button
                  type="button"
                  onClick={() => {
                    setIsCookieModalOpen(false);
                    setIsPrivacyOpen(true);
                  }}
                  className="inline-flex items-center gap-1 text-[#9FD6F2] hover:underline cursor-pointer"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Ler Política de Privacidade completa</span>
                </button>
              </div>
            </div>

            {/* Ações */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-[#0b101b]/90 px-5 py-3.5">
              <button
                type="button"
                onClick={rejectOptionalCookies}
                className="px-3 py-2 rounded-lg bg-[#141f30] border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Rejeitar opcionais
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    saveCustomCookies({ preferences: prefEnabled, analytics: analyticsEnabled })
                  }
                  className="px-3.5 py-2 rounded-lg bg-[#141f30] border border-[#6fb7db]/50 text-[#9FD6F2] hover:bg-[#1a2942] text-xs font-bold transition-colors cursor-pointer"
                >
                  Salvar escolhas
                </button>
                <button
                  type="button"
                  onClick={acceptAllCookies}
                  className="aero-btn-primary px-4 py-2 text-xs font-bold shadow-xs"
                >
                  Aceitar todos
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
