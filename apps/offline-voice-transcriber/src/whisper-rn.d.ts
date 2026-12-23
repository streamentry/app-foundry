// whisper.rn 0.7.4 has the required declarations in its package, but its exports map selects the
// React Native TypeScript source under this workspace's checker and leaks upstream implementation
// errors. Keep the app's narrow public API typed against the upstream 0.7.4 interface.
declare module 'whisper.rn' {
  export interface TranscribeSegment {
    text: string;
    t0: number;
    t1: number;
  }

  export interface TranscribeResult {
    result: string;
    language: string;
    segments: TranscribeSegment[];
    isAborted: boolean;
  }

  export interface WhisperContext {
    transcribeData(
      data: string | ArrayBuffer,
      options?: {
        language?: string;
        maxThreads?: number;
        prompt?: string;
        onProgress?: (progress: number) => void;
      },
    ): {
      stop: () => Promise<void>;
      promise: Promise<TranscribeResult>;
    };
    release(): Promise<void>;
  }

  export function initWhisper(options: {
    filePath: string | number;
    useGpu?: boolean;
    useCoreMLIos?: boolean;
  }): Promise<WhisperContext>;
}
