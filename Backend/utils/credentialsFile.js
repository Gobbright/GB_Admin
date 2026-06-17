const fs = require("fs/promises");
const path = require("path");

const credentialsPath = path.resolve(__dirname, "..", "..", "Frontend", "public", "LOGIN_CREDENTIALS.txt");

async function upsertCredential({ section = "USERS", label, userId, password }) {
  await fs.mkdir(path.dirname(credentialsPath), { recursive: true });
  const existing = await fs.readFile(credentialsPath, "utf8").catch(() => "GOBRIGHT DEFAULT USERS\n======================\n");
  const lines = existing.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === `User ID: ${userId}`);
  if (start !== -1) {
    const labelIndex = Math.max(0, start - 1);
    lines[labelIndex] = label || lines[labelIndex];
    const passwordIndex = start + 1;
    if (lines[passwordIndex]?.startsWith("Password:")) lines[passwordIndex] = `Password: ${password}`;
    await fs.writeFile(credentialsPath, lines.join("\n"), "utf8");
    return;
  }
  const block = ["", section, "-".repeat(section.length), label, `User ID: ${userId}`, `Password: ${password}`].join("\n");
  await fs.writeFile(credentialsPath, `${existing.trimEnd()}\n${block}\n`, "utf8");
}

async function writeCredentialsFile(groups) {
  await fs.mkdir(path.dirname(credentialsPath), { recursive: true });
  const content = [
    "GOBRIGHT DEFAULT USERS",
    "======================",
    "",
    ...groups.flatMap((group) => [
      group.title,
      "-".repeat(group.title.length),
      ...group.users.flatMap((user) => [
        user.label,
        `User ID: ${user.userId}`,
        `Password: ${user.password}`,
        "",
      ]),
    ]),
  ].join("\n");
  await fs.writeFile(credentialsPath, content.trimEnd() + "\n", "utf8");
}

module.exports = { credentialsPath, upsertCredential, writeCredentialsFile };
