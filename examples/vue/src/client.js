import '../../shared.css';
import { createApp, createSSRApp } from 'vue';
import App from './App.vue';

const el = document.getElementById('app');
(el.hasChildNodes() ? createSSRApp : createApp)(App).mount(el);
