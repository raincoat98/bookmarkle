export {
  ADMIN_EMAILS,
  auth,
  db,
  firebaseConfig,
  googleProvider,
} from "./core";
export { default } from "./core";
export {
  clearFirebaseStorage,
  loginWithEmail,
  loginWithGoogle,
  logout,
  resetPassword,
  signupWithEmail,
} from "./auth";
export { checkAdminStatus, isAdmin, isAdminUser } from "./admin";
export {
  cancelAccountDeletion,
  getAccountDeletionStatus,
  scheduleAccountDeletion,
} from "./account";
export {
  getUserBackupSettings,
  getUserDefaultPage,
  getUserNotificationSettings,
  getUserWeatherLocation,
  setUserBackupSettings,
  setUserDefaultPage,
  setUserNotificationSettings,
  setUserWeatherLocation,
  type NotificationSettings,
  type StoredBackupSettings,
  type WeatherLocation,
} from "./settings";
export { getRefreshToken } from "./token";
