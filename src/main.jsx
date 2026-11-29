import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { NavProvider } from './state/nav';
import { StoreProvider } from './state/store';
import './styles/index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <StoreProvider>
      <NavProvider>
        <App />
      </NavProvider>
    </StoreProvider>
  </StrictMode>,
);
