/**
 * GeminiLiveAudioEngine - Bidirectional real-time audio-to-text engine using
 * Google's Gemini 2.0 Multimodal Live API (BidiGenerateContent WebSocket).
 *
 * Streams raw PCM audio directly to Gemini 2.0, skipping separate STT conversion
 * for sub-250ms end-to-end voice-to-answer responses.
 */

import { EventEmitter } from 'events';
import WebSocket from 'ws';

export interface GeminiLiveOptions {
    apiKey: string;
    model?: string;
    systemPrompt?: string;
    sampleRate?: number;
}

export class GeminiLiveAudioEngine extends EventEmitter {
    private apiKey: string;
    private model: string;
    private systemPrompt: string;
    private ws: WebSocket | null = null;
    private isActive = false;
    private isReady = false;
    private currentTurnText = '';
    private inputSampleRate = 48000;
    private reconnectTimer: NodeJS.Timeout | null = null;
    private reconnectAttempts = 0;
    private maxReconnectAttempts = 5;

    constructor(options: GeminiLiveOptions) {
        super();
        this.apiKey = options.apiKey;
        this.model = options.model || 'models/gemini-2.0-flash-exp';
        this.systemPrompt = options.systemPrompt || 'You are Natively, an ultra-fast expert assistant. Answer spoken questions concisely and directly.';
        if (options.sampleRate) this.inputSampleRate = options.sampleRate;
    }

    public setApiKey(key: string): void {
        this.apiKey = key;
    }

    public setSystemPrompt(prompt: string): void {
        this.systemPrompt = prompt;
    }

    public setSampleRate(rate: number): void {
        this.inputSampleRate = rate;
    }

    public start(): void {
        if (this.isActive) return;
        if (!this.apiKey) {
            console.warn('[GeminiLive] Cannot start: Missing Gemini API Key');
            return;
        }

        this.isActive = true;
        this.reconnectAttempts = 0;
        this.connect();
    }

    private connect(): void {
        if (!this.isActive || !this.apiKey) return;

        const host = 'generativelanguage.googleapis.com';
        const path = `/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(this.apiKey)}`;
        const url = `wss://${host}${path}`;

        console.log(`[GeminiLive] Connecting to Gemini 2.0 Live WebSocket (${this.model})...`);

        try {
            this.ws = new WebSocket(url);

            this.ws.on('open', () => {
                console.log('[GeminiLive] WebSocket connected. Sending setup payload...');
                this.reconnectAttempts = 0;
                this.sendSetup();
            });

            this.ws.on('message', (data: WebSocket.Data) => {
                this.handleMessage(data);
            });

            this.ws.on('error', (err: Error) => {
                console.error('[GeminiLive] WebSocket error:', err.message);
                this.emit('error', err);
            });

            this.ws.on('close', (code: number, reason: Buffer) => {
                const reasonStr = reason ? reason.toString() : '';
                console.log(`[GeminiLive] WebSocket closed (code: ${code}, reason: ${reasonStr})`);
                this.isReady = false;
                this.ws = null;

                if (this.isActive && this.reconnectAttempts < this.maxReconnectAttempts) {
                    this.reconnectAttempts++;
                    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 10000);
                    console.log(`[GeminiLive] Scheduling reconnect in ${delay}ms (attempt ${this.reconnectAttempts})...`);
                    this.reconnectTimer = setTimeout(() => this.connect(), delay);
                }
            });
        } catch (err: any) {
            console.error('[GeminiLive] Connection failed:', err?.message || err);
            this.emit('error', err);
        }
    }

    private sendSetup(): void {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

        const setupPayload = {
            setup: {
                model: this.model,
                generationConfig: {
                    responseModalities: ['TEXT'],
                    temperature: 0.4,
                },
                systemInstruction: {
                    parts: [
                        { text: this.systemPrompt }
                    ]
                }
            }
        };

        this.ws.send(JSON.stringify(setupPayload));
    }

    private handleMessage(data: WebSocket.Data): void {
        try {
            const raw = typeof data === 'string' ? data : data.toString('utf8');
            const msg = JSON.parse(raw);

            if (msg.setupComplete) {
                console.log('[GeminiLive] Setup completed. Engine is READY for audio streaming.');
                this.isReady = true;
                this.emit('ready');
                return;
            }

            if (msg.serverContent) {
                const { modelTurn, turnComplete, interrupted } = msg.serverContent;

                if (interrupted) {
                    console.log('[GeminiLive] Model turn interrupted.');
                    this.currentTurnText = '';
                    this.emit('interrupted');
                }

                if (modelTurn && modelTurn.parts) {
                    for (const part of modelTurn.parts) {
                        if (part.text) {
                            this.currentTurnText += part.text;
                            this.emit('token', part.text);
                        }
                    }
                }

                if (turnComplete) {
                    const finalText = this.currentTurnText;
                    this.currentTurnText = '';
                    if (finalText.trim()) {
                        console.log(`[GeminiLive] Turn complete. Final answer: "${finalText.slice(0, 80)}..."`);
                        this.emit('done', finalText);
                        this.emit('transcript', { text: finalText, isFinal: true, confidence: 0.95 });
                    }
                }
            }
        } catch (err: any) {
            console.error('[GeminiLive] Failed to parse message:', err?.message || err);
        }
    }

    /**
     * Resamples 16-bit linear PCM mono buffer to 16kHz linear PCM mono.
     */
    private resampleTo16k(input: Buffer, sourceRate: number): Buffer {
        if (sourceRate === 16000) return input;
        const ratio = sourceRate / 16000;
        const inputSampleCount = input.length / 2;
        const outputSampleCount = Math.floor(inputSampleCount / ratio);
        const output = Buffer.allocUnsafe(outputSampleCount * 2);

        for (let i = 0; i < outputSampleCount; i++) {
            const srcIdx = Math.floor(i * ratio) * 2;
            if (srcIdx + 1 < input.length) {
                output.writeInt16LE(input.readInt16LE(srcIdx), i * 2);
            }
        }
        return output;
    }

    /**
     * Streams an incoming audio chunk to the Gemini 2.0 Live WebSocket.
     */
    public write(chunk: Buffer): void {
        if (!this.isActive || !this.isReady || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
            return;
        }

        try {
            const pcm16k = this.resampleTo16k(chunk, this.inputSampleRate);
            const base64Data = pcm16k.toString('base64');

            const audioPayload = {
                realtimeInput: {
                    mediaChunks: [
                        {
                            mimeType: 'audio/pcm;rate=16000',
                            data: base64Data
                        }
                    ]
                }
            };

            this.ws.send(JSON.stringify(audioPayload));
        } catch (err: any) {
            console.error('[GeminiLive] Error sending audio chunk:', err?.message || err);
        }
    }

    public stop(): void {
        this.isActive = false;
        this.isReady = false;
        this.currentTurnText = '';

        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }

        if (this.ws) {
            try {
                this.ws.close();
            } catch { /* noop */ }
            this.ws = null;
        }

        console.log('[GeminiLive] Stopped.');
    }
}
