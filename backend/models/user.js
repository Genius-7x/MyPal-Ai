export async function createUser(db, userData) {
  const docRef = await db.collection("users").add({
    name: userData.name,
    email: userData.email,
    preferences: userData.preferences || {},
    createdAt: new Date()
  });
  return docRef.id;
}
