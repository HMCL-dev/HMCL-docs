import type { Theme } from 'vitepress';
import DefaultTheme from 'vitepress/theme';
import Layout from './Layout.vue';
import ClientScript from './components/ClientScript.vue';
import GroupList from './components/GroupList.vue';
import ChangelogList from './components/ChangelogList.vue';
import BilibiliVideo from './components/BilibiliVideo.vue';
import CollectionIndex from './components/CollectionIndex.vue';
import HomeNav from './components/HomeNav.vue';
import SettingsPage from './components/SettingsPage.vue';
import './style.css';

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('ClientScript', ClientScript);
    app.component('GroupList', GroupList);
    app.component('ChangelogList', ChangelogList);
    app.component('BilibiliVideo', BilibiliVideo);
    app.component('CollectionIndex', CollectionIndex);
    app.component('HomeNav', HomeNav);
    app.component('SettingsPage', SettingsPage);
  },
} satisfies Theme;
