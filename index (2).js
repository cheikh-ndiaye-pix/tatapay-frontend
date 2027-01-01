const {onDocumentCreated} = require('firebase-functions/v2/firestore');
const {initializeApp} = require('firebase-admin/app');
const {getFirestore} = require('firebase-admin/firestore');
const {getMessaging} = require('firebase-admin/messaging');
initializeApp();

async function envoyer(user, title, body) {
  const token = user && user.get('fcmToken');
  if (!token) return;
  await getMessaging().send({token, notification: {title, body}, android: {priority: 'high'}})
    .catch(e => console.error(e.code));
}

exports.pushNotification = onDocumentCreated('notifications/{id}', async e => {
  const n = e.data.data();
  if (!n.toUid) return;
  const user = await getFirestore().doc('users/' + n.toUid).get();
  await envoyer(user, 'TataPay', String(n.message || 'Nouvelle notification'));
});

exports.pushColis = onDocumentCreated('shipments/{id}', async e => {
  const tel = e.data.data().clientPhone;
  if (!tel) return;
  const q = await getFirestore().collection('users')
    .where('phone9', '==', tel).get();
  await Promise.all(q.docs.map(u => envoyer(u, 'TataPay', 'Un colis vous a été envoyé par bus.')));
});
