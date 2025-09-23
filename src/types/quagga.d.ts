// Definiciones de tipos para Quagga
declare module 'quagga' {
  interface QuaggaConfig {
    inputStream?: {
      size?: number;
      singleChannel?: boolean;
      constraints?: {
        width?: number;
        height?: number;
        facingMode?: string;
      };
      target?: HTMLElement;
    };
    locator?: {
      patchSize?: string;
      halfSample?: boolean;
    };
    numOfWorkers?: number;
    frequency?: number;
    decoder?: {
      readers?: string[];
    };
    locate?: boolean;
    src?: string;
  }

  interface QuaggaResult {
    codeResult?: {
      code: string;
      format: string;
      confidence?: number;
      direction?: number;
    };
    line?: Array<{
      x: number;
      y: number;
    }>;
    angle?: number;
    pattern?: number[];
    box?: number[][];
  }

  interface Quagga {
    init(config: QuaggaConfig, callback?: (err?: any) => void): void;
    start(): void;
    stop(): void;
    onDetected(callback: (result: QuaggaResult) => void): void;
    decodeSingle(config: QuaggaConfig, callback: (result: QuaggaResult | null) => void): void;
    CameraAccess: {
      getActiveStreamLabel(): string;
      getActiveTrack(): MediaStreamTrack | null;
      request(constraints?: MediaStreamConstraints): Promise<MediaStream>;
    };
  }

  const Quagga: Quagga;
  export default Quagga;
}