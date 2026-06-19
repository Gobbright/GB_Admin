const fs = require("fs").promises;
const path = require("path");

const SAFE_BASE_PATH = path.resolve(__dirname, "../uploads");

const validatePath = (targetPath) => {
  const fullPath = path.resolve(SAFE_BASE_PATH, targetPath);
  if (!fullPath.startsWith(SAFE_BASE_PATH)) {
    throw new Error("Invalid path - security violation");
  }
  return fullPath;
};

const createFolder = async (folderPath) => {
  try {
    const fullPath = validatePath(folderPath);
    await fs.mkdir(fullPath, { recursive: true });
    return { success: true, path: folderPath };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

const createFolderStructure = async (basePath, structure) => {
  try {
    const baseFullPath = validatePath(basePath);
    await fs.mkdir(baseFullPath, { recursive: true });

    for (const [key, folderName] of Object.entries(structure)) {
      const folderPath = path.join(baseFullPath, folderName);
      await fs.mkdir(folderPath, { recursive: true });
    }

    return { success: true, path: basePath };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

const copyFolder = async (sourcePath, destPath) => {
  try {
    const sourceFullPath = validatePath(sourcePath);
    const destFullPath = validatePath(destPath);

    const sourceExists = await pathExists(sourceFullPath);
    if (!sourceExists) {
      return { success: false, error: "Source folder does not exist" };
    }

    await copyDirectory(sourceFullPath, destFullPath);
    return { success: true, sourcePath, destPath };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

const moveFolder = async (sourcePath, destPath) => {
  try {
    const sourceFullPath = validatePath(sourcePath);
    const destFullPath = validatePath(destPath);

    const sourceExists = await pathExists(sourceFullPath);
    if (!sourceExists) {
      return { success: false, error: "Source folder does not exist" };
    }

    await copyDirectory(sourceFullPath, destFullPath);
    await fs.rm(sourceFullPath, { recursive: true, force: true });

    return { success: true, sourcePath, destPath };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

const deleteFolder = async (folderPath, force = false) => {
  try {
    const fullPath = validatePath(folderPath);
    const exists = await pathExists(fullPath);

    if (!exists) {
      return { success: false, error: "Folder does not exist" };
    }

    if (!force) {
      const files = await fs.readdir(fullPath);
      if (files.length > 0) {
        return { success: false, error: "Folder is not empty. Use force=true to delete" };
      }
    }

    await fs.rm(fullPath, { recursive: true, force: true });
    return { success: true, path: folderPath };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

const listFolderContents = async (folderPath) => {
  try {
    const fullPath = validatePath(folderPath);
    const exists = await pathExists(fullPath);

    if (!exists) {
      return { success: false, error: "Folder does not exist" };
    }

    const files = await fs.readdir(fullPath, { withFileTypes: true });
    const contents = files.map((file) => ({
      name: file.name,
      type: file.isDirectory() ? "folder" : "file",
    }));

    return { success: true, contents };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

const pathExists = async (filePath) => {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
};

const copyDirectory = async (source, dest) => {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(source, { withFileTypes: true });

  for (const entry of entries) {
    const sourcePath = path.join(source, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      await copyDirectory(sourcePath, destPath);
    } else {
      await fs.copyFile(sourcePath, destPath);
    }
  }
};

const getFolderSize = async (folderPath) => {
  try {
    const fullPath = validatePath(folderPath);
    let size = 0;

    const getSize = async (dir) => {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        const entryPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          await getSize(entryPath);
        } else {
          const stats = await fs.stat(entryPath);
          size += stats.size;
        }
      }
    };

    await getSize(fullPath);
    return { success: true, size, sizeInMB: (size / 1024 / 1024).toFixed(2) };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

module.exports = {
  createFolder,
  createFolderStructure,
  copyFolder,
  moveFolder,
  deleteFolder,
  listFolderContents,
  pathExists,
  getFolderSize,
};
