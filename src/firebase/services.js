import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
  increment,
  startAfter,
  writeBatch,
} from "firebase/firestore";
import { db } from "./config";

// ============ USER SERVICES ============

export const updateUserProfile = async (userId, data) => {
  const userRef = doc(db, "users", userId);
  await updateDoc(userRef, { ...data, updatedAt: serverTimestamp() });
};

export const getUserProfile = async (userId) => {
  const snap = await getDoc(doc(db, "users", userId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const searchUsers = async (searchTerm) => {
  const q = query(
    collection(db, "users"),
    where("displayName", ">=", searchTerm),
    where("displayName", "<=", searchTerm + "\uf8ff"),
    limit(10),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const uploadProfilePicture = async (userId, base64) => {
  // base64 is already compressed by the UI before calling this
  await updateUserProfile(userId, { profilePicture: base64 });
  return base64;
};

export const uploadCoverPhoto = async (userId, base64) => {
  await updateUserProfile(userId, { coverPhoto: base64 });
  return base64;
};

// ============ CONNECTION SERVICES ============

export const sendConnectionRequest = async (senderId, receiverId) => {
  // Write the pending request document (both users are involved — allowed by rules)
  const { setDoc: sd } = await import("firebase/firestore");
  const reqId = `${senderId}_${receiverId}`;
  await sd(doc(db, "connectionRequests", reqId), {
    senderId,
    receiverId,
    status: "pending",
    createdAt: serverTimestamp(),
  });
  // Sender updates only their own user doc
  await updateDoc(doc(db, "users", senderId), {
    sentRequests: arrayUnion(receiverId),
  });
  await createNotification(receiverId, {
    type: "connection_request",
    fromUserId: senderId,
    message: "sent you a connection request",
  });
};

export const acceptConnectionRequest = async (currentUserId, requesterId) => {
  const batch = writeBatch(db);

  // Both sides get updated — now allowed by the updated Firestore rules
  // which permit writing to connections/sentRequests/followers/following fields
  batch.update(doc(db, "users", currentUserId), {
    connections: arrayUnion(requesterId),
  });
  batch.update(doc(db, "users", requesterId), {
    connections: arrayUnion(currentUserId),
    sentRequests: arrayRemove(currentUserId),
  });
  await batch.commit();

  // Delete the pending request doc
  const reqId = `${requesterId}_${currentUserId}`;
  await deleteDoc(doc(db, "connectionRequests", reqId));

  await createNotification(requesterId, {
    type: "connection_accepted",
    fromUserId: currentUserId,
    message: "accepted your connection request",
  });
};

export const declineConnectionRequest = async (currentUserId, requesterId) => {
  const reqId = `${requesterId}_${currentUserId}`;
  await deleteDoc(doc(db, "connectionRequests", reqId));
};

export const removeConnection = async (userId1, userId2) => {
  const batch = writeBatch(db);
  batch.update(doc(db, "users", userId1), {
    connections: arrayRemove(userId2),
    sentRequests: arrayRemove(userId2),
  });
  batch.update(doc(db, "users", userId2), {
    connections: arrayRemove(userId1),
    sentRequests: arrayRemove(userId1),
  });
  await batch.commit();
};

export const followUser = async (followerId, targetId) => {
  const batch = writeBatch(db);
  batch.update(doc(db, "users", followerId), {
    following: arrayUnion(targetId),
  });
  batch.update(doc(db, "users", targetId), {
    followers: arrayUnion(followerId),
  });
  await batch.commit();
};

export const unfollowUser = async (followerId, targetId) => {
  const batch = writeBatch(db);
  batch.update(doc(db, "users", followerId), {
    following: arrayRemove(targetId),
  });
  batch.update(doc(db, "users", targetId), {
    followers: arrayRemove(followerId),
  });
  await batch.commit();
};

// ============ POST SERVICES ============

export const createPost = async (authorId, content, imageUrl = null) => {
  const postRef = await addDoc(collection(db, "posts"), {
    authorId,
    content,
    imageUrl,
    likes: [],
    likeCount: 0,
    commentCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  // Update post reach analytics
  await updateDoc(doc(db, "analytics", authorId), { postReach: increment(1) });
  return postRef.id;
};

export const deletePost = async (postId, authorId) => {
  await deleteDoc(doc(db, "posts", postId));
};

export const likePost = async (postId, userId) => {
  const postRef = doc(db, "posts", postId);
  const postSnap = await getDoc(postRef);
  if (!postSnap.exists()) return;

  const post = postSnap.data();
  const liked = post.likes?.includes(userId);

  await updateDoc(postRef, {
    likes: liked ? arrayRemove(userId) : arrayUnion(userId),
    likeCount: increment(liked ? -1 : 1),
  });

  if (!liked) {
    await createNotification(post.authorId, {
      type: "like",
      fromUserId: userId,
      postId,
      message: "liked your post",
    });
  }
};

export const uploadPostImage = async (userId, base64) => {
  // base64 already compressed — stored directly in the post doc
  return base64;
};

export const getFeedPosts = (
  userConnections,
  ownId,
  callback,
  lastDoc = null,
) => {
  // Show posts from connected users + own posts only
  const ids = [...(userConnections || [])];
  if (ownId) ids.push(ownId);

  if (ids.length === 0) {
    // New user with no connections — show nothing
    callback({ docs: [] });
    return () => {};
  }

  // Firestore 'in' filter supports max 30 values; slice to be safe
  const chunk = ids.slice(0, 30);
  let q = query(
    collection(db, "posts"),
    where("authorId", "in", chunk),
    orderBy("createdAt", "desc"),
    limit(15),
  );
  if (lastDoc)
    q = query(
      collection(db, "posts"),
      where("authorId", "in", chunk),
      orderBy("createdAt", "desc"),
      startAfter(lastDoc),
      limit(15),
    );
  return onSnapshot(q, callback);
};

// ============ COMMENT SERVICES ============

export const addComment = async (postId, authorId, content) => {
  await addDoc(collection(db, "comments"), {
    postId,
    authorId,
    content,
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, "posts", postId), { commentCount: increment(1) });

  const postSnap = await getDoc(doc(db, "posts", postId));
  if (postSnap.exists() && postSnap.data().authorId !== authorId) {
    await createNotification(postSnap.data().authorId, {
      type: "comment",
      fromUserId: authorId,
      postId,
      message: "commented on your post",
    });
  }
};

export const getPostComments = (postId, callback) => {
  const q = query(
    collection(db, "comments"),
    where("postId", "==", postId),
    orderBy("createdAt", "asc"),
  );
  return onSnapshot(q, callback);
};

// ============ MESSAGING SERVICES ============

export const getConversationId = (uid1, uid2) => {
  return [uid1, uid2].sort().join("_");
};

export const sendMessage = async (senderId, receiverId, text) => {
  const conversationId = getConversationId(senderId, receiverId);
  const convRef = doc(db, "conversations", conversationId);

  const { setDoc: sd } = await import("firebase/firestore");
  await sd(
    convRef,
    {
      participants: [senderId, receiverId],
      lastMessage: text,
      lastMessageTime: serverTimestamp(),
      [`unread_${receiverId}`]: increment(1),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  await addDoc(collection(db, "conversations", conversationId, "messages"), {
    senderId,
    text,
    createdAt: serverTimestamp(),
    read: false,
  });

  await createNotification(receiverId, {
    type: "message",
    fromUserId: senderId,
    message: "sent you a message",
  });
};

export const getMessages = (conversationId, callback) => {
  const q = query(
    collection(db, "conversations", conversationId, "messages"),
    orderBy("createdAt", "asc"),
    limit(50),
  );
  return onSnapshot(q, callback);
};

export const getUserConversations = (userId, callback) => {
  const q = query(
    collection(db, "conversations"),
    where("participants", "array-contains", userId),
    orderBy("updatedAt", "desc"),
  );
  return onSnapshot(q, callback);
};

export const markMessagesRead = async (conversationId, userId) => {
  // Use setDoc merge so it doesn't throw if the conversation doc doesn't exist yet
  const { setDoc: sd } = await import("firebase/firestore");
  await sd(
    doc(db, "conversations", conversationId),
    {
      [`unread_${userId}`]: 0,
    },
    { merge: true },
  );
};

// ============ JOB SERVICES ============

export const createJob = async (postedBy, jobData) => {
  return addDoc(collection(db, "jobs"), {
    ...jobData,
    postedBy,
    applicantCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    active: true,
  });
};

export const getJobs = (callback) => {
  const q = query(
    collection(db, "jobs"),
    where("active", "==", true),
    orderBy("createdAt", "desc"),
    limit(20),
  );
  return onSnapshot(q, callback);
};

export const applyToJob = async (
  jobId,
  applicantId,
  employerId,
  resumeUrl,
  coverLetter,
) => {
  // Check if already applied
  const q = query(
    collection(db, "applications"),
    where("jobId", "==", jobId),
    where("applicantId", "==", applicantId),
  );
  const existing = await getDocs(q);
  if (!existing.empty) throw new Error("Already applied");

  await addDoc(collection(db, "applications"), {
    jobId,
    applicantId,
    employerId,
    resumeUrl,
    coverLetter,
    status: "pending",
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(db, "jobs", jobId), { applicantCount: increment(1) });
  await createNotification(employerId, {
    type: "job_application",
    fromUserId: applicantId,
    jobId,
    message: "applied to your job posting",
  });
};

export const uploadResume = async (userId, file) => {
  // PDFs are too large for Firestore base64 storage.
  // Resume upload is disabled on the Spark plan.
  // Return empty string — application is submitted without a resume file.
  return "";
};

export const getUserApplications = async (userId) => {
  const q = query(
    collection(db, "applications"),
    where("applicantId", "==", userId),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

// ============ NOTIFICATION SERVICES ============

export const createNotification = async (userId, data) => {
  await addDoc(collection(db, "notifications"), {
    userId,
    ...data,
    read: false,
    createdAt: serverTimestamp(),
  });
};

export const getUserNotifications = (userId, callback) => {
  const q = query(
    collection(db, "notifications"),
    where("userId", "==", userId),
    orderBy("createdAt", "desc"),
    limit(20),
  );
  return onSnapshot(q, callback);
};

export const markNotificationRead = async (notificationId) => {
  await updateDoc(doc(db, "notifications", notificationId), { read: true });
};

export const markAllNotificationsRead = async (userId) => {
  const q = query(
    collection(db, "notifications"),
    where("userId", "==", userId),
    where("read", "==", false),
  );
  const snap = await getDocs(q);
  const batch = writeBatch(db);
  snap.docs.forEach((d) => batch.update(d.ref, { read: true }));
  await batch.commit();
};

// ============ ANALYTICS SERVICES ============

export const recordProfileView = async (profileOwnerId, viewerId) => {
  if (profileOwnerId === viewerId) return;
  const analyticsRef = doc(db, "analytics", profileOwnerId);
  await updateDoc(analyticsRef, {
    profileViews: increment(1),
    viewHistory: arrayUnion({ viewerId, timestamp: new Date().toISOString() }),
  });
};

export const getAnalytics = async (userId) => {
  const snap = await getDoc(doc(db, "analytics", userId));
  return snap.exists() ? snap.data() : null;
};
