import { createRouter, createWebHistory } from '@ionic/vue-router';
import { RouteRecordRaw } from 'vue-router';
import { auth } from '@/firebase';
import { onAuthStateChanged } from 'firebase/auth';

const routes: Array<RouteRecordRaw> = [
  { path: '/', redirect: '/liste' },
  { path: '/login', component: () => import('@/views/LoginPage.vue') },
  { path: '/liste', component: () => import('@/views/ListePage.vue'), meta: { requiresAuth: true } },
  { path: '/ajouter-evenement', component: () => import('@/views/AjouterEvenementPage.vue'), meta: { requiresAuth: true } },
  { path: '/fiche/:id', component: () => import('@/views/FichePage.vue'), meta: { requiresAuth: true } },
  { path: '/billets/:eventId/:type', component: () => import('@/views/BilletsQrPage.vue'), meta: { requiresAuth: true } },
  { path: '/scanner/:eventId', component: () => import('@/views/ScannerPage.vue'), meta: { requiresAuth: true } }
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
});

const getCurrentUser = () =>
  new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      unsubscribe();
      resolve(user);
    });
  });

router.beforeEach(async (to) => {
  if (to.meta.requiresAuth) {
    const user = await getCurrentUser();
    if (!user) return '/login';
  }
});

export default router;
