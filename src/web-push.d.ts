// web-push 4 ships without types. Only what this site uses.
declare module 'web-push' {
  export function sendNotification(
    device: { endpoint: string; keys: { p256dh: string; auth: string } }, payload: string,
    options: { TTL: number; timeout: number; vapidDetails: { subject: string; publicKey: string; privateKey: string } },
  ): Promise<{ statusCode: number }>
}
