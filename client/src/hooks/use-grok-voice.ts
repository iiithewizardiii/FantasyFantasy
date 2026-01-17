import { useState, useRef, useCallback, useEffect } from 'react';

export type GrokVoiceState = 'disconnected' | 'connecting' | 'connected' | 'listening' | 'speaking' | 'error';

interface GrokSessionConfig {
  type: string;
  session: {
    instructions: string;
    voice: string;
    temperature: number;
    tools?: any[];
    input_audio_format: string;
    output_audio_format: string;
    turn_detection: {
      type: string;
      threshold: number;
      prefix_padding_ms: number;
      silence_duration_ms: number;
    };
  };
}

interface UseGrokVoiceOptions {
  characterId: number;
  onTranscript?: (text: string, isFinal: boolean) => void;
  onAudioResponse?: (text: string) => void;
  onStateChange?: (state: GrokVoiceState) => void;
  onError?: (error: string) => void;
}

export function useGrokVoice(options: UseGrokVoiceOptions) {
  const { characterId, onTranscript, onAudioResponse, onStateChange, onError } = options;
  
  const [state, setState] = useState<GrokVoiceState>('disconnected');
  const [isConnected, setIsConnected] = useState(false);
  
  const wsRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const audioQueueRef = useRef<Float32Array[]>([]);
  const isPlayingRef = useRef(false);
  
  const updateState = useCallback((newState: GrokVoiceState) => {
    setState(newState);
    onStateChange?.(newState);
  }, [onStateChange]);

  const playAudioQueue = useCallback(async () => {
    if (isPlayingRef.current || audioQueueRef.current.length === 0) return;
    
    isPlayingRef.current = true;
    updateState('speaking');
    
    while (audioQueueRef.current.length > 0) {
      const chunk = audioQueueRef.current.shift();
      if (!chunk || !audioContextRef.current) continue;
      
      const buffer = audioContextRef.current.createBuffer(1, chunk.length, 24000);
      buffer.copyToChannel(chunk, 0);
      
      const source = audioContextRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContextRef.current.destination);
      
      await new Promise<void>((resolve) => {
        source.onended = () => resolve();
        source.start();
      });
    }
    
    isPlayingRef.current = false;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      updateState('listening');
    }
  }, [updateState]);

  const handleWebSocketMessage = useCallback((event: MessageEvent) => {
    try {
      const data = JSON.parse(event.data);
      
      switch (data.type) {
        case 'session.created':
          console.log('[Grok Voice] Session created');
          break;
          
        case 'session.updated':
          console.log('[Grok Voice] Session updated');
          updateState('listening');
          break;
          
        case 'input_audio_buffer.speech_started':
          console.log('[Grok Voice] User started speaking');
          break;
          
        case 'input_audio_buffer.speech_stopped':
          console.log('[Grok Voice] User stopped speaking');
          break;
          
        case 'conversation.item.input_audio_transcription.completed':
          if (data.transcript) {
            onTranscript?.(data.transcript, true);
          }
          break;
          
        case 'response.audio_transcript.delta':
          if (data.delta) {
            onAudioResponse?.(data.delta);
          }
          break;
          
        case 'response.audio_transcript.done':
          console.log('[Grok Voice] Audio transcript complete');
          break;
          
        case 'response.audio.delta':
          if (data.delta) {
            const binaryString = atob(data.delta);
            const bytes = new Uint8Array(binaryString.length);
            for (let i = 0; i < binaryString.length; i++) {
              bytes[i] = binaryString.charCodeAt(i);
            }
            const int16 = new Int16Array(bytes.buffer);
            const float32 = new Float32Array(int16.length);
            for (let i = 0; i < int16.length; i++) {
              float32[i] = int16[i] / 32768;
            }
            audioQueueRef.current.push(float32);
            playAudioQueue();
          }
          break;
          
        case 'response.done':
          console.log('[Grok Voice] Response complete');
          break;
          
        case 'error':
          console.error('[Grok Voice] Error:', data.error);
          onError?.(data.error?.message || 'Unknown error');
          updateState('error');
          break;
      }
    } catch (err) {
      console.error('[Grok Voice] Failed to parse message:', err);
    }
  }, [onTranscript, onAudioResponse, onError, updateState, playAudioQueue]);

  const startMicrophone = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { 
          sampleRate: 24000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true
        } 
      });
      
      mediaStreamRef.current = stream;
      
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext({ sampleRate: 24000 });
      }
      
      const source = audioContextRef.current.createMediaStreamSource(stream);
      const processor = audioContextRef.current.createScriptProcessor(4096, 1, 1);
      
      processor.onaudioprocess = (e) => {
        if (wsRef.current?.readyState !== WebSocket.OPEN) return;
        
        const inputData = e.inputBuffer.getChannelData(0);
        const int16 = new Int16Array(inputData.length);
        for (let i = 0; i < inputData.length; i++) {
          int16[i] = Math.max(-32768, Math.min(32767, inputData[i] * 32768));
        }
        
        const base64 = btoa(String.fromCharCode(...new Uint8Array(int16.buffer)));
        
        wsRef.current.send(JSON.stringify({
          type: 'input_audio_buffer.append',
          audio: base64
        }));
      };
      
      source.connect(processor);
      processor.connect(audioContextRef.current.destination);
      processorRef.current = processor;
      
    } catch (err) {
      console.error('[Grok Voice] Failed to start microphone:', err);
      onError?.('Failed to access microphone');
      throw err;
    }
  }, [onError]);

  const stopMicrophone = useCallback(() => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  const connect = useCallback(async () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      console.log('[Grok Voice] Already connected');
      return;
    }
    
    updateState('connecting');
    
    try {
      const tokenResponse = await fetch('/api/voice/grok/token', {
        method: 'POST',
        credentials: 'include'
      });
      
      if (!tokenResponse.ok) {
        throw new Error('Failed to get voice session token');
      }
      
      const { token } = await tokenResponse.json();
      
      const configResponse = await fetch(`/api/voice/grok/session-config/${characterId}`, {
        method: 'POST',
        credentials: 'include'
      });
      
      if (!configResponse.ok) {
        throw new Error('Failed to get session configuration');
      }
      
      const { sessionConfig } = await configResponse.json() as { sessionConfig: GrokSessionConfig };
      
      const ws = new WebSocket(`wss://api.x.ai/v1/realtime?model=grok-2-public`, [
        'realtime',
        `openai-insecure-api-key.${token}`
      ]);
      
      ws.onopen = async () => {
        console.log('[Grok Voice] WebSocket connected');
        setIsConnected(true);
        
        ws.send(JSON.stringify(sessionConfig));
        
        await startMicrophone();
        updateState('connected');
      };
      
      ws.onmessage = handleWebSocketMessage;
      
      ws.onerror = (event) => {
        console.error('[Grok Voice] WebSocket error:', event);
        onError?.('Voice connection error');
        updateState('error');
      };
      
      ws.onclose = (event) => {
        console.log('[Grok Voice] WebSocket closed:', event.code, event.reason);
        setIsConnected(false);
        stopMicrophone();
        updateState('disconnected');
      };
      
      wsRef.current = ws;
      
    } catch (err) {
      console.error('[Grok Voice] Connection failed:', err);
      onError?.(err instanceof Error ? err.message : 'Connection failed');
      updateState('error');
    }
  }, [characterId, updateState, onError, startMicrophone, stopMicrophone, handleWebSocketMessage]);

  const disconnect = useCallback(() => {
    stopMicrophone();
    
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    
    audioQueueRef.current = [];
    isPlayingRef.current = false;
    setIsConnected(false);
    updateState('disconnected');
  }, [stopMicrophone, updateState]);

  const sendTextMessage = useCallback((text: string) => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) {
      console.error('[Grok Voice] Cannot send message - not connected');
      return;
    }
    
    wsRef.current.send(JSON.stringify({
      type: 'conversation.item.create',
      item: {
        type: 'message',
        role: 'user',
        content: [{
          type: 'input_text',
          text
        }]
      }
    }));
    
    wsRef.current.send(JSON.stringify({
      type: 'response.create'
    }));
  }, []);

  useEffect(() => {
    return () => {
      disconnect();
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
    };
  }, [disconnect]);

  return {
    state,
    isConnected,
    connect,
    disconnect,
    sendTextMessage
  };
}
