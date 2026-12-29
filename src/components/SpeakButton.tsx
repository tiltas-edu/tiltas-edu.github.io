import Icon from './Icon';
import { audioId } from '../lib/speech';

/**
 * "Listen" to a Lithuanian word. Only a button: the click is handled by one small script in the layout, so the
 * same component works in React islands and in static Astro pages.
 */
export default function SpeakButton({ word, label, id = audioId(word) }: { word: string; label: string; /** The recording, when it is not the one of the word itself. */ id?: string }) {
  return (
    <button type="button" className="btn btn--soft btn--icon say" data-say={id} aria-label={`${label}: ${word}`} title={label}>
      <Icon name="sound" />
    </button>
  );
}
