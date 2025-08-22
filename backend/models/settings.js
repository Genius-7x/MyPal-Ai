export async function updateSettings(db, userId, settings) {
  await db.collection("settings").doc(userId).set({
    userId,
    voice: settings.voice,
    AIName: settings.AIName,
    personality: settings.personality,
    updatedAt: new Date()
  });
}
