import { createRoot } from 'react-dom/client';
import App from './App';
import { cleanRoomCode } from './net/room';
import { Pad } from './ui/Pad';
import './styles.css';

// A phone that scanned the party QR code (?room=CODE&role=pad) gets only the controller.
const params = new URLSearchParams(window.location.search);
const room = cleanRoomCode(params.get('room') ?? '');
const isPad = params.get('role') === 'pad' && room.length === 4;

// No StrictMode: its dev-only double-mount tears down and re-opens Realtime channels
// on the same topic, which races with Supabase's asynchronous channel removal.
createRoot(document.getElementById('root')!).render(isPad ? <Pad code={room} /> : <App />);
