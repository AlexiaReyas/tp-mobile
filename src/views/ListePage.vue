<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>Accueil</ion-title>
        <ion-buttons slot="end">
          <ion-button @click="seDeconnecter">Déconnexion</ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <!-- Profil utilisateur + Photo (Caméra / Galerie) -->
      <ion-card>
        <ion-card-content style="display: flex; align-items: center; gap: 12px;">
          <img
            :src="userPhoto || 'https://ionicframework.com/docs/img/demos/avatar.svg'"
            style="width: 64px; height: 64px; border-radius: 50%; object-fit: cover;"
          />
          <div style="flex: 1;">
            <p style="margin: 0 0 6px 0;"><strong>{{ auth.currentUser?.email }}</strong></p>
            <div style="display: flex; gap: 6px;">
              <ion-button size="small" fill="outline" @click="changerPhoto('camera')">Caméra</ion-button>
              <ion-button size="small" fill="outline" @click="changerPhoto('galerie')">Galerie</ion-button>
            </div>
          </div>
        </ion-card-content>
      </ion-card>

      <!-- Bouton Ajouter un événement -->
      <ion-button expand="block" class="ion-margin-bottom" @click="router.push('/ajouter-evenement')">
        + Ajouter un événement
      </ion-button>

      <!-- Liste des événements -->
      <h3 style="color: #7c4a2d; margin: 16px 4px 8px;">Liste des événements</h3>

      <p v-if="evenements.length === 0" style="color: #7c4a2d; text-align: center; margin-top: 20px;">
        Aucun événement pour le moment.
      </p>

      <ion-list v-else>
        <ion-item v-for="ev in evenements" :key="ev.id" button @click="router.push(`/fiche/${ev.id}`)">
          <ion-label>
            <h2>{{ ev.nom }}</h2>
            <p>{{ ev.date }} • {{ ev.lieu }}</p>
          </ion-label>
          <ion-badge slot="end" color="secondary">
            {{ totalBillets(ev) }} billets
          </ion-badge>
        </ion-item>
      </ion-list>

      <ion-toast
        :is-open="toastOuvert"
        :message="`Vous avez actuellement ${totalGlobalBillets} billet${totalGlobalBillets > 1 ? 's' : ''}`"
        :duration="3000"
        @didDismiss="toastOuvert = false"
      />
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonPage, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonContent,
  IonCard, IonCardContent, IonList, IonItem, IonLabel, IonBadge, IonToast
} from '@ionic/vue';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { collection, doc, getDoc, setDoc, onSnapshot, query, orderBy } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from '@/firebase';
import { notifierNombreBillets } from '@/services/notifications';

const router = useRouter();
const evenements = ref<any[]>([]);
const userPhoto = ref('');
const toastOuvert = ref(false);
let unsubscribe: (() => void) | null = null;
let dejaNotifie = false;

const totalBillets = (ev: any) =>
  (ev.billets || []).reduce((acc: number, b: any) => acc + (Number(b.nombre) || 0), 0);

const totalGlobalBillets = computed(() =>
  evenements.value.reduce((acc, ev) => acc + totalBillets(ev), 0)
);

onMounted(async () => {
  const uid = auth.currentUser?.uid;
  if (uid) {
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (userSnap.exists()) userPhoto.value = userSnap.data().photo || '';
  }

  const q = query(collection(db, 'evenements'), orderBy('createdAt', 'desc'));
  unsubscribe = onSnapshot(q, (snapshot) => {
    evenements.value = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (!dejaNotifie) {
      dejaNotifie = true;
      toastOuvert.value = true;
      notifierNombreBillets(totalGlobalBillets.value);
    }
  });
});

onUnmounted(() => {
  if (unsubscribe) unsubscribe();
});

const changerPhoto = async (mode: 'camera' | 'galerie') => {
  try {
    const photo = await Camera.getPhoto({
      quality: 50,
      width: 500,
      resultType: CameraResultType.DataUrl,
      source: mode === 'camera' ? CameraSource.Camera : CameraSource.Photos
    });
    if (photo.dataUrl && auth.currentUser?.uid) {
      userPhoto.value = photo.dataUrl;
      await setDoc(doc(db, 'users', auth.currentUser.uid), { photo: photo.dataUrl }, { merge: true });
    }
  } catch (e) {
    console.log('Annulé', e);
  }
};

const seDeconnecter = async () => {
  await signOut(auth);
  router.replace('/login');
};
</script>
