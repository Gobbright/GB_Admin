export const levelRegistry = {
  "GB-SA-001": { level: 1, folder: "Level1/Chairman", name: "Chairman / Super Admin" },
  "GB-MD-001": { level: 2, folder: "Level2/ManagingDirector", name: "Managing Director" },
  "GB-ED-001": { level: 2, folder: "Level2/ExecutiveDirector", name: "Executive Director" },
  SALES001: { level: 3, folder: "Level2/HeadOfSales", name: "Head of Sales" },
  CRE001: { level: 3, folder: "Level2/CreativeHead", name: "Creative Head" },
  IT001: { level: 3, folder: "Level2/ITHead", name: "IT Head" },
  DM001: { level: 3, folder: "Level2/DigitalMarketingHead", name: "Digital Marketing Head" },
  CRM001: { level: 3, folder: "Level2/CRMHead", name: "CRM Head" },
  HR001: { level: 2, folder: "Level2/HR", name: "HR" },
  "ADMIN-AKILA": { level: 2, folder: "Level2/Administration", name: "Administration" },
  GB2026001: { level: 4, folder: "Level4/User1", name: "Anbarasan" },
  GB2026002: { level: 4, folder: "Level4/User9", name: "Vignesh" },
  GB2026003: { level: 4, folder: "Level4/User7", name: "Praveen" },
  GB2026004: { level: 4, folder: "Level4/User2", name: "BalaGanesan" },
  GB2026005: { level: 4, folder: "Level4/User5", name: "Fradrick" },
  GB2026006: { level: 4, folder: "Level4/User1", name: "Anbarasan" },
  GB2026007: { level: 4, folder: "Level4/User4", name: "DemoDMEmployee" },
  GB2026008: { level: 4, folder: "Level4/User8", name: "SeniorLoginUser" },
  GB2026009: { level: 4, folder: "Level4/User5", name: "Fradrick" },
  GB2026010: { level: 4, folder: "Level4/User3", name: "CRMEmployee" },
  GB2026011: { level: 4, folder: "Level4/User4", name: "DemoDMEmployee" },
  GB2026012: { level: 4, folder: "Level4/User6", name: "JuniorLoginUser" },
  GB2026013: { level: 4, folder: "Level4/User10", name: "User10" },
};

export function getLevelFolder(userId) {
  return levelRegistry[String(userId || "").toUpperCase()] || null;
}
