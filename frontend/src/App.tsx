import React, { useEffect, useState } from 'react';
import MapComponent from './components/Map';
import './App.css';

function App() {
  return (
    <div className="App">
      <header className="App-header">
        <h1>Başarsoft Harita Uygulaması</h1>
        <p></p>
      </header>
      <main className="App-main">
        <MapComponent />
      </main>
    </div>
  );
}

export default App;
