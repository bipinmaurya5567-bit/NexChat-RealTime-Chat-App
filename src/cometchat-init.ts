/**
 * cometchat-init.ts
 *
 * Calls CometChat.init() ONCE at module load time — before React renders.
 * This file has NO dependency on App.tsx or index.tsx, so there is
 * zero risk of a circular import.
 *
 * Both index.tsx (to ensure the import runs early) and App.tsx (to await
 * the result) import `cometChatReady` from here.
 */
import { CometChat } from "@cometchat/chat-sdk-javascript";
import { COMETCHAT_CONSTANTS } from "./cometchat.config";

const appSetting = new CometChat.AppSettingsBuilder()
  .subscribePresenceForAllUsers()
  .setRegion(COMETCHAT_CONSTANTS.REGION.toLowerCase()) // 'in'
  .autoEstablishSocketConnection(true)
  .build();

console.log(
  `[CometChat] init() starting — App ID: ${COMETCHAT_CONSTANTS.APP_ID}, Region: ${COMETCHAT_CONSTANTS.REGION}`
);

/**
 * Resolves when CometChat is fully initialized and ready for login.
 * Rejects with the SDK error if init fails.
 */
export const cometChatReady: Promise<void> = CometChat.init(
  COMETCHAT_CONSTANTS.APP_ID,
  appSetting
).then(() => {
  console.log("[CometChat] init() succeeded ✓ — SDK is ready");
});
