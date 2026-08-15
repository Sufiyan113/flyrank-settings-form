import { useState } from 'react';
import SettingsForm from './components/SettingsForm';
import AIAssistant from './components/AIAssistant';

export default function App() {
  const [settings, setSettings] = useState(null);

  return (
    <main className="app">
      <div className="app__container">
        <SettingsForm onSettingsChange={setSettings} />

        <AIAssistant settings={settings} />
      </div>
    </main>
  );
}