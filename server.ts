import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';

dotenv.config();

interface AiModelOption {
  id: string;
  label: string;
  category: 'codigo' | 'raciocinio' | 'geral';
  description: string;
}

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

interface CodeContextInput {
  mode?: 'academia' | 'playground';
  language?: string;
  code?: string;
  errorOutput?: string;
  lessonTitle?: string;
  lessonDescription?: string;
  lessonInstructions?: string;
}

const NVIDIA_BASE_URL = 'https://integrate.api.nvidia.com/v1';

const CURATED_MODELS: AiModelOption[] = [
  {
    id: 'qwen/qwen2.5-coder-32b-instruct',
    label: 'Qwen 2.5 Coder 32B',
    category: 'codigo',
    description: 'Especialista em geração, refatoração e depuração de código',
  },
  {
    id: 'meta/llama-3.3-70b-instruct',
    label: 'Llama 3.3 70B Instruct',
    category: 'geral',
    description: 'Explicações didáticas claras e versáteis em várias linguagens',
  },
  {
    id: 'deepseek-ai/deepseek-r1-distill-qwen-32b',
    label: 'DeepSeek R1 Distill 32B',
    category: 'raciocinio',
    description: 'Raciocínio passo a passo para lógica complexa e algoritmos',
  },
  {
    id: 'mistralai/codestral-22b-instruct-v0.1',
    label: 'Codestral 22B',
    category: 'codigo',
    description: 'Respostas rápidas para sintaxe, HTML/CSS, Python e Java',
  },
  {
    id: 'nvidia/llama-3.1-nemotron-70b-instruct',
    label: 'NVIDIA Nemotron 70B',
    category: 'geral',
    description: 'Modelo otimizado pela NVIDIA para assistência técnica precisa',
  },
  {
    id: 'meta/llama-3.1-8b-instruct',
    label: 'Llama 3.1 8B (Ultra Rápido)',
    category: 'geral',
    description: 'Baixa latência para dúvidas rápidas de sintaxe',
  },
];

const DEFAULT_MODEL_ID = CURATED_MODELS[0].id;
const ALLOWED_ROLES = new Set(['user', 'assistant']);
const MODEL_ID_REGEX = /^[a-zA-Z0-9._:/-]{2,120}$/;

let cachedModels: { expiresAt: number; models: AiModelOption[] } | null = null;

function getNvidiaApiKey(): string {
  if (!process.env.NVIDIA_API_KEY) {
    const envPath = path.resolve('.env');
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath });
    }
  }
  return (process.env.NVIDIA_API_KEY || '').trim();
}

function classifyModel(id: string): AiModelOption {
  const curated = CURATED_MODELS.find((m) => m.id === id);
  if (curated) return curated;

  const lower = id.toLowerCase();
  const isCoder =
    lower.includes('coder') ||
    lower.includes('codestral') ||
    lower.includes('codegemma') ||
    lower.includes('starcoder');
  const isReasoning =
    lower.includes('deepseek-r') ||
    lower.includes('qwq') ||
    lower.includes('reasoning') ||
    lower.includes('think');

  const shortName = id.includes('/') ? id.split('/').slice(1).join('/') : id;
  return {
    id,
    label: shortName,
    category: isCoder ? 'codigo' : isReasoning ? 'raciocinio' : 'geral',
    description: `Modelo disponível na sua conta NVIDIA (${id.split('/')[0] || 'NIM'})`,
  };
}

function isUsefulChatOrCodeModel(id: string): boolean {
  const lower = id.toLowerCase();
  if (
    lower.includes('embed') ||
    lower.includes('rerank') ||
    lower.includes('guard') ||
    lower.includes('safety') ||
    lower.includes('parse') ||
    lower.includes('ocr') ||
    lower.includes('vila') ||
    lower.includes('kosmos') ||
    lower.includes('neva') ||
    lower.includes('clip') ||
    lower.includes('whisper') ||
    lower.includes('riva') ||
    lower.includes('sdxl') ||
    lower.includes('flux') ||
    lower.includes('stable-diffusion')
  ) {
    return false;
  }
  return true;
}

