import React from 'react';
import { Film, MessageSquareHeart, ExternalLink } from 'lucide-react';

const CANVA_VIDEO_EMBED_URL =
  'https://www.canva.com/design/DAHcmRDCCQ8/mkorFN4XE2D1ETqIdiGZhA/watch?embed';

const CANVA_VIDEO_SHARE_URL =
  'https://www.canva.com/design/DAHcmRDCCQ8/mkorFN4XE2D1ETqIdiGZhA/watch?utm_content=DAHcmRDCCQ8&utm_campaign=designshare&utm_medium=embeds&utm_source=link';

const GOOGLE_FORM_EMBED_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLScyMBoDSMozefo09EMfMlyODq6RLY6yg5SYLzHVVA8XOhFPpQ/viewform?embedded=true';

export const VideoFeedbackSection: React.FC = () => {
  return (
    <section
      id="video-avaliacao"
      data-section="video_avaliacao"
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#ffbe82]/10 border border-[#ffbe82]/30 text-[#ffbe82] text-[11px] font-semibold mb-2">
            <Film className="h-3.5 w-3.5" />
            <span>Apresentação & Avaliação</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Assista ao Vídeo e Deixe Sua Opinião
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Conheça o DualDev em poucos minutos e responda ao formulário rápido ao lado.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Coluna do Vídeo (Canva) */}
        <div className="lg:col-span-6 aero-card p-4 sm:p-5 bg-[#0f172a] border border-slate-800 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Film className="h-4 w-4 text-[#ffbe82]" />
              <span>Vídeo de Apresentação (Canva)</span>
            </div>
            <a
              href={CANVA_VIDEO_SHARE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-[#ffbe82] hover:underline"
            >
              <span>Abrir no Canva</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-slate-800 bg-[#070c14] shadow-md">
            <iframe
              src={CANVA_VIDEO_EMBED_URL}
              title="Vídeo de apresentação do DualDev Academy"
              className="absolute inset-0 w-full h-full border-0"
              allow="fullscreen"
              allowFullScreen
              loading="lazy"
            />
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Assista ao vídeo acima e conte pra gente o que achou respondendo à pesquisa rápida no formulário ao lado.
          </p>
        </div>

        {/* Coluna do Formulário Google Forms */}
        <div className="lg:col-span-6 aero-card p-4 sm:p-5 bg-[#0f172a] border border-[#6fb7db]/30 flex flex-col space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <MessageSquareHeart className="h-4 w-4 text-[#6fb7db]" />
              <span>Avaliação do Vídeo (Formulário)</span>
            </div>
            <a
              href={GOOGLE_FORM_EMBED_URL.replace('?embedded=true', '')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-[#9FD6F2] hover:underline"
            >
              <span>Abrir em nova guia</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="w-full rounded-xl overflow-hidden border border-slate-800 bg-white">
            <iframe
              src={GOOGLE_FORM_EMBED_URL}
              title="Formulário de Avaliação do Vídeo DualDev"
              width="640"
              height="421"
              frameBorder={0}
              marginHeight={0}
              marginWidth={0}
              className="w-full h-[421px] block border-0"
              loading="lazy"
            >
              Carregando…
            </iframe>
          </div>
        </div>
      </div>
    </section>
  );
};
