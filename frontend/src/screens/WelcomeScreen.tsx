import { useState } from 'react';
import { ArrowRight } from 'react-feather';
import { SnakeAnimation } from '../components/SnakeAnimation';

interface WelcomeScreenProps {
  onContinue: (name: string) => void;
}

export function WelcomeScreen({ onContinue }: WelcomeScreenProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError('Name must be at least 2 characters');
      return;
    }
    if (trimmed.length > 20) {
      setError('Name must be 20 characters or less');
      return;
    }
    onContinue(trimmed);
  };

  return (
    <div className="screen welcome-screen">
      <div className="gradient-bg" />
      <div className="welcome-content">
        <h1 className="game-title">SNAKE ME</h1>

        <form className="welcome-form" onSubmit={handleSubmit}>
          <div className="glass-panel input-panel">
            <input
              id="snake-name"
              type="text"
              className="name-input"
              placeholder="Type your name to start playing"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              maxLength={20}
              autoFocus
              autoComplete="off"
            />
          </div>

          {error && <p className="error-text">{error}</p>}

          <button
            type="submit"
            className={`start-btn ${name.trim() ? 'btn-outset' : 'start-btn--inactive'}`}
            disabled={!name.trim()}
          >
            START PLAYING
            <ArrowRight size={18} strokeWidth={2.5} aria-hidden />
          </button>
        </form>

        <div className="glass-panel animation-panel">
          <SnakeAnimation />
        </div>
      </div>
    </div>
  );
}
