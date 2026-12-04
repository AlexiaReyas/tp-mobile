<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button :default-href="`/fiche/${eventId}`" />
        </ion-buttons>
        <ion-title>Billets {{ typeBillet }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <ion-searchbar v-model="recherche" placeholder="Rechercher un numéro (ex: ISA-001)" />

      <p v-if="chargement" style="text-align: center; color: #7c4a2d;">Chargement des billets...</p>
      <p v-else-if="billetsFiltres.length === 0" style="text-align: center; color: #7c4a2d;">Aucun billet trouvé.</p>

      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 12px; margin-top: 10px;">
        <ion-card v-for="b in billetsVisibles" :key="b.id" style="margin: 0; text-align: center;">
          <ion-card-content style="padding: 12px;">
            <p style="margin: 0; font-size: 12px; color: #7c4a2d; font-weight: 600;">{{ b.evennement }}</p>
            <p style="margin: 2px 0 6px; font-size: 13px; color: #1d4ed8; font-weight: 700;">{{ b.type_billet }}</p>

            <ion-badge :color="couleurStatut(b.id_statut)" style="margin-bottom: 8px;">
              {{ libelleStatut(b.id_statut) }}
            </ion-badge>

            <img v-if="qrImages[b.id]" :src="qrImages[b.id]" style="width: 140px; height: 140px; margin: 0 auto;" />

            <p style="margin: 6px 0 8px; font-weight: 700; color: #3e2723;">{{ b.numero_billet }}</p>

            <ion-button size="small" expand="block" @click="telechargerQr(b)">
              Télécharger
            </ion-button>
          </ion-card-content>
        </ion-card>
      </div>

      <ion-button
        v-if="billetsVisibles.length < billetsFiltres.length"
        expand="block"
        fill="outline"
        class="ion-margin-top"
        @click="limite += 24"
      >
        Afficher plus ({{ billetsFiltres.length - billetsVisibles.length }} restants)
      </ion-button>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
  IonPage, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle,
  IonContent, IonSearchbar, IonCard, IonCardContent, IonBadge, IonButton
} from '@ionic/vue';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import QRCode from 'qrcode';
import { db } from '@/firebase';

const route = useRoute();
const eventId = route.params.eventId as string;
const typeBillet = decodeURIComponent(route.params.type as string);

const billets = ref<any[]>([]);
const qrImages = ref<Record<string, string>>({});
const recherche = ref('');
const limite = ref(24);
const chargement = ref(true);

const libelleStatut = (id: number) => (id === 2 ? 'Vendu' : id === 3 ? 'Valide' : 'Achetable');
const couleurStatut = (id: number) => (id === 2 ? 'primary' : id === 3 ? 'success' : 'warning');

const billetsFiltres = computed(() => {
  const term = recherche.value.trim().toLowerCase();
  if (!term) return billets.value;
  return billets.value.filter((b) => b.numero_billet.toLowerCase().includes(term));
});

const billetsVisibles = computed(() => billetsFiltres.value.slice(0, limite.value));

const genererQrVisibles = async () => {
  for (const b of billetsVisibles.value) {
    if (!qrImages.value[b.id]) {
      const texteQr = b.qr_data || `${b.numero_billet} | ${b.evennement} | ${b.type_billet}`;
      qrImages.value[b.id] = await QRCode.toDataURL(texteQr, { width: 300, margin: 2 });
    }
  }
};

watch(billetsVisibles, genererQrVisibles);

onMounted(async () => {
  const q = query(
    collection(db, 'billets'),
    where('id_evenement', '==', eventId),
    where('type_billet', '==', typeBillet)
  );
  const snap = await getDocs(q);
  billets.value = snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a: any, b: any) => (a.numero_place || 0) - (b.numero_place || 0));
  chargement.value = false;
  await genererQrVisibles();
});

const creerImageTicket = async (b: any): Promise<string> => {
  const qrDataUrl = qrImages.value[b.id] || (await QRCode.toDataURL(b.qr_data, { width: 300, margin: 2 }));
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 460;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#7c4a2d';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(b.evennement, 200, 42);

  ctx.fillStyle = '#1d4ed8';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(b.type_billet, 200, 72);

  const img = new Image();
  img.src = qrDataUrl;
  await new Promise((res) => (img.onload = res));
  ctx.drawImage(img, 50, 90, 300, 300);

  ctx.fillStyle = '#3e2723';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(b.numero_billet, 200, 425);

  return canvas.toDataURL('image/png');
};

const telechargerQr = async (b: any) => {
  const pngDataUrl = await creerImageTicket(b);
  const nomFichier = `${b.numero_billet}-${b.type_billet}.png`;

  if (!Capacitor.isNativePlatform()) {
    const a = document.createElement('a');
    a.href = pngDataUrl;
    a.download = nomFichier;
    a.click();
  } else {
    const base64 = pngDataUrl.split(',')[1];
    const saved = await Filesystem.writeFile({
      path: nomFichier,
      data: base64,
      directory: Directory.Cache
    });
    await Share.share({
      title: b.numero_billet,
      url: saved.uri
    });
  }

  // Passer le statut de 1 (achetable) à 2 (vendu)
  if (b.id_statut === 1) {
    await updateDoc(doc(db, 'billets', b.id), { id_statut: 2 });
    b.id_statut = 2;
  }
};
</script>
