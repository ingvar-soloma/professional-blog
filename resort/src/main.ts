import { createApp } from 'vue';
import App from '@resort/App.vue';
import router from '@resort/router';
import '@resort/styles/resort.css';

createApp(App).use(router).mount('#app');
