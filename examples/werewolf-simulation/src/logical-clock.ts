export class LogicalClock {
  private nextValue: number

  constructor(
    startAt = 1_777_280_000_000,
    private readonly stepMs = 17,
  ) {
    this.nextValue = startAt
  }

  next(): number {
    const value = this.nextValue
    this.nextValue += this.stepMs
    return value
  }

  latency(sequence: number): number {
    return sequence % 7
  }
}
