import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

// No StrictMode: its dev-only double-mount tears down and re-opens Realtime channels
// on the same topic, which races with Supabase's asynchronous channel removal.
createRoot(document.getElementById('root')!).render(<App />);
