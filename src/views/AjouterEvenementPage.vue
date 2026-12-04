<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/liste" />
        </ion-buttons>
        <ion-title>Ajouter un événement</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-card>
        <ion-card-content>
          <ion-input v-model="nom" label="Nom de l'événement" label-placement="floating" fill="outline" class="ion-margin-bottom" />
          <ion-input v-model="date" label="Date" label-placement="stacked" type="date" fill="outline" class="ion-margin-bottom" />
          <ion-input v-model="lieu" label="Lieu" label-placement="floating" fill="outline" class="ion-margin-bottom" />

          <div style="display: flex; gap: 8px; align-items: center;" class="ion-margin-bottom">
            <ion-input
              v-model.number="nbTypes"
              label="Nombre de types de billets"
              label-placement="floating"
              type="number"
              min="1"
              fill="outline"
              style="flex: 1;"
            />
            <ion-button color="secondary" @click="genererTypes">Valider</ion-button>
          </div>
        </ion-card-content>
      </ion-card>

      <!-- Champs générés selon le nombre de types -->
      <ion-card v-if="typesBillets.length > 0">
        <ion-card-header>
          <ion-card-title>Types de billets</ion-card-title>
        </ion-card-header>
        <ion-card-content>
          <div v-for="(t, index) in typesBillets" :key="index" style="display: flex; gap: 8px; margin-bottom: 10px;">
            <ion-input
              v-model="t.nom"
              :label="`Type ${index + 1} (ex: VIP)`"
              label-placement="floating"
              fill="outline"
              style="flex: 2;"
            />
            <ion-input
              v-model.number="t.nombre"
              label="Nombre"
              label-placement="floating"
              type="number"
              min="0"
              fill="outline"
              style="flex: 1;"
            />
          </div>

          <ion-button
            expand="block"
            class="ion-margin-top"
            @click="enregistrer"
            :disabled="enCours || !nom || !date || !lieu"
          >
            {{ enCours ? 'Génération des billets...' : "Enregistrer l'événement" }}
          </ion-button>
        </ion-card-content>
      </ion-card>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonPage, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle,
  IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonInput, IonButton
} from '@ionic/vue';
import { collection, addDoc, doc, writeBatch, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/firebase';

const router = useRouter();
const nom = ref('');
const date = ref('');
const lieu = ref('');
const nbTypes = ref<number>(1);
const typesBillets = ref<Array<{ nom: string; nombre: number }>>([]);
const enCours = ref(false);

const genererTypes = () => {
  const count = Math.max(1, Number(nbTypes.value) || 1);
  typesBillets.value = Array.from({ length: count }, () => ({ nom: '', nombre: 0 }));
};

const enregistrer = async () => {
  enCours.value = true;
  try {
    // 1. Créer l'événement
    const eventRef = await addDoc(collection(db, 'evenements'), {
      nom: nom.value,
      date: date.value,
      lieu: lieu.value,
      billets: typesBillets.value,
      userId: auth.currentUser?.uid,
      createdAt: serverTimestamp()
    });

    // 2. Préparer tous les billets avec numéro "ISA-001", "ISA-002", ...
    const listeBillets: any[] = [];
    let compteur = 1;
    for (const t of typesBillets.value) {
      const typeNom = t.nom.trim() || 'Standard';
      const qte = Math.max(0, Number(t.nombre) || 0);
      for (let i = 1; i <= qte; i++) {
        const numero = `ISA-${String(compteur).padStart(3, '0')}`;
        listeBillets.push({
          id_evenement: eventRef.id,
          evennement: nom.value,
          type_billet: typeNom,
          numero_billet: numero,
          numero_place: i,
          id_statut: 1,
          qr_data: `${numero} | ${nom.value} | ${typeNom}`
        });
        compteur++;
      }
    }

    // 3. Enregistrer par lots de 450 (limite Firestore = 500 par batch)
    for (let i = 0; i < listeBillets.length; i += 450) {
      const batch = writeBatch(db);
      const chunk = listeBillets.slice(i, i + 450);
      for (const b of chunk) {
        const refBillet = doc(collection(db, 'billets'));
        batch.set(refBillet, b);
      }
      await batch.commit();
    }

    router.replace('/liste');
  } finally {
    enCours.value = false;
  }
};
</script>
