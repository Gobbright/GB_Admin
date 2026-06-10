export function slugifyRoute(value) {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getSectionPath(config, section) {
  const defaultSectionId = config.defaultSectionId || "overview";
  return section.id === defaultSectionId
    ? config.basePath
    : `${config.basePath}/${section.id}`;
}

export function getItemPath(config, section, item) {
  return item.target || `${config.basePath}/${section.id}/${item.slug || slugifyRoute(item.label)}`;
}

export function getRoleRouteEntries(config) {
  const defaultSectionId = config.defaultSectionId || "overview";
  return config.sections.flatMap((section) => {
    const sectionEntry = {
      key: `${config.role}-${section.id}`,
      path: section.id === defaultSectionId ? null : section.id,
      section,
    };
    const itemEntries = section.items.map((item) => ({
      item,
      key: `${config.role}-${section.id}-${item.slug || slugifyRoute(item.label)}`,
      path: item.target ? item.target.replace(`${config.basePath}/`, "") : `${section.id}/${item.slug || slugifyRoute(item.label)}`,
      section,
    }));
    return [sectionEntry, ...itemEntries];
  });
}
