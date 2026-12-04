import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Code2,
  Copy,
  CornerDownLeft,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  AlertTriangle,
  X,
  Cpu,
} from 'lucide-react';
import { AiChatMessage, AiCodeContext, AiModelOption } from '../types';
import { FALLBACK_AI_MODELS, fetchAiModels, sendAiChat } from '../services/aiService';

interface AiAssistantPanelProps {
  context: AiCodeContext;
  onApplyCode: (newCode: string) => void;
  onClose: () => void;
}

const STORAGE_MODEL_KEY = 'dualdev_ai_selected_model';

function parseThinkAndBody(raw: string): { thinking: string | null; body: string } {
  const thinkMatch = raw.match(/<think>([\s\S]*?)<\/think>/i);
  if (!thinkMatch) {
    return { thinking: null, body: raw };
  }
  const thinking = thinkMatch[1].trim();
  const body = raw.replace(/<think>[\s\S]*?<\/think>/i, '').trim();
  return { thinking: thinking || null, body: body || raw };
}

type MessageSegment =
  | { type: 'text'; content: string }
  | { type: 'code'; lang: string; content: string };

function splitCodeSegments(text: string): MessageSegment[] {
  const segments: MessageSegment[] = [];
  const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        content: text.slice(lastIndex, match.index),
      });
    }
    segments.push({
      type: 'code',
      lang: match[1] || 'code',
      content: match[2].replace(/\n$/, ''),
    });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    segments.push({
      type: 'text',
      content: text.slice(lastIndex),
    });
  }

  return segments;
}

