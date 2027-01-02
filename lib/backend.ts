/** The server that receives webhooks and connects shared boards. It has no domain: its certificate is for the IP address. */
export const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'https://141.148.206.42';
