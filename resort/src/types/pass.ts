export type PassTheme = 'guest' | 'architect';

export interface PassStamps {
  validPass: {
    text: string;
    centerTop: string;
    centerBottom: string;
  };
  resortAuthority: {
    text: string;
    centerTop: string;
    centerBottom: string;
  };
  authorizedRect: string;
}

/**
 * Strictly public CR80 metadata rendered immediately upon PDF-417 scan.
 * Never store passwords, addresses, door codes, emails, or Telegram IDs here.
 */
export interface PublicPass {
  slug: string;
  aliases?: string[];
  theme: PassTheme;
  cardIndex: string;
  fullName: string;
  passNo: string;
  serialNo: string;
  dates: string;
  access: string;
  hub: string;
  frontTitle: string;
  frontSubtitle: string;
  frontFooter: string;
  backProtocol: string;
  backTerms: string;
  backIssuedBy: string;
  backLegal: string;
  stamps: PassStamps;
}

export interface WifiNetwork {
  id: string;
  label: string;
  badge: string;
  note: string;
  ssids: string[];
  pass: string;
}

/**
 * Protected Firestore document stored at `secrets/{slug}`.
 * Enforced by `firestore.rules` via Firebase Google Sign-In.
 */
export interface PassSecret {
  allowedEmail: string;
  blocked?: boolean;
  location: string;
  wifiSsid: string;
  wifiPass: string;
  wifiNetworks?: WifiNetwork[];
  doorKeypad: string;
  houseRules: string[];
  activeGames: string[];
  privateNote?: string;
}

export type AccessRequestStatus = 'pending' | 'approved' | 'blocked';

export interface AccessRequest {
  id: string;
  slug: string;
  uid: string;
  email: string;
  displayName: string;
  status: AccessRequestStatus;
  requestedAtMs: number;
}
