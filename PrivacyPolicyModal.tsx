import React from 'react';
import { ShieldCheck, X, Cookie, Lock, Eye, Database, ArrowLeft, FileCheck2, Mail } from 'lucide-react';
import { useDualDev } from '../context/DualDevContext';

export const PrivacyPolicyModal: React.FC = () => {
  const { isPrivacyOpen, setIsPrivacyOpen, setIsCookieModalOpen } = useDualDev();

  if (!isPrivacyOpen) return null;

  const handleOpenCookies = () => {
    setIsPrivacyOpen(false);
    setIsCookieModalOpen(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-policy-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-6"
    >
      <div className="aero-card relative flex flex-col w-full max-w-3xl max-h-[90vh] bg-[#0e1626] border border-[#6fb7db]/40 shadow-2xl overflow-hidden">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#0b101b]/90 px-5 py-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#ffbe82]/20 to-[#6fb7db]/20 border border-[#6fb7db]/40 text-[#9FD6F2]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 id="privacy-policy-title" className="text-base sm:text-lg font-bold text-white leading-tight">
                Política de Privacidade — DualDev Academy
              </h2>
              <p className="text-[11px] text-slate-400">
                Última atualização: 2 de dezembro de 2026 • Conformidade LGPD (Lei nº 13.709/2018)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsPrivacyOpen(false)}
            aria-label="Fechar Política de Privacidade"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Corpo rolável */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-5 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <p>
            Esta Política descreve como a plataforma educacional <strong className="text-white">DualDev Academy</strong> trata
            as informações dos estudantes e visitantes, em total conformidade com a{' '}
            <strong className="text-[#9FD6F2]">LGPD (Lei nº 13.709/2018)</strong>.
          </p>

          <section className="space-y-2 rounded-xl border border-slate-800 bg-[#0b101b]/70 p-4">
            <h3 className="text-sm font-bold text-[#ffbe82] flex items-center gap-2">
              <Database className="h-4 w-4" />
              <span>1. Dados coletados e armazenados</span>
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
              <li>
                <strong className="text-white">Credenciais de acesso local:</strong> nome, e-mail, trilha de interesse,
                perfil e idade (opcional, usada apenas para classificar a faixa etária) informados no portal de entrada.
              </li>
              <li>
                <strong className="text-white">Progresso na plataforma:</strong> lições concluídas nas 5 trilhas
                (Java, Python, JavaScript, HTML5 e CSS3), XP, nível, conquistas e rascunhos de código.
              </li>
              <li>
                <strong className="text-white">Cookies analíticos e de preferências opcionais:</strong> ativados apenas
                se você aceitar ou habilitar na opção de customização de cookies.
              </li>
            </ul>
            <p className="text-xs text-[#86efac] font-medium pt-1">
              Não coletamos dados sensíveis (como documentos oficiais, biometria ou dados bancários).
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-bold text-[#9FD6F2] flex items-center gap-2">
              <FileCheck2 className="h-4 w-4" />
              <span>2. Base legal (LGPD)</span>
            </h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong className="text-white">Consentimento (art. 7º, I):</strong> para o registro voluntário de
                credenciais de acesso e para uso de cookies opcionais (preferências e telemetria analítica).
              </li>
              <li>
                <strong className="text-white">Execução de funcionalidades e legítimo interesse (art. 7º, V e IX):</strong>{' '}
                para manter o editor funcionando, preservar o progresso das aulas e garantir a segurança da aplicação.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-bold text-[#9FD6F2] flex items-center gap-2">
              <Eye className="h-4 w-4" />
              <span>3. Armazenamento local e compartilhamento</span>
            </h3>
            <p>
              Todo o código escrito na Academia ou no Playground é executado <strong className="text-white">100% no seu próprio
              navegador</strong>, sem envio para servidores de terceiros. Seus dados e telemetria ficam salvos localmente no{' '}
              <code className="px-1.5 py-0.5 rounded bg-slate-800 text-[#ffbe82] font-mono text-[11px]">localStorage</code>{' '}
              do dispositivo. A página estática é servida via <strong className="text-white">GitHub Pages</strong> e utiliza
              serviços incorporados do <strong className="text-white">Canva</strong> (exibição do vídeo de apresentação) e do{' '}
              <strong className="text-white">Google Forms</strong> (formulário opcional de avaliação do vídeo).
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-bold text-[#9FD6F2]">4. Seus direitos (art. 18 da LGPD)</h3>
            <p>
              Você tem direito a acessar, exportar em formato JSON (pelo botão de Telemetria Local), corrigir, apagar
              definitivamente seus registros e progresso a qualquer momento (usando <em>"Reiniciar Progresso"</em> ou{' '}
              <em>"Limpar"</em>) e revogar o consentimento de cookies opcionais quando desejar.
            </p>
          </section>

          <section className="space-y-2 rounded-xl border border-slate-800 bg-[#0b101b]/70 p-4">
            <h3 className="text-sm font-bold text-[#ffbe82] flex items-center gap-2">
              <Cookie className="h-4 w-4" />
              <span>5. Cookies e categorias (o que é essencial e o que pode ser rejeitado)</span>
            </h3>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-[#86efac]">Essenciais (sempre ativos — não podem ser rejeitados):</strong>{' '}
                mantêm sua sessão liberada após informar as credenciais, salvam seu progresso (XP, aulas, rascunhos)
                e armazenam sua própria escolha sobre cookies.
              </li>
              <li>
                <strong className="text-white">Preferências e Personalização (opcionais — podem ser rejeitados):</strong>{' '}
                memorizam sua trilha ativa, última lição aberta e adaptam a experiência ao seu interesse inicial.
              </li>
              <li>
                <strong className="text-white">Analíticos / Telemetria Local (opcionais — podem ser rejeitados):</strong>{' '}
                registram localmente cliques, profundidade de rolagem, tempo por seção e resumo de faixas etárias.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-bold text-[#9FD6F2] flex items-center gap-2">
              <Lock className="h-4 w-4" />
              <span>6. Segurança</span>
            </h3>
            <p>
              Conexão criptografada via HTTPS no GitHub Pages, isolamento de execução no navegador e mascaramento
              automático de nome e e-mail nos registros de eventos da Telemetria Local.
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="text-sm font-bold text-[#9FD6F2] flex items-center gap-2">
              <Mail className="h-4 w-4" />
              <span>7. Contato do Encarregado (DPO)</span>
            </h3>
            <p>
              Equipe DualDev Academy —{' '}
              <span className="text-[#ffbe82] font-mono">privacidade@dualdev.academy</span>
            </p>
          </section>
        </div>

        {/* Rodapé com ações */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-[#0b101b]/90 px-5 py-3.5 shrink-0">
          <button
            type="button"
            onClick={handleOpenCookies}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#141f30] border border-[#ffbe82]/40 text-[#ffbe82] hover:bg-[#1a2840] text-xs font-semibold transition-colors cursor-pointer"
          >
            <Cookie className="h-3.5 w-3.5" />
            <span>Customizar Cookies</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPrivacyOpen(false)}
            className="aero-btn-primary px-4 py-2 text-xs font-bold shadow-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
            <span>Voltar para a plataforma</span>
          </button>
        </div>
      </div>
    </div>
  );
};
