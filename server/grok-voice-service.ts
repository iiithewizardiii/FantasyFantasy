import OpenAI from "openai";

const xai = new OpenAI({ 
  baseURL: "https://api.x.ai/v1", 
  apiKey: process.env.XAI_API_KEY 
});

export const GROK_VOICES = ['sage', 'ember', 'juniper', 'fern', 'vale'] as const;
export type GrokVoice = typeof GROK_VOICES[number];

export interface GrokSessionConfig {
  systemPrompt: string;
  voice: GrokVoice;
  enableWebSearch: boolean;
  enableXSearch: boolean;
  temperature?: number;
}

export interface GrokEphemeralToken {
  token: string;
  expiresAt: number;
}

export async function createGrokEphemeralToken(): Promise<GrokEphemeralToken> {
  const response = await fetch('https://api.x.ai/v1/realtime/client_secrets', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.XAI_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({})
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to create ephemeral token: ${error}`);
  }

  const data = await response.json();
  return {
    token: data.client_secret?.value || data.token,
    expiresAt: Date.now() + (data.client_secret?.expires_in || 60) * 1000
  };
}

export function buildGrokSessionConfig(config: GrokSessionConfig) {
  const tools: any[] = [];
  
  if (config.enableWebSearch) {
    tools.push({ type: 'web_search' });
  }
  
  if (config.enableXSearch) {
    tools.push({ type: 'x_search' });
  }

  return {
    type: 'session.update',
    session: {
      instructions: config.systemPrompt,
      voice: config.voice,
      temperature: config.temperature || 0.8,
      tools: tools.length > 0 ? tools : undefined,
      input_audio_format: 'pcm16',
      output_audio_format: 'pcm16',
      turn_detection: {
        type: 'server_vad',
        threshold: 0.5,
        prefix_padding_ms: 300,
        silence_duration_ms: 500
      }
    }
  };
}

export { xai };
