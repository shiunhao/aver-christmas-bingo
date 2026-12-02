import React from 'react';
import ReactDOM from 'react-dom/client';
import DirectorApp from './DirectorApp.jsx';
import './director.css';

ReactDOM.createRoot(document.getElementById('director-root')).render(
  <React.StrictMode>
    <DirectorApp />
  </React.StrictMode>
);
