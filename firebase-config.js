// ============================================================
// CONFIGURAÇÃO DO FIREBASE — BOOKVERSO
// ------------------------------------------------------------
// Guilherme: cole aqui a configuração do seu projeto Firebase.
// No console do Firebase (console.firebase.google.com), abra o
// seu projeto, clique na engrenagem "Configurações do projeto",
// desça até "Seus aplicativos", escolha o app Web (</>) e copie
// o objeto firebaseConfig que aparece lá, substituindo os
// valores de exemplo abaixo pelos seus.
//
// Essa configuração web é pública por natureza: ela só identifica
// o projeto. Quem protege os dados são as regras do Firestore
// (arquivo firestore.rules). Mesmo assim, nunca cole aqui senha
// nenhuma — o login é feito pelo Google, sem senha no app.
// Passo a passo completo no README.md.
// ============================================================

export const firebaseConfig = {
  apiKey: "COLE_AQUI_A_SUA_API_KEY",
  authDomain: "SEU_PROJETO.firebaseapp.com",
  projectId: "SEU_PROJETO",
  storageBucket: "SEU_PROJETO.appspot.com",
  messagingSenderId: "COLE_AQUI_O_MESSAGING_SENDER_ID",
  appId: "COLE_AQUI_O_APP_ID"
};

// Enquanto os valores de exemplo estiverem aí, o app funciona
// só localmente (estante, plano e histórico) e avisa que falta
// conectar o Firebase nas telas de conta e comunidade.
export const firebaseConfigured =
  !firebaseConfig.apiKey.startsWith("COLE_AQUI") &&
  firebaseConfig.projectId !== "SEU_PROJETO";
