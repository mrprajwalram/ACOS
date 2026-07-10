import { APICallError } from '@ai-sdk/provider';
import type {
  LanguageModelV1,
  LanguageModelV1CallOptions,
  LanguageModelV1FinishReason,
  LanguageModelV1FunctionToolCall,
  LanguageModelV1Message,
  LanguageModelV1Prompt,
  LanguageModelV1StreamPart,
} from '@ai-sdk/provider';

/**
 * Minimal hand-rolled `LanguageModelV1` that talks to Bedrock's Converse API
 * directly over `fetch` using a Bedrock API key (bearer token).
 *
 * Why this exists: the installed `@ai-sdk/amazon-bedrock@1.1.6` (pinned to match
 * this project's `ai@^4.0.0` generation) only resolves classic AWS SigV4
 * credentials (`accessKeyId`/`secretAccessKey`, via `AWS_ACCESS_KEY_ID`/
 * `AWS_SECRET_ACCESS_KEY`) — confirmed by reading its bundled source, which has
 * no bearer-token code path at all. Bearer-token support was only added
 * upstream in the `@ai-sdk/amazon-bedrock` v5 line, which requires `ai@^5` and
 * would be a breaking upgrade across the whole AI wrapper. This provider closes
 * the gap without that upgrade.
 *
 * Scope is deliberately narrow: `generateStructuredOutput` (./index.ts) only
 * ever calls `generateObject` in 'object-tool' mode with a single-turn
 * system+user prompt, non-streaming. That's the only path implemented with
 * full fidelity. Multi-turn assistant/tool-result messages are supported for
 * correctness (Converse requires them for well-formed conversations) but are
 * never exercised by this codebase today.
 */

type ConverseContentBlock = Record<string, unknown>;
type ConverseMessage = { role: 'user' | 'assistant'; content: ConverseContentBlock[] };

function mapFinishReason(stopReason: string | undefined): LanguageModelV1FinishReason {
  switch (stopReason) {
    case 'tool_use':
      return 'tool-calls';
    case 'end_turn':
    case 'stop_sequence':
      return 'stop';
    case 'max_tokens':
      return 'length';
    case 'content_filtered':
      return 'content-filter';
    default:
      return 'unknown';
  }
}

function toConverseRequest(prompt: LanguageModelV1Prompt): {
  system: Array<{ text: string }>;
  messages: ConverseMessage[];
} {
  const system: Array<{ text: string }> = [];
  const messages: ConverseMessage[] = [];

  for (const message of prompt as LanguageModelV1Message[]) {
    if (message.role === 'system') {
      system.push({ text: message.content });
      continue;
    }

    if (message.role === 'user') {
      const content: ConverseContentBlock[] = message.content.map((part) => {
        if (part.type === 'text') return { text: part.text };
        throw new Error(`bedrock-bearer-provider: unsupported user content part type "${part.type}"`);
      });
      messages.push({ role: 'user', content });
      continue;
    }

    if (message.role === 'assistant') {
      const content: ConverseContentBlock[] = message.content.map((part) => {
        if (part.type === 'text') return { text: part.text };
        if (part.type === 'tool-call') {
          return { toolUse: { toolUseId: part.toolCallId, name: part.toolName, input: part.args } };
        }
        throw new Error(`bedrock-bearer-provider: unsupported assistant content part type "${part.type}"`);
      });
      messages.push({ role: 'assistant', content });
      continue;
    }

    if (message.role === 'tool') {
      // Bedrock Converse expects tool results back in a 'user' turn.
      const content: ConverseContentBlock[] = message.content.map((part) => ({
        toolResult: {
          toolUseId: part.toolCallId,
          content: [{ json: part.result }],
          ...(part.isError ? { status: 'error' } : {}),
        },
      }));
      messages.push({ role: 'user', content });
      continue;
    }
  }

  return { system, messages };
}

