import { mount } from 'svelte';
import '@fontsource/manrope/400.css';
import '@fontsource/manrope/500.css';
import '@fontsource/manrope/600.css';
import '@fontsource/manrope/700.css';
import '@fontsource/manrope/800.css';
import './styles/theme.css';
import App from './App.svelte';

export default mount(App, { target: document.getElementById('app') });
