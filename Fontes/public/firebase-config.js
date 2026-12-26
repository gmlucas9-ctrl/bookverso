// Identificação pública do app Web fornecida com o projeto. Mantenha as regras do Firestore publicadas.
export const firebaseConfig = {
  apiKey: "AIzaSyAMRKaOAjH2MAIgPNZrNu7TjnjeNMRJ4MU",
  authDomain: "bookverso-f0ced.firebaseapp.com",
  projectId: "bookverso-f0ced",
  storageBucket: "bookverso-f0ced.firebasestorage.app",
  messagingSenderId: "1037747175895",
  appId: "1:1037747175895:web:366ecfa1be84b2a0408b92",
};
export const firebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId &&
  firebaseConfig.appId &&
  !firebaseConfig.apiKey.startsWith("COLE_AQUI") &&
  firebaseConfig.projectId !== "SEU_PROJETO",
);
