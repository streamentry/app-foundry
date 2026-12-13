import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

let player: AudioPlayer | null = null;

/** Plays the singing-bowl tone once, even with the ring switch on silent. Failures are silent: the haptic still fires. */
export async function ring(): Promise<void> {
  try {
    if (!player) {
      await setAudioModeAsync({ playsInSilentMode: true });
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- Metro asset
      player = createAudioPlayer(require('../assets/bell.wav') as number);
    }
    await player.seekTo(0);
    player.play();
  } catch {
    player = null;
  }
}

export function releaseBell(): void {
  try { player?.remove(); } catch { /* already released */ }
  player = null;
}
