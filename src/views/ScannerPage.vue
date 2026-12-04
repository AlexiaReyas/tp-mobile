<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button :default-href="`/fiche/${eventId}`" />
        </ion-buttons>
        <ion-title>Scanner un billet</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <!-- Zone caméra -->
      <div id="qr-reader" style="width: 100%; border-radius: 16px; overflow: hidden;"></div>

      <div style="display: flex; gap: 8px; margin-top: 12px;">
        <ion-button v-if="!enScan" expand="block" style="flex: 1;" @click="demarrerScan">
          Démarrer la caméra
        </ion-button>
        <ion-button v-else expand="block" color="secondary" style="flex: 1;" @click="arreterScan">
          Arrêter la caméra
        </ion-button>
      </div>

      <!-- Résultat du scan (Vert ou Rouge) -->
      <ion-card
        v-if="resultat"
        :style="{
          marginTop: '16px',
          backgroundColor: resultat.ok ? '#dcfce7' : '#fee2e2',
          borderColor: resultat.ok ? '#16a34a' : '#dc2626'
        }"
      >
        <ion-card-content style="text-align: center;">
          <h2 :style="{ color: resultat.ok ? '#15803d' : '#b91c1c', fontWeight: 800, margin: '0 0 6px' }">
            {{ resultat.titre }}
          </h2>
          <p :style="{ color: resultat.ok ? '#166534' : '#991b1b', fontSize: '16px', margin: 0 }">
            {{ resultat.message }}
          </p>
        </ion-card-content>
      </ion-card>

      <!-- Option pratique : scanner depuis une image PNG ou saisir le code -->
      <ion-card style="margin-top: 16px;">
        <ion-card-content>
          <p style="margin: 0 0 8px; color: #7c4a2d; font-weight: 600;">Tester avec une image QR ou un code :</p>
          <input type="file" accept="image/*" @change="scannerImage" style="margin-bottom: 12px; width: 100%;" />

          <div style="display: flex; gap: 8px; align-items: center;">
            <ion-input v-model="codeManuel" label="Code (ex: ISA-001)" label-placement="floating" fill="outline" style="flex: 1;" />
            <ion-button color="secondary" @click="verifierCode(codeManuel)">Vérifier</ion-button>
          </div>
        </ion-card-content>
      </ion-card>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import {
  IonPage, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle,
  IonContent, IonButton, IonCard, IonCardContent, IonInput
} from '@ionic/vue';
import { Html5Qrcode } from 'html5-qrcode';
import { Capacitor } from '@capacitor/core';
import { Camera } from '@capacitor/camera';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';

const route = useRoute();
const eventId = route.params.eventId as string;

const enScan = ref(false);
const codeManuel = ref('');
const resultat = ref<{ ok: boolean; titre: string; message: string } | null>(null);
let scanner: Html5Qrcode | null = null;

const demarrerScan = async () => {
  resultat.value = null;
  if (Capacitor.isNativePlatform()) {
    await Camera.requestPermissions({ permissions: ['camera'] });
  }
  scanner = new Html5Qrcode('qr-reader');
  enScan.value = true;
  try {
    await scanner.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 250, height: 250 } },
      async (decodedText) => {
        await arreterScan();
        await verifierCode(decodedText);
      },
      () => {}
    );
  } catch (e: any) {
    enScan.value = false;
    resultat.value = { ok: false, titre: 'Caméra indisponible', message: e?.message || 'Vérifie la permission caméra.' };
  }
};

const arreterScan = async () => {
  if (scanner && enScan.value) {
    try {
      await scanner.stop();
      scanner.clear();
    } catch {}
  }
  enScan.value = false;
};

const scannerImage = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  if (!input.files || !input.files[0]) return;
  try {
    const tempScanner = new Html5Qrcode('qr-reader');
    const texte = await tempScanner.scanFile(input.files[0], false);
    await verifierCode(texte);
  } catch {
    resultat.value = { ok: false, titre: 'QR non détecté', message: "Impossible de lire un QR code dans cette image." };
  }
};

const verifierCode = async (texteBrut: string) => {
  const numero = texteBrut.split('|')[0].trim();
  if (!numero) return;

  const q = query(
    collection(db, 'billets'),
    where('id_evenement', '==', eventId),
    where('numero_billet', '==', numero)
  );
  const snap = await getDocs(q);

  if (snap.empty) {
    resultat.value = {
      ok: false,
      titre: 'Billet invalide',
      message: `Aucun billet ${numero} trouvé pour cet événement.`
    };
    return;
  }

  const billetDoc = snap.docs[0];
  const billet = billetDoc.data();

  if (billet.id_statut === 1) {
    // Pas encore téléchargé (achetable) -> Billet volé
    resultat.value = {
      ok: false,
      titre: 'Billet volé',
      message: `${billet.numero_billet} (${billet.type_billet}) n'a pas été vendu.`
    };
  } else if (billet.id_statut === 2) {
    // Vendu -> Passe à valide (3) et affiche le type en vert
    await updateDoc(doc(db, 'billets', billetDoc.id), { id_statut: 3 });
    resultat.value = {
      ok: true,
      titre: `Type : ${billet.type_billet}`,
      message: `Billet ${billet.numero_billet} validé avec succès !`
    };
  } else {
    // Déjà scanné (3) -> Billet déjà utilisé
    resultat.value = {
      ok: false,
      titre: 'Billet déjà utilisé',
      message: `${billet.numero_billet} (${billet.type_billet}) a déjà été scanné.`
    };
  }
};

onUnmounted(() => {
  arreterScan();
});
</script>
