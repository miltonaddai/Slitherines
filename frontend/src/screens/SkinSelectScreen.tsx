import { useState } from 'react';
import { ChevronLeft, ChevronRight, Play } from 'react-feather';
import { AnimatedSkinPreview } from '../components/AnimatedSkinPreview';
import { SKINS, type SkinId } from '../types/game';

interface SkinSelectScreenProps {
  playerName: string;
  onBack: () => void;
  onPlay: (skinId: SkinId) => void;
}

export function SkinSelectScreen({ playerName, onBack, onPlay }: SkinSelectScreenProps) {
  const [index, setIndex] = useState(0);
  const selectedSkin = SKINS[index].id;

  const prev = () => setIndex((i) => (i - 1 + SKINS.length) % SKINS.length);
  const next = () => setIndex((i) => (i + 1) % SKINS.length);

  return (
    <div className="screen skin-screen">
      <div className="gradient-bg" />
      <div className="skin-content">
        <button className="btn-back btn-outset" onClick={onBack} type="button">
          <ChevronLeft size={18} strokeWidth={2.5} aria-hidden />
          Back
        </button>

        <h2 className="screen-title">SELECT YOUR SNAKE&apos;S SKIN</h2>
        <p className="screen-subtitle">
          Playing as <strong>{playerName}</strong>
        </p>

        <div className="skin-carousel">
          <button className="carousel-arrow btn-outset" onClick={prev} type="button" aria-label="Previous skin">
            <ChevronLeft size={22} strokeWidth={2.5} aria-hidden />
          </button>

          <div className="glass-panel carousel-panel">
            <AnimatedSkinPreview key={selectedSkin} skinId={selectedSkin} />
            <p className="carousel-skin-name">{SKINS[index].name}</p>
            <p className="carousel-counter">
              {index + 1} / {SKINS.length}
            </p>
          </div>

          <button className="carousel-arrow btn-outset" onClick={next} type="button" aria-label="Next skin">
            <ChevronRight size={22} strokeWidth={2.5} aria-hidden />
          </button>
        </div>

        <button className="btn-start-playing" onClick={() => onPlay(selectedSkin)} type="button">
          START PLAYING
          <Play size={18} strokeWidth={2.5} aria-hidden />
        </button>
      </div>
    </div>
  );
}