function buildSystemPrompt(context?: CodeContextInput): string {
  const modeLabel =
    context?.mode === 'academia'
      ? 'Trilha / Exercício Guiado da Academia'
      : 'Playground Livre';
  const language = (context?.language || 'programação').toString().slice(0, 40).toUpperCase();

  const parts: string[] = [
    'Você é o Assistente de Código da DualDev Academy, um tutor de programação paciente, claro e didático.',
    'Responda sempre em Português do Brasil (a menos que o aluno peça outro idioma).',
    `Contexto atual: ${modeLabel} | Linguagem: ${language}.`,
    'Diretrizes:',
    '- Explique conceitos de forma direta, organizada e amigável para iniciantes e intermediários.',
    '- Ao mostrar trechos de código, use blocos Markdown com a linguagem especificada (ex: ```python ... ```).',
    '- Quando houver um erro no terminal, identifique a causa exata e explique como corrigir.',
  ];

  if (context?.mode === 'academia') {
    parts.push(
      '- Como o aluno está em um exercício guiado, priorize orientar o raciocínio e apontar o que falta antes de entregar o código completo pronto (a menos que o aluno peça explicitamente um exemplo completo).'
    );
    if (context.lessonTitle) {
      parts.push(`Lição atual: ${String(context.lessonTitle).slice(0, 180)}`);
    }
    if (context.lessonDescription) {
      parts.push(`Resumo da lição: ${String(context.lessonDescription).slice(0, 400)}`);
    }
    if (context.lessonInstructions) {
      parts.push(`Objetivo do exercício: ${String(context.lessonInstructions).slice(0, 600)}`);
    }
  } else {
    parts.push(
      '- No Playground Livre, ajude o aluno a criar ideias, corrigir bugs, melhorar boas práticas e gerar snippets funcionais prontos para testar.'
    );
  }

  if (context?.code && String(context.code).trim()) {
    parts.push(
      `Código atual no editor do aluno:\n\`\`\`${language.toLowerCase()}\n${String(context.code).slice(0, 8000)}\n\`\`\``
    );
  }

  if (context?.errorOutput && String(context.errorOutput).trim()) {
    parts.push(
      `Último erro / saída do terminal:\n\`\`\`\n${String(context.errorOutput).slice(0, 2000)}\n\`\`\``
    );
  }

  return parts.join('\n\n');
}

