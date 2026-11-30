// This owner only holds a local MediaStream. It never publishes or records it.
export class LocalCamera {
  private generation = 0;
  private stream: MediaStream | null = null;
  async start(acquire: () => Promise<MediaStream>): Promise<MediaStream | null> {
    this.stop();
    const ticket = this.generation;
    const stream = await acquire();
    if (ticket !== this.generation) { stream.getTracks().forEach(track => track.stop()); return null; }
    this.stream = stream;
    return stream;
  }
  stop() {
    this.generation++;
    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = null;
  }
}
