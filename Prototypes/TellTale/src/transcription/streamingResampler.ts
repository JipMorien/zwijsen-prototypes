
export class StreamingResampler {
  private readonly halfTaps = 32;
  private readonly cutoff: number;
  private readonly ratio: number;

  private buffer = new Float32Array(0);
  private bufferStart = 0;

  private totalInput = 0;
  private outputIndex = 0;

  private firstSample = 0;
  private lastSample = 0;

  private readonly inputRate: number;
  private readonly outputRate: number;

  constructor(inputRate: number, outputRate: number) {
  this.inputRate = inputRate;
  this.outputRate = outputRate;

  this.ratio = inputRate / outputRate;

  // Anti-aliasing cutoff frequency.
  this.cutoff =
    0.5 * Math.min(1, outputRate / inputRate) * 0.94;
}

  private sinc(x: number): number {
    if (Math.abs(x) < 1e-8) return 1;

    const px = Math.PI * x;
    return Math.sin(px) / px;
  }

  private getSample(index: number): number {
    if (index < 0) return this.firstSample;

    if (index >= this.totalInput) {
      return this.lastSample;
    }

    const localIndex = index - this.bufferStart;

    return this.buffer[localIndex] ?? 0;
  }

  push(input: Float32Array): Float32Array {
    if (input.length === 0) {
      return new Float32Array(0);
    }

    // No resampling necessary.
    if (this.inputRate === this.outputRate) {
      this.totalInput += input.length;
      return input;
    }

    if (this.totalInput === 0) {
      this.firstSample = input[0];
    }

    this.lastSample = input[input.length - 1];

    const combined = new Float32Array(
      this.buffer.length + input.length
    );

    combined.set(this.buffer);
    combined.set(input, this.buffer.length);

    this.buffer = combined;
    this.totalInput += input.length;

    return this.process(false);
  }

  flush(): Float32Array {
    if (this.inputRate === this.outputRate) {
      return new Float32Array(0);
    }

    return this.process(true);
  }

  private process(final: boolean): Float32Array {
    const output: number[] = [];
    const H = this.halfTaps;

    const targetLength = Math.round(
      this.totalInput / this.ratio
    );

    while (true) {
      if (final && this.outputIndex >= targetLength) {
        break;
      }

      const position = this.outputIndex * this.ratio;
      const center = Math.floor(position);

      // Wait until future filter samples are available.
      if (!final && center + H >= this.totalInput) {
        break;
      }

      let sum = 0;
      let weightSum = 0;

      for (let k = -H; k <= H; k++) {
        const sampleIndex = center + k;
        const distance = sampleIndex - position;
        const normalizedDistance =
          Math.abs(distance) / (H + 1);

        // Blackman window.
        const window =
          normalizedDistance > 1
            ? 0
            : 0.42 +
              0.5 * Math.cos(
                Math.PI * normalizedDistance
              ) +
              0.08 * Math.cos(
                2 * Math.PI * normalizedDistance
              );

        // Windowed-sinc low-pass filter.
        const weight =
          2 *
          this.cutoff *
          this.sinc(2 * this.cutoff * distance) *
          window;

        sum += this.getSample(sampleIndex) * weight;
        weightSum += weight;
      }

      output.push(
        weightSum !== 0 ? sum / weightSum : 0
      );

      this.outputIndex++;
    }

    // Keep only the history needed by the next output sample.
    if (!final) {
      const nextCenter = Math.floor(
        this.outputIndex * this.ratio
      );

      const keepFrom = Math.max(
        0,
        nextCenter - H - 1
      );

      if (keepFrom > this.bufferStart) {
        const removeCount = keepFrom - this.bufferStart;

        this.buffer = this.buffer.slice(removeCount);
        this.bufferStart = keepFrom;
      }
    }

    return Float32Array.from(output);
  }
}