async function callConverse(
  endpoint: string,
  bearerToken: string,
  requestBody: Record<string, unknown>,
): Promise<{ data: Record<string, unknown>; response: Response }> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${bearerToken}` },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const responseBody = await response.text().catch(() => '');
    throw new APICallError({
      message: `Bedrock Converse API error: ${response.status} ${response.statusText} — ${responseBody}`,
      url: endpoint,
      requestBodyValues: requestBody,
      statusCode: response.status,
      responseBody,
      isRetryable: response.status === 429 || response.status >= 500,
    });
  }

  const data = (await response.json()) as Record<string, unknown>;
  return { data, response };
}

export type BedrockBearerModelOptions = {
  modelId: string;
  region: string;
  bearerToken: string;
};

export function createBedrockBearerModel({ modelId, region, bearerToken }: BedrockBearerModelOptions): LanguageModelV1 {
  const endpoint = `https://bedrock-runtime.${region}.amazonaws.com/model/${encodeURIComponent(modelId)}/converse`;

  async function doGenerate(options: LanguageModelV1CallOptions) {
    if (options.mode.type !== 'object-tool') {
      throw new Error(
        `bedrock-bearer-provider only implements 'object-tool' mode (used by generateObject); got "${options.mode.type}"`,
      );
    }
    const tool = options.mode.tool;
    const { system, messages } = toConverseRequest(options.prompt);

    const requestBody: Record<string, unknown> = {
      ...(system.length > 0 ? { system } : {}),
      messages,
      // `temperature` is never forwarded: this model rejects the field outright
      // ("`temperature` is deprecated for this model") regardless of value, and
      // `ai@^4`'s `generateObject` always populates `options.temperature` with a
      // hardcoded `0` fallback when the caller omits it (see `prepareCallSettings`
      // in ai/dist/index.js — explicitly marked `// TODO v5 remove default 0 for
      // temperature` in the SDK itself), so there's no caller-side way to avoid it.
      inferenceConfig: {
        ...(options.maxTokens !== undefined ? { maxTokens: options.maxTokens } : {}),
        ...(options.topP !== undefined ? { topP: options.topP } : {}),
        ...(options.stopSequences !== undefined ? { stopSequences: options.stopSequences } : {}),
      },
      toolConfig: {
        tools: [
          {
            toolSpec: {
              name: tool.name,
              description: tool.description ?? 'Respond with a JSON object.',
              inputSchema: { json: tool.parameters },
            },
          },
        ],
        toolChoice: { tool: { name: tool.name } },
      },
    };

    const { data } = await callConverse(endpoint, bearerToken, requestBody);

    const outputMessage = data.output as { message?: { content?: ConverseContentBlock[] } } | undefined;
    const contentBlocks = outputMessage?.message?.content ?? [];

    const toolUseBlock = contentBlocks.find(
      (block): block is { toolUse: { toolUseId: string; name: string; input: unknown } } => 'toolUse' in block,
    );
    const textBlock = contentBlocks.find((block): block is { text: string } => 'text' in block);

    const toolCalls: LanguageModelV1FunctionToolCall[] | undefined = toolUseBlock
      ? [
          {
            toolCallType: 'function',
            toolCallId: toolUseBlock.toolUse.toolUseId,
            toolName: toolUseBlock.toolUse.name,
            args: JSON.stringify(toolUseBlock.toolUse.input),
          },
        ]
      : undefined;

    const usage = (data.usage ?? {}) as { inputTokens?: number; outputTokens?: number };

    return {
      ...(textBlock ? { text: textBlock.text } : {}),
      ...(toolCalls ? { toolCalls } : {}),
      finishReason: mapFinishReason(data.stopReason as string | undefined),
      usage: { promptTokens: usage.inputTokens ?? 0, completionTokens: usage.outputTokens ?? 0 },
      rawCall: { rawPrompt: options.prompt, rawSettings: requestBody },
      rawResponse: { body: data },
    };
  }

  async function doStream(options: LanguageModelV1CallOptions) {
    // Nothing in this codebase calls `streamObject` — this wraps the
    // non-streaming call as a single-chunk stream purely to satisfy the
    // `LanguageModelV1` contract in full.
    const result = await doGenerate(options);

    const stream = new ReadableStream<LanguageModelV1StreamPart>({
      start(controller) {
        if (result.text) {
          controller.enqueue({ type: 'text-delta', textDelta: result.text });
        }
        for (const toolCall of result.toolCalls ?? []) {
          controller.enqueue({ type: 'tool-call', ...toolCall });
        }
        controller.enqueue({ type: 'finish', finishReason: result.finishReason, usage: result.usage });
        controller.close();
      },
    });

    // Note: `doStream`'s `rawResponse` shape (`{ headers? }`) differs from
    // `doGenerate`'s (`{ headers?, body? }`) — intentionally not forwarded here.
    return { stream, rawCall: result.rawCall };
  }

  return {
    specificationVersion: 'v1',
    provider: 'bedrock-bearer',
    modelId,
    defaultObjectGenerationMode: 'tool',
    doGenerate,
    doStream,
  };
}
