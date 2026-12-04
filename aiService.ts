import { AiCodeContext, AiModelOption } from '../types';

export const FALLBACK_AI_MODELS: AiModelOption[] = [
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
];

export interface AiModelsResponse {
  configured: boolean;
  unavailableBackend?: boolean;
  defaultModel: string;
  models: AiModelOption[];
}

export async function fetchAiModels(): Promise<AiModelsResponse> {
  try {
    const response = await fetch('/api/ai/models', {
      headers: { Accept: 'application/json' },
    });

    const contentType = response.headers.get('content-type') || '';
    if (!response.ok || !contentType.includes('application/json')) {
      return {
        configured: false,
        unavailableBackend: true,
        defaultModel: FALLBACK_AI_MODELS[0].id,
        models: FALLBACK_AI_MODELS,
      };
    }

    const data = (await response.json()) as {
      configured?: boolean;
      defaultModel?: string;
      models?: AiModelOption[];
    };

    const models =
      Array.isArray(data.models) && data.models.length > 0 ? data.models : FALLBACK_AI_MODELS;

    return {
      configured: Boolean(data.configured),
      unavailableBackend: false,
      defaultModel: data.defaultModel || models[0].id,
      models,
    };
  } catch {
    return {
      configured: false,
      unavailableBackend: true,
      defaultModel: FALLBACK_AI_MODELS[0].id,
      models: FALLBACK_AI_MODELS,
    };
  }
}

export async function sendAiChat(params: {
  model: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  context: AiCodeContext;
}): Promise<{ reply: string; model: string }> {
  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(params),
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      'O servidor de IA (/api/ai/chat) não está ativo neste ambiente estático. Execute o projeto via servidor Node/Express.'
    );
  }

  const data = (await response.json()) as {
    reply?: string;
    model?: string;
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.error || 'Não foi possível obter resposta do modelo de IA.');
  }

  if (!data.reply) {
    throw new Error('O modelo retornou uma resposta vazia.');
  }

  return {
    reply: data.reply,
    model: data.model || params.model,
  };
}
