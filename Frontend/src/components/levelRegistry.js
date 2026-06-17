export const levelRegistry = {
  "GB-SA-001": { level: 1, folder: "Level1/Chairman", name: "Chairman / Super Admin" },
  "GB-MD-001": { level: 2, folder: "Level1/ManagingDirector", name: "Managing Director" },
  "GB-ED-001": { level: 2, folder: "Level1/ExecutiveDirector", name: "Executive Director" },
  SALES001: { level: 3, folder: "Level2/HeadOfSales", name: "Head of Sales" },
  CRE001: { level: 3, folder: "Level2/CreativeHead", name: "Creative Head" },
  IT001: { level: 3, folder: "Level2/ITHead", name: "IT Head" },
  DM001: { level: 3, folder: "Level2/DigitalMarketingHead", name: "Digital Marketing Head" },
  CRM001: { level: 3, folder: "Level2/CRMHead", name: "CRM Head" },
  HR001: { level: 2, folder: "Level2/HR", name: "HR" },
  "ADMIN-AKILA": { level: 2, folder: "Level2/Administration", name: "Administration" },
  GB2026001: { level: 4, folder: "Level3/ThangaDurai", name: "Thanga Durai" },
  GB2026002: { level: 4, folder: "Level3/Vignesh", name: "Vignesh" },
  GB2026003: { level: 4, folder: "Level3/Praveen", name: "Praveen" },
  GB2026004: { level: 4, folder: "Level3/BalaGanesan", name: "Bala Ganesan" },
  GB2026005: { level: 4, folder: "Level3/Fradrick", name: "Fradrick" },
  GB2026006: { level: 4, folder: "Level3/Anbarasan", name: "Anbarasan" },
  GB2026007: { level: 4, folder: "Level3/DemoDMEmployee", name: "Social Media Marketer" },
  GB2026008: { level: 4, folder: "Level3/CRMEmployee", name: "CRM Employee" },
  GB2026009: { level: 4, folder: "Level3/SeniorLoginUser", name: "Senior Login User" },
  GB2026010: { level: 4, folder: "Level3/JuniorLoginUser", name: "Junior Login User" },
  GB2026011: { level: 4, folder: "Level3/Cinematographer", name: "Cinematographer" },
  GB2026012: { level: 4, folder: "Level3/SEOExecutive", name: "SEO Executive" },
  GB2026013: { level: 4, folder: "Level3/PerformanceMarketer", name: "Performance Marketer" },
};

export function getLevelFolder(userId) {
  return levelRegistry[String(userId || "").toUpperCase()] || null;
}