function renderInlineFormatting(line: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${partIdx++}`} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={`${keyPrefix}-c-${partIdx++}`}
          className="px-1.5 py-0.5 rounded bg-[#070d16] border border-slate-700/80 font-mono text-[11px] text-[#ffbe82]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }

  return nodes;
}

const FormattedTextBlock: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 text-xs leading-relaxed text-slate-200">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
          return (
            <h4 key={idx} className="text-xs font-bold text-[#9FD6F2] pt-1">
              {renderInlineFormatting(trimmed.replace(/^#{2,3}\s+/, ''), `h-${idx}`)}
            </h4>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-[#ffbe82] mt-0.5">•</span>
              <span>{renderInlineFormatting(trimmed.slice(2), `li-${idx}`)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineFormatting(line, `p-${idx}`)}</p>;
      })}
    </div>
  );
};

export const AiAssistantPanel: React.FC<AiAssistantPanelProps> = ({
  context,
  onApplyCode,
  onClose,
}) => {
  const [models, setModels] = useState<AiModelOption[]>(FALLBACK_AI_MODELS);
  const [selectedModel, setSelectedModel] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_MODEL_KEY) || FALLBACK_AI_MODELS[0].id;
    } catch {
      return FALLBACK_AI_MODELS[0].id;
    }
  });
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null);
  const [unavailableBackend, setUnavailableBackend] = useState(false);

  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    fetchAiModels().then((res) => {
      if (!active) return;
      setModels(res.models);
      setIsConfigured(res.configured);
      setUnavailableBackend(Boolean(res.unavailableBackend));
      setSelectedModel((prev) =>
        res.models.some((m) => m.id === prev) ? prev : res.defaultModel
      );
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleModelChange = (modelId: string) => {
    setSelectedModel(modelId);
    try {
      localStorage.setItem(STORAGE_MODEL_KEY, modelId);
    } catch {
      // ignora erro de storage
    }
  };

  const handleSendMessage = async (customPrompt?: string) => {
    const text = (customPrompt ?? input).trim();
    if (!text || isLoading) return;

    setErrorMsg(null);
    if (!customPrompt) setInput('');

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setIsLoading(true);

    try {
      const result = await sendAiChat({
        model: selectedModel,
        messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        context,
      });

      const assistantMsg: AiChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: result.reply,
        model: result.model,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erro inesperado ao consultar o assistente.';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyCode = (code: string, blockId: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(blockId);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const quickPrompts =
    context.mode === 'academia'
      ? [
          {
            label: 'Dar uma dica',
            prompt:
              'Me dê uma dica objetiva de como avançar neste exercício sem entregar a solução pronta logo de cara.',
          },
          {
            label: 'Explicar meu código',
            prompt:
              'Analise o código que escrevi até agora e explique se estou no caminho certo para cumprir o objetivo da lição.',
          },
          {
            label: context.errorOutput ? 'Corrigir erro' : 'Revisar erros',
            prompt: context.errorOutput
              ? 'Ocorreu este erro no terminal ao executar meu código. Me explique o motivo e como corrigir.'
              : 'Verifique se há algum erro de sintaxe ou lógica no meu código atual.',
          },
          {
            label: 'Exemplo completo',
            prompt: 'Mostre um exemplo funcional comentado para resolver esta atividade.',
          },
        ]
      : [
          {
            label: 'Explicar código',
            prompt: 'Explique passo a passo o que este código no Playground está fazendo.',
          },
          {
            label: context.errorOutput ? 'Corrigir erro' : 'Encontrar bugs',
            prompt: context.errorOutput
              ? 'Analise o erro exibido no console e me ajude a corrigir o código.'
              : 'Revise meu código e aponte possíveis melhorias ou bugs.',
          },
          {
            label: 'Melhorar e otimizar',
            prompt:
              'Sugira uma versão mais limpa, moderna e bem estruturada para este código.',
          },
          {
            label: 'Criar desafio extra',
            prompt: `Crie um exemplo prático interessante em ${context.language.toUpperCase()} para eu testar aqui no Playground.`,
          },
        ];

  const activeModelMeta = models.find((m) => m.id === selectedModel);

  return (
    <aside
      aria-label="Assistente de Código com IA"
      className="aero-card flex flex-col h-full overflow-hidden bg-[#0c1424] border border-[#9FD6F2]/30 shadow-xl"
    >
      {/* Cabeçalho */}
      <div className="border-b border-slate-800/90 bg-[#0e1626] px-3.5 py-2.5 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#ffbe82]/25 to-[#6fb7db]/25 border border-[#ffbe82]/40 text-[#ffbe82] shrink-0">
              <Bot className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-xs font-bold text-white truncate">
                  Assistente de Código
                </h2>
                <span className="px-1.5 py-0.5 rounded bg-[#9FD6F2]/10 border border-[#9FD6F2]/25 text-[10px] font-mono text-[#9FD6F2]">
                  {context.language.toUpperCase()}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 truncate">
                {context.mode === 'academia' && context.lessonTitle
                  ? `Atividade: ${context.lessonTitle}`
                  : 'Modo Playground Livre'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setErrorMsg(null);
                }}
                title="Limpar conversa"
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              title="Fechar assistente"
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Seletor de Modelo NVIDIA */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5 text-[#6fb7db] shrink-0" />
            <select
              value={selectedModel}
              onChange={(e) => handleModelChange(e.target.value)}
              aria-label="Selecionar modelo de IA"
              className="flex-1 min-w-0 bg-[#131d2e] border border-slate-700/80 hover:border-slate-600 text-slate-200 text-[11px] font-medium py-1.5 px-2.5 rounded-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#9FD6F2]/40"
            >
              {models.map((model) => {
                const tag =
                  model.category === 'codigo'
                    ? 'Código'
                    : model.category === 'raciocinio'
                      ? 'Raciocínio'
                      : 'Geral';
                return (
                  <option key={model.id} value={model.id} className="bg-[#0e1626]">
                    [{tag}] {model.label}
                  </option>
                );
              })}
            </select>
          </div>
          {activeModelMeta && (
            <p className="text-[10px] text-slate-400 pl-5 truncate">
              {activeModelMeta.description}
            </p>
          )}
        </div>
      </div>

      {/* Aviso de configuração no servidor (sem campo de key no front-end) */}
      {isConfigured === false && (
        <div className="mx-3 mt-3 p-2.5 rounded-lg bg-[#ffbe82]/10 border border-[#ffbe82]/35 text-[11px] text-[#ffbe82] flex items-start gap-2 shrink-0">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-1 text-slate-200">
            <p className="font-semibold text-[#ffbe82]">
              {unavailableBackend
                ? 'Servidor de IA não detectado neste endereço'
                : 'Chave NVIDIA_API_KEY não configurada no servidor'}
            </p>
            <p className="text-[10px] text-slate-300 leading-relaxed">
              {unavailableBackend
                ? 'O assistente requer o servidor Node/Express ativo (/api/ai/chat). Em hospedagens estáticas como GitHub Pages apenas a IDE local funciona.'
                : 'Por segurança, defina a variável de ambiente NVIDIA_API_KEY nas configurações de Secrets do servidor (ou no arquivo .env local) e reinicie o servidor.'}
            </p>
          </div>
        </div>
      )}

      {/* Histórico de Mensagens */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#09101a]">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col justify-center items-center text-center px-3 py-6 space-y-4">
            <div className="h-11 w-11 rounded-xl bg-[#131d2e] border border-[#9FD6F2]/30 flex items-center justify-center text-[#9FD6F2]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="space-y-1 max-w-xs">
              <p className="text-xs font-semibold text-white">
                Pronto para ajudar no seu código!
              </p>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                O assistente já lê o código atual do editor
                {context.mode === 'academia' ? ' e os objetivos da lição' : ''}. Escolha um
                atalho abaixo ou faça sua pergunta.
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-1.5 pt-1">
              {quickPrompts.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleSendMessage(item.prompt)}
                  disabled={isLoading}
                  className="px-2.5 py-1.5 rounded-md bg-[#131d2e] hover:bg-[#1a2840] border border-slate-700/80 hover:border-[#9FD6F2]/50 text-[11px] font-medium text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[88%] rounded-xl rounded-tr-xs bg-[#182942] border border-[#6fb7db]/30 px-3 py-2 text-xs text-slate-100 leading-relaxed whitespace-pre-wrap">
                      {msg.content}
                    </div>
                  </div>
                );
              }

              const { thinking, body } = parseThinkAndBody(msg.content);
              const segments = splitCodeSegments(body);

              return (
                <div key={msg.id} className="flex justify-start">
                  <div className="w-full max-w-[96%] rounded-xl rounded-tl-xs bg-[#0f1829] border border-slate-800 px-3 py-2.5 space-y-2.5">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 border-b border-slate-800/70 pb-1">
                      <span className="font-semibold text-[#9FD6F2] flex items-center gap-1">
                        <Bot className="h-3 w-3" />
                        Assistente DualDev
                      </span>
                      {msg.model && <span className="font-mono truncate max-w-[160px]">{msg.model.split('/').pop()}</span>}
                    </div>

                    {thinking && (
                      <details className="rounded-md bg-[#09101a] border border-slate-800/80 px-2.5 py-1.5 text-[11px] text-slate-400">
                        <summary className="cursor-pointer font-medium text-slate-300 select-none">
                          Ver raciocínio do modelo
                        </summary>
                        <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-[11px]">
                          {thinking}
                        </p>
                      </details>
                    )}

                    <div className="space-y-2.5">
                      {segments.map((seg, sIdx) => {
                        if (seg.type === 'text') {
                          return <FormattedTextBlock key={sIdx} content={seg.content} />;
                        }

                        const blockId = `${msg.id}-${sIdx}`;
                        return (
                          <div
                            key={sIdx}
                            className="rounded-lg border border-slate-700/80 bg-[#070c14] overflow-hidden"
                          >
                            <div className="flex items-center justify-between px-2.5 py-1 bg-[#111a2a] border-b border-slate-800 text-[10px] font-mono">
                              <span className="text-slate-300 uppercase">{seg.lang}</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleCopyCode(seg.content, blockId)}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                                >
                                  {copiedId === blockId ? (
                                    <>
                                      <Check className="h-3 w-3 text-[#86efac]" />
                                      <span className="text-[#86efac]">Copiado</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3 w-3" />
                                      <span>Copiar</span>
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onApplyCode(seg.content)}
                                  title="Substituir código do editor por este trecho"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#ffbe82]/15 border border-[#ffbe82]/40 text-[#ffbe82] hover:bg-[#ffbe82]/25 transition-colors cursor-pointer font-semibold"
                                >
                                  <Code2 className="h-3 w-3" />
                                  <span>Aplicar no Editor</span>
                                </button>
                              </div>
                            </div>
                            <pre className="p-2.5 overflow-x-auto text-[11px] font-mono text-slate-100 leading-relaxed">
                              <code>{seg.content}</code>
                            </pre>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-center gap-2 text-xs text-slate-400 px-2 py-1">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ffbe82]" />
                <span>Analisando seu código com {activeModelMeta?.label || 'IA'}...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Atalhos rápidos quando já há conversa */}
      {messages.length > 0 && (
        <div className="px-3 py-1.5 bg-[#0c1424] border-t border-slate-800/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {quickPrompts.slice(0, 3).map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleSendMessage(item.prompt)}
              disabled={isLoading}
              className="px-2 py-1 rounded bg-[#131d2e] hover:bg-[#1a2840] border border-slate-800 text-[10px] text-slate-300 hover:text-white whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {/* Erro */}
      {errorMsg && (
        <div className="mx-3 mb-2 p-2 rounded-md bg-rose-950/50 border border-rose-800/60 text-[11px] text-rose-200 flex items-start gap-2 shrink-0">
          <AlertTriangle className="h-3.5 w-3.5 text-rose-400 shrink-0 mt-0.5" />
          <span className="leading-snug">{errorMsg}</span>
        </div>
      )}

      {/* Caixa de Envio */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="p-2.5 border-t border-slate-800/90 bg-[#0e1626] shrink-0"
      >
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            rows={2}
            placeholder="Pergunte sobre lógica, erros ou peça ajuda no código..."
            className="flex-1 resize-none rounded-lg bg-[#09101a] border border-slate-700/80 focus:border-[#9FD6F2]/60 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 outline-none leading-relaxed"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            aria-label="Enviar pergunta ao assistente"
            className="aero-btn-primary px-3 py-2 h-[42px] text-xs disabled:opacity-40 cursor-pointer shrink-0"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </div>
        <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500 px-0.5">
          <span>Lê automaticamente o código do editor</span>
          <span className="inline-flex items-center gap-1">
            <CornerDownLeft className="h-2.5 w-2.5" /> Enter envia
          </span>
        </div>
      </form>
    </aside>
  );
};
