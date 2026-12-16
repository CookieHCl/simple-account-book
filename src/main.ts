import { mount } from 'svelte';
import App from './App.svelte';
import './app.css';
import { showToast } from './lib/store.svelte';

mount(App, { target: document.getElementById('app')! });

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // A deploy installs a new worker in the background; tell the user when it takes over.
  let hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) {
      showToast('새 버전이 준비됐어요', {
        actionLabel: '새로고침',
        action: () => location.reload(),
        ms: 15000,
      });
    }
    hadController = true;
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.error('service worker', err));
  });
}
