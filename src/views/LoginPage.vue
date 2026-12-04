<template>
  <ion-page>
    <ion-header>
      <ion-toolbar><ion-title>Connexion</ion-title></ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <ion-input v-model="login" label="Login (Email)" label-placement="floating" type="email" fill="outline" class="ion-margin-bottom" />
      <ion-input v-model="mdp" label="Mot de passe" label-placement="floating" type="password" fill="outline" class="ion-margin-bottom" />

      <ion-text color="danger" v-if="erreur"><p>{{ erreur }}</p></ion-text>

      <ion-button expand="block" @click="seConnecter" class="ion-margin-top">Se connecter</ion-button>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonInput, IonButton, IonText } from '@ionic/vue';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/firebase';

const router = useRouter();
const login = ref('');
const mdp = ref('');
const erreur = ref('');

const seConnecter = async () => {
  erreur.value = '';
  try {
    const cred = await signInWithEmailAndPassword(auth, login.value, mdp.value);
    await setDoc(doc(db, 'users', cred.user.uid), { id: cred.user.uid, login: login.value }, { merge: true });
    router.replace('/liste');
  } catch (e: any) {
    erreur.value = 'Identifiants incorrects : ' + e.message;
  }
};
</script>
