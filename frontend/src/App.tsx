import { useState } from 'react';
import { GameScreen } from './screens/GameScreen';
import { SkinSelectScreen } from './screens/SkinSelectScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';
import type { PlayerProfile, Screen, SkinId } from './types/game';

export default function App() {
  const [screen, setScreen] = useState<Screen>('welcome');
  const [playerName, setPlayerName] = useState('');
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [gameKey, setGameKey] = useState(0);

  const handleWelcomeContinue = (name: string) => {
    setPlayerName(name);
    setScreen('skin');
  };

  const handleSkinPlay = (skinId: SkinId) => {
    setProfile({ name: playerName, skinId });
    setGameKey((k) => k + 1);
    setScreen('game');
  };

  const handleDeath = () => {
    setGameKey((k) => k + 1);
    setScreen('skin');
  };

  const handleQuit = () => {
    setScreen('welcome');
    setProfile(null);
    setPlayerName('');
  };

  return (
    <div className="app">
      {screen === 'welcome' && <WelcomeScreen onContinue={handleWelcomeContinue} />}
      {screen === 'skin' && (
        <SkinSelectScreen
          playerName={playerName}
          onBack={() => setScreen('welcome')}
          onPlay={handleSkinPlay}
        />
      )}
      {screen === 'game' && profile && (
        <GameScreen
          key={gameKey}
          profile={profile}
          onDeath={handleDeath}
          onQuit={handleQuit}
        />
      )}
    </div>
  );
}
