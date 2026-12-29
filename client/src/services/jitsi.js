/**
 * Jitsi Meet integration preparation helper.
 * Constructs deterministic, sanitized room URLs matching the backend's
 * `barter_requests.meeting_link` field.
 */

const JITSI_DOMAIN = (process.env.NEXT_PUBLIC_JITSI_DOMAIN || "meet.jit.si").replace(
  /^https?:\/\//,
  ""
);

export function sanitizeRoomName(rawName) {
  return String(rawName || "session")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export function buildJitsiMeetingLink(barterId, existingLink = null) {
  if (existingLink && /^https?:\/\//i.test(existingLink)) {
    return existingLink;
  }
  const room = sanitizeRoomName(`skillbarter-room-${barterId}`);
  return `https://${JITSI_DOMAIN}/${room}`;
}

export function buildJitsiEmbedUrl(barterId, displayName = "Student", existingLink = null) {
  const base = buildJitsiMeetingLink(barterId, existingLink);
  const hashParams = new URLSearchParams({
    "config.prejoinPageEnabled": "false",
    "config.startWithAudioMuted": "true",
    "config.disableDeepLinking": "true",
    "userInfo.displayName": displayName,
  });
  return `${base}#${hashParams.toString()}`;
}
