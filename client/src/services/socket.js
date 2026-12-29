/**
 * STOMP WebSocket client for real-time Barter Room chat.
 * Connects directly to Spring Boot's STOMP endpoint:
 *   Broker URL:   ws(s)://<host>/ws/chat
 *   Subscribe:    /topic/barter/{barterId}
 *   Publish:      /app/barter/{barterId}/send
 */
import { Client } from "@stomp/stompjs";
import { tokenStorage } from "./api";

function resolveWsUrl() {
  const explicit = (process.env.NEXT_PUBLIC_SOCKET_URL || "").trim();
  if (explicit) {
    const normalized = explicit
      .replace(/^http:\/\//i, "ws://")
      .replace(/^https:\/\//i, "wss://")
      .replace(/\/+$/, "");
    return normalized.endsWith("/ws/chat") ? normalized : `${normalized}/ws/chat`;
  }
  const apiBase = (process.env.NEXT_PUBLIC_API_BASE_URL || "").trim();
  if (!apiBase) return "";
  return `${apiBase
    .replace(/^http:\/\//i, "ws://")
    .replace(/^https:\/\//i, "wss://")
    .replace(/\/+$/, "")}/ws/chat`;
}

export const isSocketConfigured = () => Boolean(resolveWsUrl());

/**
 * Joins a barter chat room over STOMP WebSocket.
 * Falls back cleanly with `connected: false` when broker URL is absent or offline.
 */
export function joinBarterRoom(
  barterId,
  { onMessage, onConnect, onDisconnect, onError } = {}
) {
  const brokerURL = resolveWsUrl();
  if (!brokerURL) {
    return {
      connected: false,
      mode: "unconfigured",
      sendMessage: () => false,
      cleanup: () => {},
    };
  }

  let subscription = null;
  let isConnected = false;

  const client = new Client({
    brokerURL,
    reconnectDelay: 5000,
    connectHeaders: (() => {
      const token = tokenStorage.get();
      return token ? { Authorization: `Bearer ${token}` } : {};
    })(),
    onConnect: () => {
      isConnected = true;
      subscription = client.subscribe(`/topic/barter/${barterId}`, (frame) => {
        try {
          const payload = JSON.parse(frame.body);
          onMessage?.({
            message_id: payload.id ?? payload.message_id ?? Date.now(),
            barter_id: Number(payload.barterId ?? payload.barter_id ?? barterId),
            sender_id: payload.senderId ?? payload.sender_id,
            sender_name: payload.senderName ?? payload.sender_name ?? "Student",
            message_text: payload.messageText ?? payload.message_text ?? "",
            sent_at: payload.sentAt ?? payload.sent_at ?? new Date().toISOString(),
          });
        } catch {
          // Ignore malformed frames
        }
      });
      onConnect?.();
    },
    onWebSocketClose: () => {
      isConnected = false;
      onDisconnect?.("closed");
    },
    onStompError: (frame) => {
      isConnected = false;
      onError?.(new Error(frame.headers?.message || "STOMP broker error"));
    },
    onWebSocketError: (evt) => {
      isConnected = false;
      onError?.(evt);
    },
  });

  client.activate();

  return {
    get connected() {
      return isConnected;
    },
    mode: "stomp",
    sendMessage: (messageText, senderId, senderName = "Student") => {
      if (!client.connected) return false;
      client.publish({
        destination: `/app/barter/${barterId}/send`,
        body: JSON.stringify({
          barterId: Number(barterId),
          senderId: Number(senderId),
          senderName,
          messageText,
        }),
      });
      return true;
    },
    cleanup: () => {
      try {
        subscription?.unsubscribe();
      } catch {
        // Ignore unsubscribe race
      }
      client.deactivate();
    },
  };
}
