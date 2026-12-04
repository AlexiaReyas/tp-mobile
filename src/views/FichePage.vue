<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/liste" />
        </ion-buttons>
        <ion-title>{{ evenement?.nom || 'Détails' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding" v-if="evenement">
      <ion-card>
        <ion-card-header>
          <ion-card-subtitle>{{ evenement.date }}</ion-card-subtitle>
          <ion-card-title>{{ evenement.nom }}</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <p><strong>Lieu :</strong> {{ evenement.lieu }}</p>
          <p><strong>Total des billets :</strong> {{ totalBillets }}</p>
        </ion-card-content>
      </ion-card>

      <ion-button expand="block" color="primary" class="ion-margin-bottom" @click="router.push(`/scanner/${id}`)">
        Scanner un billet
      </ion-button>

      <h3 style="color: #7c4a2d; margin: 16px 4px 8px;">Billets par type (cliquer pour voir les QR codes)</h3>
      <ion-list>
        <ion-item
          v-for="(b, index) in evenement.billets || []"
          :key="index"
          button
          @click="ouvrirQrBillets(b.nom || 'Standard')"
        >
          <ion-label>
            <h2>{{ b.nom || `Type ${Number(index) + 1}` }}</h2>
            <p>Voir et télécharger les QR codes</p>
          </ion-label>
          <ion-badge slot="end" color="primary">
            {{ b.nombre }}
          </ion-badge>
        </ion-item>
      </ion-list>

      <ion-button expand="block" color="danger" fill="outline" class="ion-margin-top" @click="supprimer">
        Supprimer cet événement
      </ion-button>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  IonPage, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle,
  IonContent, IonCard, IonCardHeader, IonCardSubtitle, IonCardTitle, IonCardContent,
  IonList, IonItem, IonLabel, IonBadge, IonButton
} from '@ionic/vue';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/firebase';

const route = useRoute();
const router = useRouter();
const evenement = ref<any>(null);
const id = route.params.id as string;

const totalBillets = computed(() =>
  (evenement.value?.billets || []).reduce((acc: number, b: any) => acc + (Number(b.nombre) || 0), 0)
);

onMounted(async () => {
  const snap = await getDoc(doc(db, 'evenements', id));
  if (snap.exists()) evenement.value = snap.data();
});

const ouvrirQrBillets = (type: string) => {
  router.push(`/billets/${id}/${encodeURIComponent(type)}`);
};

const supprimer = async () => {
  await deleteDoc(doc(db, 'evenements', id));
  router.replace('/liste');
};
</script>