async function fetchNvidiaModels(apiKey: string): Promise<AiModelOption[]> {
  if (cachedModels && cachedModels.expiresAt > Date.now()) {
    return cachedModels.models;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${NVIDIA_BASE_URL}/models`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      return CURATED_MODELS;
    }

    const payload = (await response.json()) as { data?: Array<{ id?: string }> };
    const remoteIds = Array.isArray(payload?.data)
      ? payload.data
          .map((item) => (typeof item?.id === 'string' ? item.id.trim() : ''))
          .filter((id) => id.length > 0 && MODEL_ID_REGEX.test(id) && isUsefulChatOrCodeModel(id))
      : [];

    if (remoteIds.length === 0) {
      return CURATED_MODELS;
    }

    const remoteSet = new Set(remoteIds);
    const merged: AiModelOption[] = [];

    // Mantém modelos recomendados no topo (apenas os disponíveis ou todos curados se a API listar parcialmente)
    for (const curated of CURATED_MODELS) {
      if (remoteSet.has(curated.id)) {
        merged.push(curated);
        remoteSet.delete(curated.id);
      }
    }

    // Adiciona demais modelos de código/raciocínio/chat retornados pela conta NVIDIA
    const extras = Array.from(remoteSet)
      .sort((a, b) => a.localeCompare(b))
      .slice(0, 60)
      .map(classifyModel);

    const finalModels = merged.length > 0 ? [...merged, ...extras] : [...CURATED_MODELS, ...extras];
    cachedModels = {
      expiresAt: Date.now() + 10 * 60 * 1000,
      models: finalModels,
    };
    return finalModels;
  } catch {
    return CURATED_MODELS;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '100kb' }));

  app.get('/api/ai/status', (_req: Request, res: Response) => {
    const configured = Boolean(getNvidiaApiKey());
    res.json({
      configured,
      defaultModel: DEFAULT_MODEL_ID,
    });
  });

  app.get('/api/ai/models', async (_req: Request, res: Response) => {
    const apiKey = getNvidiaApiKey();
    if (!apiKey) {
      res.json({
        configured: false,
        defaultModel: DEFAULT_MODEL_ID,
        models: CURATED_MODELS,
      });
      return;
    }

    const models = await fetchNvidiaModels(apiKey);
    res.json({
      configured: true,
      defaultModel: models[0]?.id || DEFAULT_MODEL_ID,
      models,
    });
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const apiKey = getNvidiaApiKey();
    if (!apiKey) {
      res.status(503).json({
        error: 'Assistente não configurado no servidor. Defina a variável NVIDIA_API_KEY nas configurações de ambiente.',
      });
      return;
    }

    const body = req.body as {
      model?: unknown;
      messages?: unknown;
      context?: unknown;
    };

    const requestedModel =
      typeof body?.model === 'string' && MODEL_ID_REGEX.test(body.model.trim())
        ? body.model.trim()
        : DEFAULT_MODEL_ID;

    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'Envie ao menos uma mensagem para o assistente.' });
      return;
    }

    const sanitizedMessages: ChatMessageInput[] = [];
    for (const item of body.messages.slice(-16)) {
      if (
        item &&
        typeof item === 'object' &&
        'role' in item &&
        'content' in item &&
        typeof item.role === 'string' &&
        ALLOWED_ROLES.has(item.role) &&
        typeof item.content === 'string'
      ) {
        const trimmed = item.content.trim();
        if (trimmed.length > 0) {
          sanitizedMessages.push({
            role: item.role as 'user' | 'assistant',
            content: trimmed.slice(0, 8000),
          });
        }
      }
    }

    if (sanitizedMessages.length === 0) {
      res.status(400).json({ error: 'Nenhuma mensagem válida foi enviada.' });
      return;
    }

    const rawContext =
      body.context && typeof body.context === 'object'
        ? (body.context as CodeContextInput)
        : undefined;

    const systemPrompt = buildSystemPrompt(rawContext);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000);

    try {
      const nvidiaResponse = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          model: requestedModel,
          messages: [{ role: 'system', content: systemPrompt }, ...sanitizedMessages],
          temperature: 0.35,
          top_p: 0.85,
          max_tokens: 1500,
          stream: false,
        }),
        signal: controller.signal,
      });

      const data = (await nvidiaResponse.json().catch(() => null)) as {
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { total_tokens?: number };
        error?: { message?: string };
        detail?: string;
      } | null;

      if (!nvidiaResponse.ok) {
        const upstreamError =
          data?.error?.message ||
          data?.detail ||
          `Erro na API NVIDIA (HTTP ${nvidiaResponse.status}).`;

        if (nvidiaResponse.status === 401 || nvidiaResponse.status === 403) {
          res.status(502).json({
            error: 'Chave NVIDIA_API_KEY inválida ou sem permissão para este modelo.',
          });
          return;
        }

        if (nvidiaResponse.status === 404) {
          res.status(400).json({
            error: `O modelo "${requestedModel}" não está disponível na API NVIDIA no momento. Escolha outro modelo no seletor.`,
          });
          return;
        }

        res.status(502).json({ error: upstreamError });
        return;
      }

      const reply = data?.choices?.[0]?.message?.content?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'O modelo não retornou resposta textual. Tente novamente ou alterne de modelo.',
        });
        return;
      }

      res.json({
        reply,
        model: requestedModel,
        totalTokens: data?.usage?.total_tokens ?? null,
      });
    } catch (err) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      res.status(isAbort ? 504 : 502).json({
        error: isAbort
          ? 'Tempo limite excedido ao aguardar o modelo. Tente um modelo mais rápido (ex: Llama 3.1 8B ou Codestral 22B).'
          : 'Falha ao conectar com os servidores da NVIDIA. Verifique a conexão e tente novamente.',
      });
    } finally {
      clearTimeout(timeoutId);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve('dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      if (fs.existsSync(indexHtmlPath)) {
        res.sendFile(indexHtmlPath);
        return;
      }
      res.status(404).send('Build não encontrado. Execute npm run build.');
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`DualDev server running on http://0.0.0.0:${port}`);
  });
}

startServer();
